import crypto from 'node:crypto';
import { getDocument, listDocuments } from './firestoreRest.ts';

export interface ServerProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  available: boolean;
  featured: boolean;
  isPlaceholder: boolean;
  sortOrder: number;
}

export interface ServerSiteSettings {
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  bankTransferEnabled: boolean;
}

export interface ServerOffer {
  id: string;
  title: string;
  price: number;
  active: boolean;
}

export const DEFAULT_SERVER_OFFERS: ServerOffer[] = [
  {
    id: 'sample-offer-combo',
    title: 'Burger Combo Offer (Editable Template)',
    price: 1150,
    active: true,
  },
  {
    id: 'sample-offer-student',
    title: 'Campus & Student Deal (Editable Template)',
    price: 890,
    active: true,
  },
  {
    id: 'sample-offer-family',
    title: 'Family Feast Deal (Editable Template)',
    price: 3450,
    active: true,
  },
];

export const DEFAULT_CATEGORY_NAMES = [
  'Burgers',
  'Pizzas',
  'Zinger & Chicken',
  'Fries',
  'Sandwiches',
  'Wraps & Rolls',
  'Snacks',
  'Drinks',
  'Deals & Combos',
] as const;

export const DEFAULT_SERVER_PRODUCTS: ServerProduct[] = [
  {
    id: 'sample-double-smash',
    name: 'Signature Double Smash Burger',
    category: 'Burgers',
    price: 950,
    description:
      'Editable sample item — double seared beef patties, aged cheddar, caramelized onions, crisp lettuce, and toasted brioche bun. Update price & recipe in Admin.',
    imageUrl: '/src/assets/images/bite_lab_smash_burger_1796795734299.jpg',
    available: true,
    featured: true,
    isPlaceholder: true,
    sortOrder: 1,
  },
  {
    id: 'sample-crispy-zinger',
    name: 'Crispy Zinger Fillet Burger',
    category: 'Zinger & Chicken',
    price: 780,
    description:
      'Editable sample item — golden buttermilk-spiced crispy chicken fillet, crunchy slaw, and house garlic mayo. Update price & recipe in Admin.',
    imageUrl: '/src/assets/images/bite_lab_zinger_chicken_1796795734465.jpg',
    available: true,
    featured: true,
    isPlaceholder: true,
    sortOrder: 2,
  },
  {
    id: 'sample-tikka-pizza',
    name: 'Spiced Chicken Tikka Pizza',
    category: 'Pizzas',
    price: 1650,
    description:
      'Editable sample item — stone-baked dough topped with spiced chicken tikka chunks, mozzarella, jalapenos, and bell peppers. Update price & recipe in Admin.',
    imageUrl: '/src/assets/images/bite_lab_artisan_pizza_1796795734412.jpg',
    available: true,
    featured: true,
    isPlaceholder: true,
    sortOrder: 3,
  },
  {
    id: 'sample-masala-fries',
    name: 'Loaded Masala Fries',
    category: 'Fries',
    price: 450,
    description:
      'Editable sample item — crisp golden fries dusted with signature spice blend and herbs. Update price & description in Admin.',
    imageUrl: '/src/assets/images/bite_lab_fries_wraps_1796795735100.jpg',
    available: true,
    featured: false,
    isPlaceholder: true,
    sortOrder: 4,
  },
  {
    id: 'sample-grilled-wrap',
    name: 'Grilled Chicken Tortilla Wrap',
    category: 'Wraps & Rolls',
    price: 690,
    description:
      'Editable sample item — char-grilled chicken strips, fresh greens, tomatoes, and herb dressing wrapped in toasted tortilla. Update in Admin.',
    imageUrl: '/src/assets/images/bite_lab_fries_wraps_1796795735100.jpg',
    available: true,
    featured: true,
    isPlaceholder: true,
    sortOrder: 5,
  },
  {
    id: 'sample-club-sandwich',
    name: 'Toasted Chicken Club Sandwich',
    category: 'Sandwiches',
    price: 720,
    description:
      'Editable sample item — triple-decker toasted sandwich with grilled chicken, crisp lettuce, and signature spread. Update in Admin.',
    imageUrl: '',
    available: true,
    featured: false,
    isPlaceholder: true,
    sortOrder: 6,
  },
  {
    id: 'sample-crispy-wings',
    name: 'Hot & Crispy Chicken Bites (6 pcs)',
    category: 'Snacks',
    price: 620,
    description:
      'Editable sample item — bite-sized crispy spiced chicken tenders served with house dip. Update in Admin.',
    imageUrl: '',
    available: true,
    featured: false,
    isPlaceholder: true,
    sortOrder: 7,
  },
  {
    id: 'sample-mint-cooler',
    name: 'Chilled Mint Lemon Cooler',
    category: 'Drinks',
    price: 280,
    description:
      'Editable sample item — refreshing citrus and mint cooler served ice cold. Update drink options & prices in Admin.',
    imageUrl: '',
    available: true,
    featured: false,
    isPlaceholder: true,
    sortOrder: 8,
  },
  {
    id: 'sample-lab-duo-combo',
    name: 'BITE LAB Duo Combo',
    category: 'Deals & Combos',
    price: 1890,
    description:
      'Editable sample combo — configure your exact combo items and verified PKR price in Admin.',
    imageUrl: '/src/assets/images/bite_lab_hero_feast_1796795733867.jpg',
    available: true,
    featured: false,
    isPlaceholder: true,
    sortOrder: 9,
  },
];

export interface RequestedOrderItem {
  productId: string;
  quantity: number;
}

export interface CalculatedOrderResult {
  orderNumber: string;
  items: {
    productId: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
}

export function computeOrderTotalsFromCatalog(params: {
  requestedItems: RequestedOrderItem[];
  catalog: ServerProduct[];
  offers?: ServerOffer[];
  settings: ServerSiteSettings;
  paymentMethod: 'Cash on Delivery' | 'Bank Transfer';
}): CalculatedOrderResult {
  const { requestedItems, catalog, offers = [], settings, paymentMethod } = params;

  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    throw new Error('Order must contain at least 1 item.');
  }
  if (requestedItems.length > 25) {
    throw new Error('Order cannot exceed 25 line items.');
  }

  if (paymentMethod === 'Bank Transfer' && !settings.bankTransferEnabled) {
    throw new Error('Bank Transfer is not currently enabled.');
  }

  const catalogMap = new Map<string, ServerProduct>();
  for (const prod of catalog) {
    catalogMap.set(prod.id, prod);
  }
  const offerMap = new Map<string, ServerOffer>();
  for (const offer of offers) {
    offerMap.set(offer.id, offer);
  }

  const mergedQuantities = new Map<string, number>();
  for (const reqItem of requestedItems) {
    if (!reqItem || typeof reqItem.productId !== 'string') {
      throw new Error('Invalid product reference in order.');
    }
    const productId = reqItem.productId.trim();
    const qty = Math.floor(Number(reqItem.quantity));
    if (!productId || !Number.isFinite(qty) || qty < 1 || qty > 50) {
      throw new Error('Item quantity must be between 1 and 50.');
    }
    const current = mergedQuantities.get(productId) || 0;
    const nextQty = current + qty;
    if (nextQty > 50) {
      throw new Error('Total quantity for an item cannot exceed 50.');
    }
    mergedQuantities.set(productId, nextQty);
  }

  const trustedItems: CalculatedOrderResult['items'] = [];
  let subtotal = 0;

  for (const [productId, quantity] of mergedQuantities.entries()) {
    if (productId.startsWith('offer-')) {
      const offerId = productId.slice('offer-'.length);
      const offer = offerMap.get(offerId);
      if (!offer) {
        throw new Error(`Deal "${offerId}" does not exist.`);
      }
      if (!offer.active) {
        throw new Error(`"${offer.title}" is no longer active.`);
      }
      const trustedPrice = Math.max(0, Number(offer.price) || 0);
      trustedItems.push({
        productId: productId.slice(0, 128),
        name: offer.title.slice(0, 120),
        price: trustedPrice,
        quantity,
      });
      subtotal += trustedPrice * quantity;
      continue;
    }

    const product = catalogMap.get(productId);
    if (!product) {
      throw new Error(`Product "${productId}" does not exist in the menu.`);
    }
    if (!product.available) {
      throw new Error(`"${product.name}" is currently unavailable.`);
    }
    const trustedPrice = Math.max(0, Number(product.price) || 0);
    trustedItems.push({
      productId: product.id.slice(0, 128),
      name: product.name.slice(0, 120),
      price: trustedPrice,
      quantity,
    });
    subtotal += trustedPrice * quantity;
  }

  const baseDelivery = Math.max(0, Number(settings.deliveryCharge) || 0);
  const freeThreshold = Math.max(0, Number(settings.freeDeliveryThreshold) || 0);
  const deliveryCharge =
    freeThreshold > 0 && subtotal >= freeThreshold ? 0 : baseDelivery;

  const total = subtotal + deliveryCharge;
  const timeCode = Date.now().toString(36).slice(-4).toUpperCase();
  const orderNumber = `BL-${timeCode}-${crypto.randomInt(1000, 9999)}`;

  return {
    orderNumber,
    items: trustedItems,
    subtotal,
    deliveryCharge,
    total,
  };
}

export async function calculateAuthoritativeOrder(params: {
  requestedItems: RequestedOrderItem[];
  paymentMethod: 'Cash on Delivery' | 'Bank Transfer';
}): Promise<CalculatedOrderResult> {
  const [liveProducts, liveOffers, settingsDoc] = await Promise.all([
    listDocuments<Record<string, unknown>>('products', undefined, 200),
    listDocuments<Record<string, unknown>>('offers', undefined, 100),
    getDocument<Record<string, unknown>>('siteSettings', 'main'),
  ]);

  const catalog: ServerProduct[] =
    liveProducts.length > 0
      ? liveProducts.map((p) => ({
          id: p.id,
          name: String(p.name || ''),
          category: String(p.category || ''),
          price: Number(p.price) || 0,
          description: String(p.description || ''),
          imageUrl: String(p.imageUrl || ''),
          available: Boolean(p.available),
          featured: Boolean(p.featured),
          isPlaceholder: Boolean(p.isPlaceholder),
          sortOrder: Number(p.sortOrder) || 0,
        }))
      : DEFAULT_SERVER_PRODUCTS;

  const offers: ServerOffer[] =
    liveOffers.length > 0
      ? liveOffers.map((o) => ({
          id: o.id,
          title: String(o.title || ''),
          price: Number(o.price) || 0,
          active: o.active !== false,
        }))
      : DEFAULT_SERVER_OFFERS;

  const settings: ServerSiteSettings = {
    deliveryCharge: Number(settingsDoc?.deliveryCharge) || 0,
    freeDeliveryThreshold: Number(settingsDoc?.freeDeliveryThreshold) || 0,
    bankTransferEnabled: Boolean(settingsDoc?.bankTransferEnabled),
  };

  return computeOrderTotalsFromCatalog({
    requestedItems: params.requestedItems,
    catalog,
    offers,
    settings,
    paymentMethod: params.paymentMethod,
  });
}
