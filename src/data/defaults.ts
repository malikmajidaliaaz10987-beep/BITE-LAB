import { FaqItem, Offer, Product, SiteSettings } from '../types';

export const GENERATED_IMAGES = {
  heroFeast: '/src/assets/images/bite_lab_hero_feast_1796795733867.jpg',
  smashBurger: '/src/assets/images/bite_lab_smash_burger_1796795734299.jpg',
  zingerChicken: '/src/assets/images/bite_lab_zinger_chicken_1796795734465.jpg',
  artisanPizza: '/src/assets/images/bite_lab_artisan_pizza_1796795734412.jpg',
  friesWraps: '/src/assets/images/bite_lab_fries_wraps_1796795735100.jpg',
  kitchenCraft: '/src/assets/images/bite_lab_kitchen_craft_1796795736535.jpg',
} as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroHeadline: 'CRAVING SOMETHING HOT?',
  heroTagline: 'Fresh Bites. Bold Flavours. Pure Happiness.',
  aboutIntro:
    '[Owner Editable Placeholder] Welcome to BITE LAB — Taste the Happiness. Sign in to the Admin Dashboard to customize this introduction with your restaurant story and branch details.',
  aboutStory:
    '[Owner Editable Placeholder] Share how BITE LAB began, the kitchen principles behind your recipes, and how your team serves communities across Pakistan. No unverified history, awards, or external claims are displayed until entered by the owner.',
  aboutMission:
    '[Owner Editable Placeholder] Deliver consistent, freshly cooked fast food with transparent pricing, reliable hygiene standards, and smooth online ordering.',
  aboutVision:
    '[Owner Editable Placeholder] Become a trusted household fast-food kitchen known across Pakistan for bold flavour and dependable service.',
  aboutQuality:
    '[Owner Editable Placeholder] Freshly sourced halal proteins, crisp produce prepped daily, and hot-to-order dispatch packaging. Update your exact kitchen standards in Admin.',
  phone: '0329-6777878',
  whatsapp: '0329-6777878',
  email: '',
  address: '',
  city: 'Pakistan',
  openingHours: 'Configure opening hours in Admin',
  mapsQuery: '',
  instagramUrl: '',
  deliveryCharge: 0,
  freeDeliveryThreshold: 0,
  bankTransferEnabled: false,
  bankTransferInstructions: '',
  cancellationPolicy:
    '[Editable Policy] Orders in Pending status may be cancelled directly from your order history before preparation begins. Update this policy in the Admin Dashboard.',
  deliveryPolicy:
    '[Editable Policy] Delivery coverage areas, dispatch times, and rider charges are set by the BITE LAB branch owner in the Admin Dashboard.',
  logoUrl: '',
  isPlaceholderConfig: true,
};

// Editable sample catalog displayed ONLY when the owner has not yet published items in Firestore.
// Marked with isPlaceholder: true so prices and items are transparently labeled as editable templates.
export const EDITABLE_PLACEHOLDER_PRODUCTS: Product[] = [
  {
    id: 'sample-double-smash',
    name: 'Signature Double Smash Burger',
    category: 'Burgers',
    price: 950,
    description:
      'Editable sample item — double seared beef patties, aged cheddar, caramelized onions, crisp lettuce, and toasted brioche bun. Update price & recipe in Admin.',
    imageUrl: GENERATED_IMAGES.smashBurger,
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
    imageUrl: GENERATED_IMAGES.zingerChicken,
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
    imageUrl: GENERATED_IMAGES.artisanPizza,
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
    imageUrl: GENERATED_IMAGES.friesWraps,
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
    imageUrl: GENERATED_IMAGES.friesWraps,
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
    imageUrl: GENERATED_IMAGES.heroFeast,
    available: true,
    featured: false,
    isPlaceholder: true,
    sortOrder: 9,
  },
];

export const EDITABLE_PLACEHOLDER_OFFERS: Offer[] = [
  {
    id: 'sample-offer-combo',
    title: 'Burger Combo Offer (Editable Template)',
    category: 'Burger Combos',
    description:
      'Owner placeholder — configure verified burger + fries + drink combos and real PKR pricing in the Admin Dashboard.',
    price: 1150,
    badgeText: 'Editable Offer Template',
    imageUrl: GENERATED_IMAGES.smashBurger,
    active: true,
    isPlaceholder: true,
  },
  {
    id: 'sample-offer-student',
    title: 'Campus & Student Deal (Editable Template)',
    category: 'Student Deals',
    description:
      'Owner placeholder — publish verified student bundles and terms directly from Admin > Website & Offers.',
    price: 890,
    badgeText: 'Editable Offer Template',
    imageUrl: GENERATED_IMAGES.zingerChicken,
    active: true,
    isPlaceholder: true,
  },
  {
    id: 'sample-offer-family',
    title: 'Family Feast Deal (Editable Template)',
    category: 'Family Deals',
    description:
      'Owner placeholder — add your verified family box deals and exact serving count in Admin.',
    price: 3450,
    badgeText: 'Editable Offer Template',
    imageUrl: GENERATED_IMAGES.artisanPizza,
    active: true,
    isPlaceholder: true,
  },
];

export const EDITABLE_PLACEHOLDER_FAQS: FaqItem[] = [
  {
    id: 'faq-ordering-1',
    question: 'How do I place an order online at BITE LAB?',
    answer:
      'Browse the Menu, add your favourite items with the desired quantity to your bag, then go to Contact & Order Online. Fill in your delivery details and click Confirm Order to open WhatsApp with your itemized order message ready to send — no account or login needed.',
    section: 'Ordering',
    sortOrder: 1,
    isPlaceholder: true,
  },
  {
    id: 'faq-delivery-1',
    question: 'What are the delivery charges and delivery coverage areas?',
    answer:
      '[Editable Policy] Delivery charges and active neighbourhood zones are configured directly by the BITE LAB branch owner and displayed transparently at checkout before you confirm your order.',
    section: 'Delivery',
    sortOrder: 2,
    isPlaceholder: true,
  },
  {
    id: 'faq-payment-1',
    question: 'Which payment methods are accepted?',
    answer:
      'Cash on Delivery (COD) in Pakistani Rupees (PKR) is supported on all online orders. Bank transfer or digital payment options appear automatically at checkout only when enabled and configured by the restaurant owner.',
    section: 'Payment',
    sortOrder: 3,
    isPlaceholder: true,
  },
  {
    id: 'faq-cancellation-1',
    question: 'Can I cancel or modify my order after placing it?',
    answer:
      '[Editable Policy] While an order is still in Pending status, you can cancel it directly from your Order History before preparation starts. Once confirmed by the kitchen, please contact support immediately.',
    section: 'Cancellation',
    sortOrder: 4,
    isPlaceholder: true,
  },
];

export function formatPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}
