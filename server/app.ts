import crypto from 'node:crypto';
import fs from 'node:fs';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { FIREBASE_CONFIG, UPLOADS_DIR } from './config.ts';
import type { AuthenticatedRequest } from './authMiddleware.ts';
import { requireAdmin, requireAuth } from './authMiddleware.ts';
import {
  FirestoreRestError,
  commitWrites,
  getDocument,
  listDocuments,
  runStructuredQuery,
} from './firestoreRest.ts';
import {
  DEFAULT_CATEGORY_NAMES,
  DEFAULT_SERVER_PRODUCTS,
  calculateAuthoritativeOrder,
} from './pricing.ts';
import {
  OrderEmailError,
  isEmailProviderConfigured,
  isEmailSenderConfigured,
  sendOrderEmailViaResend,
} from './email.ts';
import { saveValidatedImage } from './uploads.ts';

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;
const IDEMPOTENCY_KEY_RE = /^[a-zA-Z0-9_\-]{8,80}$/;
const PHONE_ALLOWED_RE = /^[+\d\s()-]+$/;

interface GuestOrderReceipt {
  ok: true;
  emailAccepted: true;
  emailId: string;
  recipientEmail: string;
  order: {
    orderNumber: string;
    customerName: string;
    phone: string;
    deliveryAddress: string;
    instructions: string;
    paymentMethod: 'Cash on Delivery' | 'Bank Transfer';
    items: {
      productId: string;
      name: string;
      price: number;
      quantity: number;
    }[];
    subtotal: number;
    deliveryCharge: number;
    total: number;
    orderedAt: string;
  };
}

const GUEST_RATE_WINDOW_MS = 10 * 60 * 1000;
const GUEST_RATE_MAX_REQUESTS = 8;
const GUEST_IDEMPOTENCY_TTL_MS = 15 * 60 * 1000;

const guestRateBuckets = new Map<string, number[]>();
const completedGuestOrders = new Map<
  string,
  { expiresAt: number; payload: GuestOrderReceipt }
>();
const inFlightGuestKeys = new Set<string>();

function checkGuestRateLimit(clientIp: string): boolean {
  const now = Date.now();
  const key = (clientIp || 'unknown').slice(0, 100);
  const existing = guestRateBuckets.get(key) || [];
  const recent = existing.filter((ts) => now - ts < GUEST_RATE_WINDOW_MS);
  if (recent.length >= GUEST_RATE_MAX_REQUESTS) {
    guestRateBuckets.set(key, recent);
    return false;
  }
  recent.push(now);
  guestRateBuckets.set(key, recent);
  if (guestRateBuckets.size > 500) {
    for (const [bucketKey, timestamps] of guestRateBuckets.entries()) {
      const active = timestamps.filter((ts) => now - ts < GUEST_RATE_WINDOW_MS);
      if (active.length === 0) {
        guestRateBuckets.delete(bucketKey);
      } else {
        guestRateBuckets.set(bucketKey, active);
      }
    }
  }
  return true;
}

function pruneCompletedGuestOrders(): void {
  const now = Date.now();
  for (const [k, entry] of completedGuestOrders.entries()) {
    if (entry.expiresAt <= now) {
      completedGuestOrders.delete(k);
    }
  }
}
const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Completed',
  'Cancelled',
] as const;
const OFFER_CATEGORIES = [
  'Burger Combos',
  'Family Deals',
  'Student Deals',
  'Limited-Time Offers',
] as const;
const FAQ_SECTIONS = [
  'Ordering',
  'Delivery',
  'Payment',
  'Cancellation',
  'Support',
] as const;

function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function sanitizeServerUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    return '';
  }
  return '';
}

function makeDocId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
}

function normalizeProxySafeStatus(status: number): number {
  if (status === 403) return 401;
  if (status === 502 || status === 503 || status === 504) return 500;
  return status >= 400 ? status : 500;
}

function sendError(res: Response, err: unknown, fallbackStatus = 400): void {
  if (err instanceof FirestoreRestError) {
    res
      .status(normalizeProxySafeStatus(err.status))
      .json({ error: err.message });
    return;
  }
  const msg = err instanceof Error ? err.message : 'Request failed.';
  res.status(normalizeProxySafeStatus(fallbackStatus)).json({ error: msg });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

export function createApiRouter() {
  const router = express.Router();
  router.use(express.json({ limit: '1mb' }));

  router.get('/', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'BITE LAB API',
      emailConfigured: isEmailProviderConfigured(),
      emailSenderConfigured: isEmailSenderConfigured(),
    });
  });

  // 1. Health & Live Firestore Database Check
  router.get('/health', async (_req: Request, res: Response) => {
    try {
      const [products, categories, settingsDoc] = await Promise.all([
        listDocuments('products', undefined, 5),
        listDocuments('categories', undefined, 5),
        getDocument('siteSettings', 'main'),
      ]);
      res.json({
        ok: true,
        databaseConnected: true,
        emailConfigured: isEmailProviderConfigured(),
        emailSenderConfigured: isEmailSenderConfigured(),
        projectId: FIREBASE_CONFIG.projectId,
        databaseId: FIREBASE_CONFIG.firestoreDatabaseId,
        counts: {
          productsLoaded: products.length,
          categoriesLoaded: categories.length,
          settingsConfigured: Boolean(settingsDoc),
        },
      });
    } catch (err) {
      sendError(res, err, 500);
    }
  });

  // 2. Auth Session Inspection
  router.get(
    '/auth/session',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      res.json({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        emailVerified: req.user!.emailVerified,
        isAdmin: Boolean(req.isAdmin),
      });
    },
  );

  // 3. Public Catalog Endpoints
  router.get('/categories', async (_req: Request, res: Response) => {
    try {
      const docs = await listDocuments<Record<string, unknown>>(
        'categories',
        undefined,
        100,
      );
      if (docs.length > 0) {
        docs.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
        res.json({ categories: docs, isPlaceholder: false });
        return;
      }
      const defaults = DEFAULT_CATEGORY_NAMES.map((name, idx) => ({
        id: sanitizeSlug(name),
        name,
        slug: sanitizeSlug(name),
        description: '',
        sortOrder: idx + 1,
        active: true,
      }));
      res.json({ categories: defaults, isPlaceholder: true });
    } catch (err) {
      sendError(res, err, 500);
    }
  });

  router.get('/products', async (req: Request, res: Response) => {
    try {
      const categoryFilter =
        typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const docs = await listDocuments<Record<string, unknown>>(
        'products',
        undefined,
        200,
      );
      const list = docs.length > 0 ? docs : DEFAULT_SERVER_PRODUCTS;
      const filtered = categoryFilter
        ? list.filter((p) => String(p.category) === categoryFilter)
        : list;
      filtered.sort(
        (a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0),
      );
      res.json({
        products: filtered,
        isPlaceholder: docs.length === 0,
      });
    } catch (err) {
      sendError(res, err, 500);
    }
  });

  // 3b. Public Guest Order Submission via Server-Side Email Delivery (No Login Required)
  router.post('/guest-orders', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.ip === 'string' && req.ip) ||
      req.socket.remoteAddress ||
      'unknown';
    if (!checkGuestRateLimit(clientIp)) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        error:
          'Too many order attempts from your connection. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object'
      ? req.body
      : {}) as Record<string, unknown>;

    const customerName =
      typeof body.customerName === 'string'
        ? body.customerName.replace(/[\r\n]+/g, ' ').trim()
        : '';
    const phone =
      typeof body.phone === 'string'
        ? body.phone.replace(/[\r\n]+/g, ' ').trim()
        : '';
    const phoneDigits = phone.replace(/[^\d]/g, '');
    const deliveryAddress =
      typeof body.deliveryAddress === 'string'
        ? body.deliveryAddress.replace(/[\r\n]+/g, ', ').trim()
        : '';
    const instructions =
      typeof body.instructions === 'string'
        ? body.instructions.replace(/[\r\n]+/g, ' ').trim()
        : '';
    const paymentMethod =
      body.paymentMethod === 'Bank Transfer'
        ? 'Bank Transfer'
        : 'Cash on Delivery';

    const rawIdempotency =
      typeof body.idempotencyKey === 'string'
        ? body.idempotencyKey.trim()
        : '';
    const idempotencyKey = IDEMPOTENCY_KEY_RE.test(rawIdempotency)
      ? rawIdempotency
      : `auto_${crypto.randomUUID().replace(/-/g, '')}`;

    if (customerName.length < 2 || customerName.length > 100) {
      res.status(400).json({
        error: 'Please enter your full name (2–100 characters).',
      });
      return;
    }
    if (
      !PHONE_ALLOWED_RE.test(phone) ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 15 ||
      phone.length > 30
    ) {
      res.status(400).json({
        error:
          'Please enter a valid mobile or WhatsApp number (10–15 digits, e.g. 0300-1234567).',
      });
      return;
    }
    if (deliveryAddress.length < 5 || deliveryAddress.length > 300) {
      res.status(400).json({
        error: 'Please enter your complete delivery address (5–300 characters).',
      });
      return;
    }
    if (instructions.length > 400) {
      res.status(400).json({
        error: 'Delivery instructions cannot exceed 400 characters.',
      });
      return;
    }

    pruneCompletedGuestOrders();
    const cachedReceipt = completedGuestOrders.get(idempotencyKey);
    if (cachedReceipt && cachedReceipt.expiresAt > Date.now()) {
      res.status(200).json({
        ...cachedReceipt.payload,
        deduplicated: true,
      });
      return;
    }

    if (inFlightGuestKeys.has(idempotencyKey)) {
      res.status(409).json({
        code: 'IN_PROGRESS',
        error: 'Your order is already being submitted. Please wait a moment.',
      });
      return;
    }

    inFlightGuestKeys.add(idempotencyKey);
    try {
      const requestedItems = Array.isArray(body.items) ? body.items : [];
      const calculated = await calculateAuthoritativeOrder({
        requestedItems: requestedItems.map((it) => ({
          productId: String((it as Record<string, unknown>)?.productId || ''),
          quantity: Number((it as Record<string, unknown>)?.quantity || 0),
        })),
        paymentMethod,
      });

      const orderedAtIso = new Date().toISOString();
      const safeName = customerName.slice(0, 100);
      const safePhone = phone.slice(0, 30);
      const safeAddress = deliveryAddress.slice(0, 300);
      const safeInstructions = instructions.slice(0, 400);

      const delivery = await sendOrderEmailViaResend({
        order: calculated,
        customerName: safeName,
        phone: safePhone,
        deliveryAddress: safeAddress,
        instructions: safeInstructions,
        paymentMethod,
        orderedAtIso,
        idempotencyKey,
      });

      const receipt: GuestOrderReceipt = {
        ok: true,
        emailAccepted: true,
        emailId: delivery.emailId,
        recipientEmail: delivery.recipientEmail,
        order: {
          orderNumber: calculated.orderNumber,
          customerName: safeName,
          phone: safePhone,
          deliveryAddress: safeAddress,
          instructions: safeInstructions,
          paymentMethod,
          items: calculated.items,
          subtotal: calculated.subtotal,
          deliveryCharge: calculated.deliveryCharge,
          total: calculated.total,
          orderedAt: orderedAtIso,
        },
      };

      completedGuestOrders.set(idempotencyKey, {
        expiresAt: Date.now() + GUEST_IDEMPOTENCY_TTL_MS,
        payload: receipt,
      });

      res.status(201).json(receipt);
    } catch (err) {
      if (err instanceof OrderEmailError) {
        res.status(err.status).json({
          code: err.code,
          error: err.message,
        });
        return;
      }
      sendError(res, err, 400);
    } finally {
      inFlightGuestKeys.delete(idempotencyKey);
    }
  });

  // 4. Authenticated Order Creation (Server-Side Trusted Price Calculation)
  router.post(
    '/orders',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const user = req.user!;
        const body = req.body as Record<string, unknown>;

        const customerName =
          typeof body.customerName === 'string' ? body.customerName.trim() : '';
        const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
        const deliveryAddress =
          typeof body.deliveryAddress === 'string'
            ? body.deliveryAddress.trim()
            : '';
        const instructions =
          typeof body.instructions === 'string' ? body.instructions.trim() : '';
        const paymentMethod =
          body.paymentMethod === 'Bank Transfer'
            ? 'Bank Transfer'
            : 'Cash on Delivery';

        if (customerName.length < 2 || customerName.length > 100) {
          res.status(400).json({
            error: 'Customer name must be between 2 and 100 characters.',
          });
          return;
        }
        if (phone.length < 7 || phone.length > 30) {
          res.status(400).json({
            error: 'Valid phone number (7–30 characters) is required.',
          });
          return;
        }
        if (deliveryAddress.length < 5 || deliveryAddress.length > 300) {
          res.status(400).json({
            error: 'Complete delivery address (5–300 characters) is required.',
          });
          return;
        }
        if (instructions.length > 400) {
          res.status(400).json({
            error: 'Order instructions cannot exceed 400 characters.',
          });
          return;
        }

        const existingCust = await getDocument<Record<string, unknown>>(
          'customers',
          user.uid,
          user.bearerToken,
        );
        if (existingCust && existingCust.status === 'suspended') {
          res.status(401).json({
            error: 'This customer account has been suspended. Please contact support.',
          });
          return;
        }

        const requestedItems = Array.isArray(body.items) ? body.items : [];
        const calculated = await calculateAuthoritativeOrder({
          requestedItems: requestedItems.map((it) => ({
            productId: String((it as Record<string, unknown>)?.productId || ''),
            quantity: Number((it as Record<string, unknown>)?.quantity || 0),
          })),
          paymentMethod,
        });

        const orderId = makeDocId('ord');
        const orderDocData = {
          orderNumber: calculated.orderNumber,
          customerId: user.uid,
          customerEmail: user.email.slice(0, 150),
          customerName: customerName.slice(0, 100),
          phone: phone.slice(0, 30),
          deliveryAddress: deliveryAddress.slice(0, 300),
          instructions: instructions.slice(0, 400),
          paymentMethod,
          items: calculated.items,
          subtotal: calculated.subtotal,
          deliveryCharge: calculated.deliveryCharge,
          total: calculated.total,
          status: 'Pending',
        };

        const ops = [
          {
            collection: 'orders',
            docId: orderId,
            data: orderDocData,
            serverTimestampFields: ['createdAt', 'updatedAt'],
            existsPrecondition: false,
          },
          existingCust
            ? {
                collection: 'customers',
                docId: user.uid,
                data: {
                  displayName: customerName.slice(0, 100),
                  email: user.email.slice(0, 150),
                  phone: phone.slice(0, 30),
                  defaultAddress: deliveryAddress.slice(0, 300),
                },
                updateMask: ['displayName', 'email', 'phone', 'defaultAddress'],
                serverTimestampFields: ['updatedAt'],
                existsPrecondition: true,
              }
            : {
                collection: 'customers',
                docId: user.uid,
                data: {
                  uid: user.uid,
                  displayName: customerName.slice(0, 100),
                  email: user.email.slice(0, 150),
                  phone: phone.slice(0, 30),
                  defaultAddress: deliveryAddress.slice(0, 300),
                  status: 'active',
                },
                serverTimestampFields: ['createdAt', 'updatedAt'],
                existsPrecondition: false,
              },
        ];

        await commitWrites(ops, user.bearerToken);

        res.status(201).json({
          order: {
            id: orderId,
            ...orderDocData,
          },
        });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  router.get(
    '/orders/my',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const user = req.user!;
        const docs = await runStructuredQuery<Record<string, unknown>>(
          {
            from: [{ collectionId: 'orders' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'customerId' },
                op: 'EQUAL',
                value: { stringValue: user.uid },
              },
            },
            limit: 40,
          },
          user.bearerToken,
        );
        docs.sort((a, b) =>
          String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
        );
        res.json({ orders: docs });
      } catch (err) {
        sendError(res, err, 500);
      }
    },
  );

  router.patch(
    '/orders/:id/cancel',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const user = req.user!;
        const orderId = req.params.id;
        if (!VALID_ID_RE.test(orderId) || orderId.length > 128) {
          res.status(400).json({ error: 'Invalid order ID.' });
          return;
        }

        const existing = await getDocument<Record<string, unknown>>(
          'orders',
          orderId,
          user.bearerToken,
        );
        if (!existing) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }
        if (existing.customerId !== user.uid && !req.isAdmin) {
          res.status(401).json({ error: 'Not authorized to cancel this order.' });
          return;
        }
        if (existing.status !== 'Pending') {
          res.status(400).json({
            error: 'Only orders in Pending status can be cancelled.',
          });
          return;
        }

        await commitWrites(
          [
            {
              collection: 'orders',
              docId: orderId,
              data: {
                status: 'Cancelled',
              },
              updateMask: ['status'],
              serverTimestampFields: ['updatedAt'],
              existsPrecondition: true,
            },
          ],
          user.bearerToken,
        );

        res.json({ ok: true, id: orderId, status: 'Cancelled' });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // 5. Admin-Only APIs (Strict Owner/Admin Verification)
  const adminRouter = express.Router();
  adminRouter.use(requireAuth, requireAdmin);

  adminRouter.get('/overview', async (req: AuthenticatedRequest, res: Response) => {
    try {
      const token = req.user!.bearerToken;
      const [
        orders,
        products,
        categories,
        offers,
        faqs,
        reviews,
        customers,
        settingsDoc,
      ] = await Promise.all([
        listDocuments<Record<string, unknown>>('orders', token, 150),
        listDocuments<Record<string, unknown>>('products', token, 200),
        listDocuments<Record<string, unknown>>('categories', token, 100),
        listDocuments<Record<string, unknown>>('offers', token, 100),
        listDocuments<Record<string, unknown>>('faqs', token, 100),
        listDocuments<Record<string, unknown>>('reviews', token, 100),
        listDocuments<Record<string, unknown>>('customers', token, 150),
        getDocument<Record<string, unknown>>('siteSettings', 'main', token),
      ]);

      orders.sort((a, b) =>
        String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
      );
      products.sort(
        (a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0),
      );
      categories.sort(
        (a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0),
      );
      faqs.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));

      res.json({
        orders,
        products,
        categories,
        offers,
        faqs,
        reviews,
        customers,
        siteSettings: settingsDoc,
      });
    } catch (err) {
      sendError(res, err, 500);
    }
  });

  // Image Upload Storage
  adminRouter.post(
    '/upload-image',
    upload.single('image'),
    (req: AuthenticatedRequest, res: Response) => {
      try {
        if (!req.file || !req.file.buffer) {
          res.status(400).json({ error: 'Please select an image file to upload.' });
          return;
        }
        const saved = saveValidatedImage(req.file.buffer);
        res.status(201).json(saved);
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // Categories CRUD
  adminRouter.post(
    '/categories/seed-defaults',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const token = req.user!.bearerToken;
        const ops = DEFAULT_CATEGORY_NAMES.map((name, idx) => {
          const slug = sanitizeSlug(name);
          return {
            collection: 'categories',
            docId: slug,
            data: {
              name,
              slug,
              description: `${name} crafted fresh at BITE LAB.`,
              sortOrder: idx + 1,
              active: true,
            },
            serverTimestampFields: ['updatedAt'],
          };
        });
        await commitWrites(ops, token);
        res.status(201).json({ ok: true, count: ops.length });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  adminRouter.post(
    '/categories',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body as Record<string, unknown>;
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        if (name.length < 2 || name.length > 60) {
          res
            .status(400)
            .json({ error: 'Category name must be between 2 and 60 characters.' });
          return;
        }
        const slug = sanitizeSlug(
          typeof body.slug === 'string' && body.slug.trim() ? body.slug : name,
        );
        if (slug.length < 2 || !/^[a-z0-9\-]+$/.test(slug)) {
          res.status(400).json({ error: 'Invalid category slug.' });
          return;
        }
        const docId = slug;
        const payload = {
          name,
          slug,
          description:
            typeof body.description === 'string'
              ? body.description.trim().slice(0, 300)
              : '',
          sortOrder: Math.max(0, Math.min(1000, Number(body.sortOrder) || 10)),
          active: body.active !== false,
        };
        await commitWrites(
          [
            {
              collection: 'categories',
              docId,
              data: payload,
              serverTimestampFields: ['updatedAt'],
            },
          ],
          req.user!.bearerToken,
        );
        res.status(201).json({ category: { id: docId, ...payload } });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  adminRouter.delete(
    '/categories/:id',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid category ID.' });
          return;
        }
        await commitWrites(
          [{ collection: 'categories', docId: id, deleteDoc: true }],
          req.user!.bearerToken,
        );
        res.json({ ok: true, id });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // Products CRUD
  adminRouter.post(
    '/products/import-sample',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const ops = DEFAULT_SERVER_PRODUCTS.map((item) => ({
          collection: 'products',
          docId: item.id,
          data: {
            name: item.name,
            category: item.category,
            price: item.price,
            description: item.description,
            imageUrl: item.imageUrl,
            available: item.available,
            featured: item.featured,
            isPlaceholder: true,
            sortOrder: item.sortOrder,
          },
          serverTimestampFields: ['updatedAt'],
        }));
        await commitWrites(ops, req.user!.bearerToken);
        res.status(201).json({ ok: true, count: ops.length });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  adminRouter.post(
    '/products',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body as Record<string, unknown>;
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const category =
          typeof body.category === 'string' ? body.category.trim() : '';
        const price = Number(body.price);

        if (name.length < 2 || name.length > 100) {
          res
            .status(400)
            .json({ error: 'Product name must be 2–100 characters.' });
          return;
        }
        if (category.length < 2 || category.length > 60) {
          res
            .status(400)
            .json({ error: 'Category must be 2–60 characters.' });
          return;
        }
        if (!Number.isFinite(price) || price < 0 || price > 500000) {
          res
            .status(400)
            .json({ error: 'Price must be between 0 and 500,000 PKR.' });
          return;
        }

        const docId = makeDocId('prod');
        const payload = {
          name: name.slice(0, 100),
          category: category.slice(0, 60),
          price,
          description:
            typeof body.description === 'string'
              ? body.description.trim().slice(0, 500)
              : '',
          imageUrl: sanitizeServerUrl(body.imageUrl),
          available: body.available !== false,
          featured: Boolean(body.featured),
          isPlaceholder: Boolean(body.isPlaceholder),
          sortOrder: Math.max(
            0,
            Math.min(10000, Number(body.sortOrder) || 10),
          ),
        };
        await commitWrites(
          [
            {
              collection: 'products',
              docId,
              data: payload,
              serverTimestampFields: ['updatedAt'],
              existsPrecondition: false,
            },
          ],
          req.user!.bearerToken,
        );
        res.status(201).json({ product: { id: docId, ...payload } });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  adminRouter.patch(
    '/products/:id',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid product ID.' });
          return;
        }
        const token = req.user!.bearerToken;
        const existing = await getDocument<Record<string, unknown>>(
          'products',
          id,
          token,
        );
        if (!existing) {
          res.status(404).json({ error: 'Product not found.' });
          return;
        }
        const body = req.body as Record<string, unknown>;
        const name =
          typeof body.name === 'string'
            ? body.name.trim()
            : String(existing.name || '');
        const category =
          typeof body.category === 'string'
            ? body.category.trim()
            : String(existing.category || '');
        const price =
          body.price !== undefined
            ? Number(body.price)
            : Number(existing.price);

        if (name.length < 2 || name.length > 100) {
          res
            .status(400)
            .json({ error: 'Product name must be 2–100 characters.' });
          return;
        }
        if (category.length < 2 || category.length > 60) {
          res
            .status(400)
            .json({ error: 'Category must be 2–60 characters.' });
          return;
        }
        if (!Number.isFinite(price) || price < 0 || price > 500000) {
          res
            .status(400)
            .json({ error: 'Price must be between 0 and 500,000 PKR.' });
          return;
        }

        const payload = {
          name: name.slice(0, 100),
          category: category.slice(0, 60),
          price,
          description:
            typeof body.description === 'string'
              ? body.description.trim().slice(0, 500)
              : String(existing.description || '').slice(0, 500),
          imageUrl:
            body.imageUrl !== undefined
              ? sanitizeServerUrl(body.imageUrl)
              : sanitizeServerUrl(existing.imageUrl),
          available:
            body.available !== undefined
              ? Boolean(body.available)
              : Boolean(existing.available),
          featured:
            body.featured !== undefined
              ? Boolean(body.featured)
              : Boolean(existing.featured),
          isPlaceholder:
            body.isPlaceholder !== undefined
              ? Boolean(body.isPlaceholder)
              : Boolean(existing.isPlaceholder),
          sortOrder:
            body.sortOrder !== undefined
              ? Math.max(0, Math.min(10000, Number(body.sortOrder) || 0))
              : Number(existing.sortOrder || 0),
        };

        await commitWrites(
          [
            {
              collection: 'products',
              docId: id,
              data: payload,
              serverTimestampFields: ['updatedAt'],
              existsPrecondition: true,
            },
          ],
          token,
        );
        res.json({ product: { id, ...payload } });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  adminRouter.delete(
    '/products/:id',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid product ID.' });
          return;
        }
        await commitWrites(
          [{ collection: 'products', docId: id, deleteDoc: true }],
          req.user!.bearerToken,
        );
        res.json({ ok: true, id });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // Orders Management
  adminRouter.patch(
    '/orders/:id/status',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid order ID.' });
          return;
        }
        const status = (req.body as Record<string, unknown>)?.status;
        if (
          typeof status !== 'string' ||
          !(ORDER_STATUSES as readonly string[]).includes(status)
        ) {
          res.status(400).json({ error: 'Invalid order status value.' });
          return;
        }

        const token = req.user!.bearerToken;
        const existing = await getDocument<Record<string, unknown>>(
          'orders',
          id,
          token,
        );
        if (!existing) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }

        await commitWrites(
          [
            {
              collection: 'orders',
              docId: id,
              data: {
                status,
              },
              updateMask: ['status'],
              serverTimestampFields: ['updatedAt'],
              existsPrecondition: true,
            },
          ],
          token,
        );
        res.json({ ok: true, id, status });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // Customers Management & Order History
  adminRouter.get(
    '/customers',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const customers = await listDocuments<Record<string, unknown>>(
          'customers',
          req.user!.bearerToken,
          150,
        );
        res.json({ customers });
      } catch (err) {
        sendError(res, err, 500);
      }
    },
  );

  adminRouter.get(
    '/customers/:uid/orders',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const uid = req.params.uid;
        if (!VALID_ID_RE.test(uid) || uid.length > 128) {
          res.status(400).json({ error: 'Invalid customer UID.' });
          return;
        }
        const orders = await runStructuredQuery<Record<string, unknown>>(
          {
            from: [{ collectionId: 'orders' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'customerId' },
                op: 'EQUAL',
                value: { stringValue: uid },
              },
            },
            limit: 50,
          },
          req.user!.bearerToken,
        );
        orders.sort((a, b) =>
          String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
        );
        res.json({ orders });
      } catch (err) {
        sendError(res, err, 500);
      }
    },
  );

  adminRouter.patch(
    '/customers/:id/status',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid customer ID.' });
          return;
        }
        const status = (req.body as Record<string, unknown>)?.status;
        if (status !== 'active' && status !== 'suspended') {
          res.status(400).json({ error: 'Status must be active or suspended.' });
          return;
        }
        const token = req.user!.bearerToken;
        const existing = await getDocument<Record<string, unknown>>(
          'customers',
          id,
          token,
        );
        if (!existing) {
          res.status(404).json({ error: 'Customer not found.' });
          return;
        }
        await commitWrites(
          [
            {
              collection: 'customers',
              docId: id,
              data: {
                status,
              },
              updateMask: ['status'],
              serverTimestampFields: ['updatedAt'],
              existsPrecondition: true,
            },
          ],
          token,
        );
        res.json({ ok: true, id, status });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // Website Settings
  adminRouter.put(
    '/settings',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const b = req.body as Record<string, unknown>;
        const str = (key: string, max: number) =>
          typeof b[key] === 'string' ? b[key].slice(0, max) : '';

        const payload = {
          heroHeadline: str('heroHeadline', 120),
          heroTagline: str('heroTagline', 300),
          aboutIntro: str('aboutIntro', 1000),
          aboutStory: str('aboutStory', 1500),
          aboutMission: str('aboutMission', 600),
          aboutVision: str('aboutVision', 600),
          aboutQuality: str('aboutQuality', 800),
          phone: str('phone', 40),
          whatsapp: str('whatsapp', 40),
          email: str('email', 120),
          address: str('address', 300),
          city: str('city', 80),
          openingHours: str('openingHours', 160),
          mapsQuery: str('mapsQuery', 300),
          instagramUrl: sanitizeServerUrl(b.instagramUrl).slice(0, 200),
          deliveryCharge: Math.max(
            0,
            Math.min(10000, Number(b.deliveryCharge) || 0),
          ),
          freeDeliveryThreshold: Math.max(
            0,
            Math.min(100000, Number(b.freeDeliveryThreshold) || 0),
          ),
          bankTransferEnabled: Boolean(b.bankTransferEnabled),
          bankTransferInstructions: str('bankTransferInstructions', 500),
          cancellationPolicy: str('cancellationPolicy', 1200),
          deliveryPolicy: str('deliveryPolicy', 1200),
          logoUrl: sanitizeServerUrl(b.logoUrl),
          isPlaceholderConfig: false,
        };

        await commitWrites(
          [
            {
              collection: 'siteSettings',
              docId: 'main',
              data: payload,
              serverTimestampFields: ['updatedAt'],
            },
          ],
          req.user!.bearerToken,
        );
        res.json({ siteSettings: payload });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // Offers
  adminRouter.post(
    '/offers',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const b = req.body as Record<string, unknown>;
        const title = typeof b.title === 'string' ? b.title.trim() : '';
        const category =
          typeof b.category === 'string' &&
          (OFFER_CATEGORIES as readonly string[]).includes(b.category)
            ? b.category
            : 'Burger Combos';
        if (title.length < 2 || title.length > 120) {
          res
            .status(400)
            .json({ error: 'Offer title must be 2–120 characters.' });
          return;
        }
        const docId = makeDocId('off');
        const payload = {
          title: title.slice(0, 120),
          category,
          description:
            typeof b.description === 'string'
              ? b.description.trim().slice(0, 500)
              : '',
          price: Math.max(0, Math.min(500000, Number(b.price) || 0)),
          badgeText:
            typeof b.badgeText === 'string'
              ? b.badgeText.trim().slice(0, 60)
              : '',
          imageUrl: sanitizeServerUrl(b.imageUrl),
          active: b.active !== false,
          isPlaceholder: false,
        };
        await commitWrites(
          [
            {
              collection: 'offers',
              docId,
              data: payload,
              serverTimestampFields: ['updatedAt'],
              existsPrecondition: false,
            },
          ],
          req.user!.bearerToken,
        );
        res.status(201).json({ offer: { id: docId, ...payload } });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  adminRouter.delete(
    '/offers/:id',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid offer ID.' });
          return;
        }
        await commitWrites(
          [{ collection: 'offers', docId: id, deleteDoc: true }],
          req.user!.bearerToken,
        );
        res.json({ ok: true, id });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // FAQs
  adminRouter.post(
    '/faqs',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const b = req.body as Record<string, unknown>;
        const question =
          typeof b.question === 'string' ? b.question.trim() : '';
        const answer = typeof b.answer === 'string' ? b.answer.trim() : '';
        const section =
          typeof b.section === 'string' &&
          (FAQ_SECTIONS as readonly string[]).includes(b.section)
            ? b.section
            : 'Ordering';
        if (question.length < 3 || answer.length < 3) {
          res
            .status(400)
            .json({ error: 'Question and answer must be at least 3 characters.' });
          return;
        }
        const docId = makeDocId('faq');
        const payload = {
          question: question.slice(0, 200),
          answer: answer.slice(0, 1500),
          section,
          sortOrder: Math.max(0, Math.min(10000, Number(b.sortOrder) || 1)),
          isPlaceholder: false,
        };
        await commitWrites(
          [
            {
              collection: 'faqs',
              docId,
              data: payload,
              serverTimestampFields: ['updatedAt'],
              existsPrecondition: false,
            },
          ],
          req.user!.bearerToken,
        );
        res.status(201).json({ faq: { id: docId, ...payload } });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  adminRouter.delete(
    '/faqs/:id',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid FAQ ID.' });
          return;
        }
        await commitWrites(
          [{ collection: 'faqs', docId: id, deleteDoc: true }],
          req.user!.bearerToken,
        );
        res.json({ ok: true, id });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  // Reviews Moderation
  adminRouter.patch(
    '/reviews/:id',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid review ID.' });
          return;
        }
        const approved = Boolean((req.body as Record<string, unknown>)?.approved);
        const token = req.user!.bearerToken;
        const existing = await getDocument<Record<string, unknown>>(
          'reviews',
          id,
          token,
        );
        if (!existing) {
          res.status(404).json({ error: 'Review not found.' });
          return;
        }
        await commitWrites(
          [
            {
              collection: 'reviews',
              docId: id,
              data: {
                approved,
              },
              updateMask: ['approved'],
              existsPrecondition: true,
            },
          ],
          token,
        );
        res.json({ ok: true, id, approved });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  adminRouter.delete(
    '/reviews/:id',
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = req.params.id;
        if (!VALID_ID_RE.test(id) || id.length > 128) {
          res.status(400).json({ error: 'Invalid review ID.' });
          return;
        }
        await commitWrites(
          [{ collection: 'reviews', docId: id, deleteDoc: true }],
          req.user!.bearerToken,
        );
        res.json({ ok: true, id });
      } catch (err) {
        sendError(res, err, 400);
      }
    },
  );

  router.use('/admin', adminRouter);

  // Catch-all for unknown /api routes
  router.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Structured JSON error handler (including JSON body parse & Multer errors)
  router.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof multer.MulterError) {
        res.status(400).json({
          error:
            err.code === 'LIMIT_FILE_SIZE'
              ? 'Uploaded image exceeds the 5 MB size limit.'
              : err.message,
        });
        return;
      }
      if (
        err instanceof SyntaxError &&
        'status' in err &&
        (err as SyntaxError & { status?: number }).status === 400
      ) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
      sendError(res, err, 500);
    },
  );

  return router;
}

export function mountBackendMiddleware(app: express.Express): void {
  app.set('trust proxy', 1);
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch (err) {
    console.warn('[BITE LAB Uploads] Unable to initialize uploads directory:', err);
  }
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      next();
    },
    express.static(UPLOADS_DIR),
  );
  app.use('/api', createApiRouter());
}
