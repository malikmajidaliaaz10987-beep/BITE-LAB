import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  DEFAULT_SITE_SETTINGS,
  EDITABLE_PLACEHOLDER_FAQS,
  EDITABLE_PLACEHOLDER_OFFERS,
  EDITABLE_PLACEHOLDER_PRODUCTS,
} from '../data/defaults';
import { sanitizeSafeUrl } from '../lib/url';
import {
  AppRoute,
  CartItem,
  CategoryItem,
  FaqItem,
  MENU_CATEGORIES,
  Offer,
  Order,
  Product,
  Review,
  SiteSettings,
} from '../types';

interface AppContextValue {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signInWithGoogleRedirect: () => Promise<void>;
  logout: () => Promise<void>;

  products: Product[];
  usingPlaceholderProducts: boolean;
  categories: CategoryItem[];
  offers: Offer[];
  usingPlaceholderOffers: boolean;
  faqs: FaqItem[];
  usingPlaceholderFaqs: boolean;
  reviews: Review[];
  siteSettings: SiteSettings;
  catalogLoading: boolean;
  refreshPublicCatalog: () => Promise<void>;

  cart: CartItem[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  orderNow: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;

  myOrders: Order[];
  ordersLoading: boolean;
  loadMyOrders: () => Promise<void>;
  toast: string | null;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const CART_STORAGE_KEY = 'bite_lab_cart_v1';

function normalizeRoute(path: string): AppRoute {
  const clean = path.replace(/\/+$/, '') || '/';
  if (
    clean === '/' ||
    clean === '/menu' ||
    clean === '/about' ||
    clean === '/offers' ||
    clean === '/contact' ||
    clean === '/faq' ||
    clean === '/admin'
  ) {
    return clean;
  }
  return '/';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    normalizeRoute(window.location.pathname),
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [firestoreCategories, setFirestoreCategories] = useState<CategoryItem[]>([]);
  const [firestoreOffers, setFirestoreOffers] = useState<Offer[]>([]);
  const [firestoreFaqs, setFirestoreFaqs] = useState<FaqItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore invalid storage
    }
    return [];
  });
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const signingInRef = useRef(false);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const titles: Record<AppRoute, string> = {
      '/': 'BITE LAB – Fast Food & Online Ordering Pakistan',
      '/menu': 'BITE LAB – Menu | Burgers, Pizzas, Zinger & Wraps',
      '/about': 'BITE LAB – About Us & Kitchen Standards',
      '/offers': 'BITE LAB – Special Offers & Deals',
      '/contact': 'BITE LAB – Contact & Order Online',
      '/faq': 'BITE LAB – FAQ & Customer Support',
      '/admin': 'BITE LAB – Owner Admin Dashboard',
    };
    document.title = titles[route];
  }, [route]);

  useEffect(() => {
    const faviconEl = document.getElementById('app-favicon') as HTMLLinkElement | null;
    if (!faviconEl) return;

    const safeLogo = sanitizeSafeUrl(siteSettings.logoUrl);
    if (!safeLogo) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (cancelled) return;
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          faviconEl.href = safeLogo;
          return;
        }
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        const scale = Math.min(size / img.width, size / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
        faviconEl.type = 'image/png';
        faviconEl.href = canvas.toDataURL('image/png');
      } catch {
        faviconEl.href = safeLogo;
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        faviconEl.href = safeLogo;
      }
    };
    img.src = safeLogo;

    return () => {
      cancelled = true;
    };
  }, [siteSettings.logoUrl]);

  const navigate = (to: AppRoute) => {
    if (to !== route) {
      window.history.pushState({}, '', to);
      setRoute(to);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const refreshPublicCatalog = async () => {
    setCatalogLoading(true);
    try {
      const [prodSnap, catSnap, offerSnap, faqSnap, reviewSnap, settingsSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'products'), orderBy('sortOrder', 'asc'), limit(100))),
          getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50))),
          getDocs(query(collection(db, 'offers'), limit(50))),
          getDocs(query(collection(db, 'faqs'), orderBy('sortOrder', 'asc'), limit(50))),
          getDocs(
            query(
              collection(db, 'reviews'),
              where('approved', '==', true),
              limit(20),
            ),
          ),
          getDoc(doc(db, 'siteSettings', 'main')),
        ]);

      setFirestoreProducts(
        prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })),
      );
      setFirestoreCategories(
        catSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CategoryItem, 'id'>),
        })),
      );
      setFirestoreOffers(
        offerSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offer, 'id'>) })),
      );
      setFirestoreFaqs(
        faqSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FaqItem, 'id'>) })),
      );
      setReviews(
        reviewSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) })),
      );
      if (settingsSnap.exists()) {
        setSiteSettings({
          ...DEFAULT_SITE_SETTINGS,
          ...(settingsSnap.data() as Partial<SiteSettings>),
        });
      } else {
        setSiteSettings(DEFAULT_SITE_SETTINGS);
      }
    } catch (err) {
      console.error('Failed loading public catalog:', err);
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    void refreshPublicCatalog();
  }, []);

  useEffect(() => {
    let active = true;
    getRedirectResult(auth)
      .then((cred) => {
        if (active && cred?.user) {
          setAuthError(null);
          showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to complete redirected Google sign-in.';
        setAuthError(msg);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setMyOrders([]);
        setAuthReady(true);
        return;
      }

      // Check admin role cleanly
      let adminVerified = false;
      if (
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
      ) {
        adminVerified = true;
      } else {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
          adminVerified = adminDoc.exists();
        } catch {
          adminVerified = false;
        }
      }
      setIsAdmin(adminVerified);

      // Ensure customer record exists in /customers/{uid}
      if (nextUser.emailVerified) {
        try {
          const custRef = doc(db, 'customers', nextUser.uid);
          const existingCust = await getDoc(custRef);
          if (!existingCust.exists()) {
            await setDoc(custRef, {
              uid: nextUser.uid,
              displayName: (nextUser.displayName || nextUser.email || 'Customer').slice(0, 100),
              email: (nextUser.email || '').slice(0, 150),
              phone: '',
              defaultAddress: '',
              status: 'active',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('Customer profile sync check:', err);
        }
      }

      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const sortOrdersDesc = (list: Order[]): Order[] => {
    const getTimeMs = (val: unknown): number => {
      if (!val) return 0;
      if (typeof val === 'string') {
        const parsed = Date.parse(val);
        return Number.isFinite(parsed) ? parsed : 0;
      }
      if (typeof val === 'object') {
        const obj = val as { seconds?: number; toMillis?: () => number };
        if (typeof obj.toMillis === 'function') return obj.toMillis();
        if (typeof obj.seconds === 'number') return obj.seconds * 1000;
      }
      return 0;
    };
    return [...list].sort(
      (a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt),
    );
  };

  const loadMyOrders = async () => {
    const current = auth.currentUser;
    if (!current?.uid || !current.emailVerified) return;
    try {
      const q = query(
        collection(db, 'orders'),
        where('customerId', '==', current.uid),
        limit(30),
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Order, 'id'>),
      }));
      setMyOrders(sortOrdersDesc(list));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  };

  const uid = user?.uid ?? null;
  const emailVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    if (!authReady || !uid || !emailVerified) {
      setOrdersLoading(false);
      return;
    }

    setOrdersLoading(true);
    const liveQuery = query(
      collection(db, 'orders'),
      where('customerId', '==', uid),
      limit(30),
    );

    const unsubscribe = onSnapshot(
      liveQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Order, 'id'>),
        }));
        setMyOrders(sortOrdersDesc(list));
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      },
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified]);

  const clearAuthError = () => setAuthError(null);

  const signInWithGoogleRedirect = async (): Promise<void> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err: unknown) {
      setSigningIn(false);
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const msg =
        code === 'auth/unauthorized-domain'
          ? 'This domain is not listed under Firebase Authentication Authorized Domains.'
          : 'Unable to start Google redirect sign-in. Please open this page in Chrome or Safari and try again.';
      setAuthError(msg);
      showToast(msg);
    }
  };

  const signInWithGoogle = async (): Promise<User | null> => {
    if (signingInRef.current) {
      return null;
    }
    signingInRef.current = true;
    setSigningIn(true);
    setAuthError(null);

    // Safety guard: release lock if a mobile browser/webview drops a popup silently
    const lockTimeout = window.setTimeout(() => {
      signingInRef.current = false;
      setSigningIn(false);
    }, 45_000);

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      return cred.user;
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const inIframe = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();

      if (
        !inIframe &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          code === 'auth/web-storage-unsupported')
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch {
          const msg =
            'Mobile browser blocked sign-in popup and redirect. Please open in Chrome or Safari and allow popups.';
          setAuthError(msg);
          showToast(msg);
          return null;
        }
      }

      let message = 'Unable to complete Google sign-in. Please try again.';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        message =
          'Sign-in popup was closed before completing. Tap Sign In again when ready.';
      } else if (code === 'auth/popup-blocked') {
        message = inIframe
          ? 'Sign-in popup was blocked by this preview frame. Allow popups or open this page in a new browser tab.'
          : 'Sign-in popup was blocked by your mobile browser. Allow popups or tap Use Redirect Sign-In below.';
      } else if (code === 'auth/unauthorized-domain') {
        message =
          'This domain is not listed under Firebase Authentication Authorized Domains.';
      } else if (code === 'auth/network-request-failed') {
        message =
          'Network error while contacting Google Sign-In. Check your internet connection and try again.';
      } else if (
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        message =
          'This browser blocks third-party sign-in storage inside embedded frames. Open this page directly in Chrome or Safari.';
      }

      setAuthError(message);
      showToast(message);
      return null;
    } finally {
      window.clearTimeout(lockTimeout);
      signingInRef.current = false;
      setSigningIn(false);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setAuthError(null);
    showToast('Signed out');
    if (route === '/admin') {
      navigate('/');
    }
  };

  const addToCart = (item: Omit<CartItem, 'quantity'>, quantity = 1) => {
    const safeQty = Math.max(1, Math.min(50, Math.floor(quantity)));
    setCart((prev) => {
      const existing = prev.find((p) => p.productId === item.productId);
      if (existing) {
        return prev.map((p) =>
          p.productId === item.productId
            ? { ...p, quantity: Math.min(50, p.quantity + safeQty) }
            : p,
        );
      }
      return [...prev, { ...item, quantity: safeQty }];
    });
    showToast(`Added ${item.name} (${safeQty}x) to your bag`);
  };

  const orderNow = (item: Omit<CartItem, 'quantity'>, quantity = 1) => {
    const safeQty = Math.max(1, Math.min(50, Math.floor(quantity)));
    setCart((prev) => {
      const existing = prev.find((p) => p.productId === item.productId);
      if (existing) {
        return prev;
      }
      return [...prev, { ...item, quantity: safeQty }];
    });
    setCartDrawerOpen(false);
    navigate('/contact');
  };

  const updateCartQty = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((p) => p.productId !== productId));
      return;
    }
    const safeQty = Math.min(50, Math.floor(quantity));
    setCart((prev) =>
      prev.map((p) => (p.productId === productId ? { ...p, quantity: safeQty } : p)),
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((p) => p.productId !== productId));
  };

  const clearCart = () => setCart([]);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart],
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart],
  );

  const usingPlaceholderProducts = firestoreProducts.length === 0;
  const products = usingPlaceholderProducts
    ? EDITABLE_PLACEHOLDER_PRODUCTS
    : firestoreProducts;

  const usingPlaceholderOffers = firestoreOffers.length === 0;
  const offers = usingPlaceholderOffers
    ? EDITABLE_PLACEHOLDER_OFFERS
    : firestoreOffers;

  const usingPlaceholderFaqs = firestoreFaqs.length === 0;
  const faqs = usingPlaceholderFaqs
    ? EDITABLE_PLACEHOLDER_FAQS
    : firestoreFaqs;

  const categories: CategoryItem[] = useMemo(() => {
    if (firestoreCategories.length > 0) return firestoreCategories;
    return MENU_CATEGORIES.map((name, idx) => ({
      id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: '',
      sortOrder: idx + 1,
      active: true,
    }));
  }, [firestoreCategories]);

  const value: AppContextValue = {
    route,
    navigate,
    user,
    authReady,
    signingIn,
    authError,
    clearAuthError,
    isAdmin,
    signInWithGoogle,
    signInWithGoogleRedirect,
    logout,
    products,
    usingPlaceholderProducts,
    categories,
    offers,
    usingPlaceholderOffers,
    faqs,
    usingPlaceholderFaqs,
    reviews,
    siteSettings,
    catalogLoading,
    refreshPublicCatalog,
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    addToCart,
    orderNow,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartCount,
    cartSubtotal,
    myOrders,
    ordersLoading,
    loadMyOrders,
    toast,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export async function submitCustomerReview(params: {
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
}) {
  try {
    await addDoc(collection(db, 'reviews'), {
      userId: params.userId,
      authorName: params.authorName.trim().slice(0, 80),
      rating: Math.max(1, Math.min(5, Math.round(params.rating))),
      comment: params.comment.trim().slice(0, 500),
      approved: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reviews');
  }
}
