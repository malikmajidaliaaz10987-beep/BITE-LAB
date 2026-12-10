export const MENU_CATEGORIES = [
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

export type MenuCategory = (typeof MENU_CATEGORIES)[number] | (string & {});

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  active: boolean;
  updatedAt?: unknown;
}

export const OFFER_CATEGORIES = [
  'Burger Combos',
  'Family Deals',
  'Student Deals',
  'Limited-Time Offers',
] as const;

export type OfferCategory = (typeof OFFER_CATEGORIES)[number];

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Completed',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const FAQ_SECTIONS = [
  'Ordering',
  'Delivery',
  'Payment',
  'Cancellation',
  'Support',
] as const;

export type FaqSection = (typeof FAQ_SECTIONS)[number];

export interface Product {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  imageUrl: string;
  available: boolean;
  featured: boolean;
  isPlaceholder: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface Offer {
  id: string;
  title: string;
  category: OfferCategory;
  description: string;
  price: number;
  badgeText: string;
  imageUrl: string;
  active: boolean;
  isPlaceholder: boolean;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  category?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  phone: string;
  deliveryAddress: string;
  instructions: string;
  paymentMethod: 'Cash on Delivery' | 'Bank Transfer';
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerProfile {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  defaultAddress: string;
  status: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt?: unknown;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  section: FaqSection;
  sortOrder: number;
  isPlaceholder: boolean;
  updatedAt?: unknown;
}

export interface SiteSettings {
  heroHeadline: string;
  heroTagline: string;
  aboutIntro: string;
  aboutStory: string;
  aboutMission: string;
  aboutVision: string;
  aboutQuality: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  openingHours: string;
  mapsQuery: string;
  instagramUrl: string;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  bankTransferEnabled: boolean;
  bankTransferInstructions: string;
  cancellationPolicy: string;
  deliveryPolicy: string;
  logoUrl: string;
  isPlaceholderConfig: boolean;
  updatedAt?: unknown;
}

export type AppRoute =
  | '/'
  | '/menu'
  | '/about'
  | '/offers'
  | '/contact'
  | '/faq'
  | '/admin';
