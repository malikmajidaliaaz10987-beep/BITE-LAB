import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from '../components/Navbar';
import {
  DEFAULT_SITE_SETTINGS,
  GENERATED_IMAGES,
  formatPKR,
} from '../data/defaults';
import { apiRequest, uploadAdminImage } from '../lib/api';
import {
  CategoryItem,
  CustomerProfile,
  FAQ_SECTIONS,
  FaqItem,
  FaqSection,
  MENU_CATEGORIES,
  MenuCategory,
  OFFER_CATEGORIES,
  ORDER_STATUSES,
  Offer,
  OfferCategory,
  Order,
  OrderStatus,
  Product,
  Review,
  SiteSettings,
} from '../types';

type AdminTab = 'overview' | 'orders' | 'menu' | 'website' | 'customers';

const INPUT_CLS =
  'w-full rounded-lg bg-[#101010] border border-[#393331] px-3 py-2 text-sm text-white placeholder-[#FFF0DC]/35 focus:outline-none focus:border-[#FF4B16] transition-colors';

const LABEL_CLS =
  'block text-xs font-semibold uppercase tracking-wider text-[#FFF0DC]/75 mb-1.5';

export function AdminDashboard() {
  const {
    user,
    authReady,
    signingIn,
    authError,
    isAdmin,
    siteSettings,
    signInWithGoogle,
    signInWithGoogleRedirect,
    logout,
    navigate,
    refreshPublicCatalog,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  // Filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<MenuCategory | 'All'>('All');

  // Category Editor state
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');

  // Customer Order History inspection
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [loadingCustomerOrders, setLoadingCustomerOrders] = useState(false);

  // Upload states
  const [uploadingProductImg, setUploadingProductImg] = useState(false);
  const [uploadingLogoImg, setUploadingLogoImg] = useState(false);

  // Product Editor state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<{
    name: string;
    category: MenuCategory;
    price: string;
    description: string;
    imageUrl: string;
    available: boolean;
    featured: boolean;
    isPlaceholder: boolean;
    sortOrder: string;
  }>({
    name: '',
    category: 'Burgers',
    price: '',
    description: '',
    imageUrl: GENERATED_IMAGES.smashBurger,
    available: true,
    featured: false,
    isPlaceholder: false,
    sortOrder: '10',
  });

  // Offer Editor state
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [offerForm, setOfferForm] = useState<{
    title: string;
    category: OfferCategory;
    price: string;
    badgeText: string;
    description: string;
    imageUrl: string;
    active: boolean;
  }>({
    title: '',
    category: 'Burger Combos',
    price: '',
    badgeText: 'Limited Offer',
    description: '',
    imageUrl: GENERATED_IMAGES.smashBurger,
    active: true,
  });

  // FAQ Editor state
  const [faqForm, setFaqForm] = useState<{
    question: string;
    answer: string;
    section: FaqSection;
  }>({
    question: '',
    answer: '',
    section: 'Ordering',
  });

  const [savingSettings, setSavingSettings] = useState(false);

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const data = await apiRequest<{
        orders: Order[];
        products: Product[];
        categories: CategoryItem[];
        offers: Offer[];
        faqs: FaqItem[];
        reviews: Review[];
        customers: CustomerProfile[];
        siteSettings: Partial<SiteSettings> | null;
      }>('/api/admin/overview');

      setOrders(data.orders || []);
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setOffers(data.offers || []);
      setFaqs(data.faqs || []);
      setReviews(data.reviews || []);
      setCustomers(data.customers || []);
      if (data.siteSettings) {
        setSettingsForm({
          ...DEFAULT_SITE_SETTINGS,
          ...data.siteSettings,
        });
      }
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to load admin records.',
      );
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    }
  }, [authReady, isAdmin]);

  const availableCategoryNames = useMemo(() => {
    const names = new Set<string>(MENU_CATEGORIES);
    categories.forEach((c) => {
      if (c.name) names.add(c.name);
    });
    products.forEach((p) => {
      if (p.category) names.add(p.category);
    });
    return Array.from(names);
  }, [categories, products]);

  const metrics = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.status === 'Pending').length;
    const completed = orders.filter((o) => o.status === 'Completed').length;
    const cancelled = orders.filter((o) => o.status === 'Cancelled').length;
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((acc, o) => acc + (Number(o.total) || 0), 0);
    return { total, pending, completed, cancelled, revenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${o.orderNumber} ${o.customerName} ${o.phone} ${o.deliveryAddress}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const filteredProducts = useMemo(() => {
    if (menuCategoryFilter === 'All') return products;
    return products.filter((p) => p.category === menuCategoryFilter);
  }, [products, menuCategoryFilter]);

  const handleOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
      );
      showToast(`Order updated to ${nextStatus}`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to update order status.',
      );
    }
  };

  const handleSeedCategories = async () => {
    try {
      await apiRequest('/api/admin/categories/seed-defaults', {
        method: 'POST',
      });
      await loadAdminData();
      await refreshPublicCatalog();
      showToast('Saved 9 default BITE LAB categories to Firestore.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to seed categories.',
      );
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (categoryName.trim().length < 2) {
      showToast('Category name must be at least 2 characters.');
      return;
    }
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: categoryName.trim(),
          description: categoryDescription.trim(),
          sortOrder: categories.length + 1,
          active: true,
        }),
      });
      setCategoryName('');
      setCategoryDescription('');
      await loadAdminData();
      await refreshPublicCatalog();
      showToast('Category saved.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to save category.',
      );
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await apiRequest(`/api/admin/categories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setCategories((prev) => prev.filter((c) => c.id !== id));
      await refreshPublicCatalog();
      showToast('Category removed.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to delete category.',
      );
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm({
      name: '',
      category: 'Burgers',
      price: '',
      description: '',
      imageUrl: GENERATED_IMAGES.smashBurger,
      available: true,
      featured: false,
      isPlaceholder: false,
      sortOrder: String(products.length + 1),
    });
  };

  const handleProductImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingProductImg(true);
    try {
      const uploaded = await uploadAdminImage(file);
      setProductForm((prev) => ({ ...prev, imageUrl: uploaded.url }));
      showToast('Product image uploaded securely.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Image upload failed.',
      );
    } finally {
      setUploadingProductImg(false);
    }
  };

  const handleLogoImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogoImg(true);
    try {
      const uploaded = await uploadAdminImage(file);
      setSettingsForm((prev) => ({ ...prev, logoUrl: uploaded.url }));
      showToast('Logo uploaded! Click "Save Website Settings" to publish.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Logo upload failed.',
      );
    } finally {
      setUploadingLogoImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(0, Number(productForm.price) || 0);
    const sortVal = Math.max(0, Math.min(10000, Number(productForm.sortOrder) || 0));

    if (productForm.name.trim().length < 2) {
      showToast('Product name must be at least 2 characters.');
      return;
    }

    const payload = {
      name: productForm.name.trim().slice(0, 100),
      category: productForm.category,
      price: numericPrice,
      description: productForm.description.trim().slice(0, 500),
      imageUrl: productForm.imageUrl.trim().slice(0, 500),
      available: productForm.available,
      featured: productForm.featured,
      isPlaceholder: productForm.isPlaceholder,
      sortOrder: sortVal,
    };

    try {
      if (editingProductId) {
        await apiRequest(
          `/api/admin/products/${encodeURIComponent(editingProductId)}`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          },
        );
        showToast('Product updated');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product added to menu');
      }
      resetProductForm();
      await loadAdminData();
      await refreshPublicCatalog();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to save product.',
      );
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setProducts((prev) => prev.filter((p) => p.id !== id));
      await refreshPublicCatalog();
      showToast('Product deleted');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to delete product.',
      );
    }
  };

  const handleToggleProductField = async (
    product: Product,
    field: 'available' | 'featured',
  ) => {
    try {
      const nextVal = !product[field];
      await apiRequest(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: nextVal }),
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, [field]: nextVal } : p)),
      );
      await refreshPublicCatalog();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to update product.',
      );
    }
  };

  const handleImportSampleMenu = async () => {
    try {
      await apiRequest('/api/admin/products/import-sample', {
        method: 'POST',
      });
      await loadAdminData();
      await refreshPublicCatalog();
      showToast('Imported 9 editable sample items to Firestore.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to import sample menu.',
      );
    }
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (offerForm.title.trim().length < 2) {
      showToast('Offer title must be at least 2 characters.');
      return;
    }
    try {
      await apiRequest('/api/admin/offers', {
        method: 'POST',
        body: JSON.stringify({
          title: offerForm.title.trim().slice(0, 120),
          category: offerForm.category,
          description: offerForm.description.trim().slice(0, 500),
          price: Math.max(0, Number(offerForm.price) || 0),
          badgeText: offerForm.badgeText.trim().slice(0, 60),
          imageUrl: offerForm.imageUrl.trim().slice(0, 500),
          active: offerForm.active,
        }),
      });
      showToast('Offer published');
      setEditingOfferId(null);
      setOfferForm({
        title: '',
        category: 'Burger Combos',
        price: '',
        badgeText: 'Limited Offer',
        description: '',
        imageUrl: GENERATED_IMAGES.smashBurger,
        active: true,
      });
      await loadAdminData();
      await refreshPublicCatalog();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to save offer.');
    }
  };

  const handleDeleteOffer = async (id: string) => {
    try {
      await apiRequest(`/api/admin/offers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setOffers((prev) => prev.filter((o) => o.id !== id));
      await refreshPublicCatalog();
      showToast('Offer removed');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to delete offer.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      await refreshPublicCatalog();
      showToast('Website settings & policies saved.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to save settings.',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (faqForm.question.trim().length < 3 || faqForm.answer.trim().length < 3) {
      showToast('Please enter both a question and answer.');
      return;
    }
    try {
      await apiRequest('/api/admin/faqs', {
        method: 'POST',
        body: JSON.stringify({
          question: faqForm.question.trim().slice(0, 200),
          answer: faqForm.answer.trim().slice(0, 1500),
          section: faqForm.section,
          sortOrder: faqs.length + 1,
        }),
      });
      setFaqForm({ question: '', answer: '', section: 'Ordering' });
      await loadAdminData();
      await refreshPublicCatalog();
      showToast('FAQ item added');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to add FAQ.');
    }
  };

  const handleDeleteFaq = async (id: string) => {
    try {
      await apiRequest(`/api/admin/faqs/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setFaqs((prev) => prev.filter((f) => f.id !== id));
      await refreshPublicCatalog();
      showToast('FAQ deleted');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to delete FAQ.');
    }
  };

  const handleApproveReview = async (rev: Review, approved: boolean) => {
    try {
      await apiRequest(`/api/admin/reviews/${encodeURIComponent(rev.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ approved }),
      });
      setReviews((prev) =>
        prev.map((r) => (r.id === rev.id ? { ...r, approved } : r)),
      );
      await refreshPublicCatalog();
      showToast(approved ? 'Review published' : 'Review hidden');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to update review.',
      );
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await apiRequest(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setReviews((prev) => prev.filter((r) => r.id !== id));
      await refreshPublicCatalog();
      showToast('Review deleted');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to delete review.',
      );
    }
  };

  const handleToggleCustomerStatus = async (cust: CustomerProfile) => {
    const nextStatus = cust.status === 'active' ? 'suspended' : 'active';
    try {
      await apiRequest(`/api/admin/customers/${encodeURIComponent(cust.id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setCustomers((prev) =>
        prev.map((c) => (c.id === cust.id ? { ...c, status: nextStatus } : c)),
      );
      showToast(`Customer marked ${nextStatus}`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to update customer.',
      );
    }
  };

  const handleInspectCustomerOrders = async (cust: CustomerProfile) => {
    setSelectedCustomer(cust);
    setLoadingCustomerOrders(true);
    try {
      const data = await apiRequest<{ orders: Order[] }>(
        `/api/admin/customers/${encodeURIComponent(cust.uid)}/orders`,
      );
      setCustomerOrders(data.orders || []);
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to load customer order history.',
      );
    } finally {
      setLoadingCustomerOrders(false);
    }
  };

  // Security Gate: Loading
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center px-4">
        <p className="text-sm text-[#FFF0DC]/70">Verifying owner credentials...</p>
      </div>
    );
  }

  // Security Gate: Unauthenticated
  if (!user) {
    return (
      <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center px-4 smoke-atmosphere">
        <div className="max-w-md w-full bg-[#1B1716] rounded-2xl border border-[#393331] p-8 text-center space-y-6 shadow-2xl">
          <div className="flex justify-center">
            <BrandMark logoUrl={siteSettings.logoUrl} />
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#101010] border border-[#393331] text-[#FFB000] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
              BITE LAB Owner Admin
            </h1>
            <p className="text-sm text-[#FFF0DC]/70 mt-2 leading-relaxed">
              This portal is restricted strictly to the authorized restaurant owner. Sign in with your verified Google account to continue.
            </p>
          </div>
          {authError && (
            <div
              role="alert"
              className="rounded-lg bg-[#B51E18]/25 border border-[#B51E18] px-3.5 py-2.5 text-xs text-[#FFF0DC] text-left"
            >
              {authError}
            </div>
          )}
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 px-5 rounded-lg bg-[#FF4B16] text-white text-sm font-bold uppercase tracking-wider hover:bg-[#B51E18] disabled:opacity-60 ember-cta transition-all cursor-pointer touch-manipulation"
          >
            {signingIn ? 'Opening Google Sign-In...' : 'Sign In with Google'}
          </button>
          {authError && (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogleRedirect()}
              className="block w-full text-xs font-semibold text-[#FFB000] hover:underline disabled:opacity-60 cursor-pointer touch-manipulation"
            >
              Popup blocked on mobile? Try Redirect Sign-In
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs font-semibold text-[#FFF0DC]/60 hover:text-[#FFB000] transition-colors cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  // Security Gate: Non-Admin Customer Blocked
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center px-4 smoke-atmosphere">
        <div className="max-w-md w-full bg-[#1B1716] rounded-2xl border border-[#B51E18] p-8 text-center space-y-5 shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-[#B51E18]/20 border border-[#B51E18]/40 text-[#FF4B16] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
              Owner-Only Access Restricted
            </h1>
            <p className="text-sm text-[#FFF0DC]/75 mt-2 leading-relaxed">
              Signed in as <span className="font-semibold text-white">{user.email}</span>. Only the authorized restaurant owner has administrator permissions.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full py-3 px-4 rounded-lg bg-[#FF4B16] text-white text-sm font-bold uppercase tracking-wider hover:bg-[#B51E18] transition-colors cursor-pointer"
            >
              Return to BITE LAB Storefront
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full py-2.5 px-4 rounded-lg border border-[#393331] text-[#FFF0DC]/80 text-sm font-semibold hover:border-[#FF4B16] hover:text-white transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'menu', label: 'Products & Menu', icon: <Package className="w-4 h-4" /> },
    { id: 'website', label: 'Website, Offers & FAQ', icon: <Globe className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#101010] text-white">
      {/* Admin Top Header */}
      <div className="bg-[#101010]/95 backdrop-blur-md text-white border-b border-[#393331] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="group inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4B16] rounded-md"
              aria-label="BITE LAB Storefront"
            >
              <BrandMark logoUrl={settingsForm.logoUrl || siteSettings.logoUrl} size="md" />
            </a>
            <span className="text-[#393331] hidden sm:inline" aria-hidden="true">
              |
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FFB000] hidden sm:inline">
              Owner Portal
            </span>
            <span className="text-xs text-[#FFF0DC]/50 truncate hidden md:inline">
              {user.email}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3.5 py-2 rounded-lg border border-[#393331] text-xs font-semibold text-[#FFF0DC] hover:border-[#FF4B16] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              View Storefront
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B1716] border border-[#393331] text-xs font-semibold text-white hover:border-[#B51E18] hover:bg-[#B51E18]/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-[#1B1716] rounded-xl border border-[#393331] p-2.5 space-y-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF4B16] text-white'
                    : 'text-[#FFF0DC]/80 hover:bg-[#101010] hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          {loadingData && (
            <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-4 text-xs text-[#FFB000]">
              Syncing live BITE LAB records from backend...
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-4">
                  <p className="text-xs uppercase tracking-wider text-[#FFF0DC]/60">Total Orders</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-white mt-1">
                    {metrics.total}
                  </p>
                </div>
                <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-4">
                  <p className="text-xs uppercase tracking-wider text-[#FFF0DC]/60">Pending</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-[#FFB000] mt-1">
                    {metrics.pending}
                  </p>
                </div>
                <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-4">
                  <p className="text-xs uppercase tracking-wider text-[#FFF0DC]/60">Completed</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-emerald-400 mt-1">
                    {metrics.completed}
                  </p>
                </div>
                <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-4">
                  <p className="text-xs uppercase tracking-wider text-[#FFF0DC]/60">Cancelled</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-[#FF4B16] mt-1">
                    {metrics.cancelled}
                  </p>
                </div>
                <div className="bg-[#1B1716] rounded-xl border border-[#FFB000]/40 p-4 col-span-2 sm:col-span-1">
                  <p className="text-xs uppercase tracking-wider text-[#FFB000]">Revenue</p>
                  <p className="font-mono text-lg font-bold tabular-nums text-white mt-1">
                    {formatPKR(metrics.revenue)}
                  </p>
                </div>
              </div>

              <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold uppercase tracking-tight text-white">
                    Recent Orders
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-semibold text-[#FFB000] hover:text-[#FF4B16] transition-colors cursor-pointer"
                  >
                    Manage All Orders →
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="text-sm text-[#FFF0DC]/70">
                    No customer orders placed yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#393331] text-xs text-[#FFF0DC]/60 uppercase">
                        <tr>
                          <th className="py-2.5 pr-4">Order</th>
                          <th className="py-2.5 pr-4">Customer</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#393331]/60">
                        {orders.slice(0, 6).map((ord) => (
                          <tr key={ord.id}>
                            <td className="py-3 pr-4 font-mono font-semibold text-white">
                              {ord.orderNumber}
                            </td>
                            <td className="py-3 pr-4 text-[#FFF0DC]/85">{ord.customerName}</td>
                            <td className="py-3 pr-4 font-medium text-[#FFB000]">{ord.status}</td>
                            <td className="py-3 text-right font-mono tabular-nums text-white">
                              {formatPKR(ord.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white">
                  Order Management ({filteredOrders.length})
                </h2>
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order #, customer, phone..."
                  className="px-3.5 py-2 rounded-lg bg-[#101010] border border-[#393331] text-sm text-white placeholder-[#FFF0DC]/35 focus:outline-none focus:border-[#FF4B16] w-full sm:w-64"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setOrderStatusFilter('All')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    orderStatusFilter === 'All'
                      ? 'bg-[#FF4B16] text-white'
                      : 'bg-[#101010] border border-[#393331] text-[#FFF0DC]/80 hover:border-[#FF4B16]'
                  }`}
                >
                  All
                </button>
                {ORDER_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      orderStatusFilter === st
                        ? 'bg-[#FF4B16] text-white'
                        : 'bg-[#101010] border border-[#393331] text-[#FFF0DC]/80 hover:border-[#FF4B16]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <p className="text-sm text-[#FFF0DC]/70 py-8 text-center">
                  No matching orders found.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="border border-[#393331] bg-[#101010] rounded-xl p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-base text-[#FFB000]">
                            {ord.orderNumber}
                          </span>
                          <span className="text-xs text-[#FFF0DC]/60 ml-3">
                            {ord.paymentMethod}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-[#FFF0DC]/60">Status:</label>
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              void handleOrderStatus(
                                ord.id,
                                e.target.value as OrderStatus,
                              )
                            }
                            className="rounded-lg border border-[#393331] px-2.5 py-1.5 text-xs font-semibold bg-[#1B1716] text-white focus:outline-none focus:border-[#FF4B16]"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#FFF0DC]/80 bg-[#1B1716] border border-[#393331]/70 p-3.5 rounded-lg">
                        <div>
                          <p>
                            <span className="font-semibold text-white">Customer:</span>{' '}
                            {ord.customerName} ({ord.phone})
                          </p>
                          <p className="mt-1">
                            <span className="font-semibold text-white">Address:</span>{' '}
                            {ord.deliveryAddress}
                          </p>
                          {ord.instructions && (
                            <p className="mt-1">
                              <span className="font-semibold text-white">Note:</span>{' '}
                              {ord.instructions}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-white mb-1">Items:</p>
                          {ord.items.map((it) => (
                            <p key={it.productId} className="font-mono">
                              {it.quantity}x {it.name} — {formatPKR(it.price * it.quantity)}
                            </p>
                          ))}
                          <p className="font-mono font-bold text-[#FFB000] mt-1.5">
                            Total: {formatPKR(ord.total)} (incl. {formatPKR(ord.deliveryCharge)} delivery)
                          </p>
                        </div>
                      </div>

                      {ord.status === 'Pending' && (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => void handleOrderStatus(ord.id, 'Confirmed')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept Order</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleOrderStatus(ord.id, 'Cancelled')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#B51E18] text-white text-xs font-semibold hover:bg-[#FF4B16] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject Order</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MENU & PRODUCT MANAGEMENT TAB */}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              {/* Categories Management */}
              <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold uppercase tracking-tight text-white">
                    Menu Categories ({categories.length})
                  </h2>
                  {categories.length === 0 && (
                    <button
                      type="button"
                      onClick={() => void handleSeedCategories()}
                      className="px-4 py-2 rounded-lg border border-[#393331] text-xs font-semibold text-[#FFB000] hover:border-[#FF4B16] hover:bg-[#101010] transition-colors cursor-pointer"
                    >
                      Save 9 Default Categories
                    </button>
                  )}
                </div>

                <form
                  onSubmit={handleAddCategory}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-4">
                    <label className={LABEL_CLS}>New Category Name</label>
                    <input
                      type="text"
                      maxLength={60}
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="e.g. Loaded Fries"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className={LABEL_CLS}>Short Description</label>
                    <input
                      type="text"
                      maxLength={300}
                      value={categoryDescription}
                      onChange={(e) => setCategoryDescription(e.target.value)}
                      placeholder="Optional description"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 rounded-lg bg-[#FF4B16] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#B51E18] transition-colors cursor-pointer"
                    >
                      Add Category
                    </button>
                  </div>
                </form>

                {categories.length > 0 && (
                  <div className="divide-y divide-[#393331]/60 pt-2">
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-white">{cat.name}</span>
                          <span className="text-xs text-[#FFF0DC]/55 ml-2 font-mono">
                            /{cat.slug}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(cat.id)}
                          className="text-xs font-semibold text-[#FF4B16] hover:underline cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Editor */}
              <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white">
                    {editingProductId ? 'Edit Menu Product' : 'Add Menu Product'}
                  </h2>
                  {products.length === 0 && (
                    <button
                      type="button"
                      onClick={() => void handleImportSampleMenu()}
                      className="px-4 py-2 rounded-lg border border-[#393331] text-xs font-semibold text-[#FFB000] hover:border-[#FF4B16] hover:bg-[#101010] transition-colors cursor-pointer"
                    >
                      Import 9 Editable Sample Items
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveProduct} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={LABEL_CLS}>
                        Exact Product Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={productForm.name}
                        onChange={(e) =>
                          setProductForm({ ...productForm, name: e.target.value })
                        }
                        placeholder="e.g. Classic Zinger Burger"
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLS}>
                        Category *
                      </label>
                      <select
                        value={productForm.category}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            category: e.target.value as MenuCategory,
                          })
                        }
                        className={INPUT_CLS}
                      >
                        {availableCategoryNames.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={LABEL_CLS}>
                        Price (PKR) *
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        max={500000}
                        value={productForm.price}
                        onChange={(e) =>
                          setProductForm({ ...productForm, price: e.target.value })
                        }
                        placeholder="e.g. 750"
                        className={`${INPUT_CLS} font-mono`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={LABEL_CLS}>
                      Description
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Ingredients, portion size, or spice profile"
                      className={INPUT_CLS}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={LABEL_CLS}>
                        Product Image URL or Upload
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={500}
                          value={productForm.imageUrl}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              imageUrl: e.target.value,
                            })
                          }
                          placeholder="https://... or upload an image file"
                          className={INPUT_CLS}
                        />
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#101010] border border-[#393331] text-xs font-semibold text-[#FFB000] hover:border-[#FF4B16] cursor-pointer whitespace-nowrap shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingProductImg ? 'Uploading...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            disabled={uploadingProductImg}
                            onChange={(e) => void handleProductImageUpload(e)}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {(
                          [
                            ['Burger', GENERATED_IMAGES.smashBurger],
                            ['Zinger', GENERATED_IMAGES.zingerChicken],
                            ['Pizza', GENERATED_IMAGES.artisanPizza],
                            ['Fries/Wrap', GENERATED_IMAGES.friesWraps],
                            ['Combo', GENERATED_IMAGES.heroFeast],
                            ['None', ''],
                          ] as const
                        ).map(([label, path]) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() =>
                              setProductForm({ ...productForm, imageUrl: path })
                            }
                            className="px-2.5 py-1 rounded border border-[#393331] bg-[#101010] text-xs text-[#FFF0DC]/80 hover:border-[#FF4B16] hover:text-white cursor-pointer"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 pt-1 text-[#FFF0DC]/85">
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={productForm.available}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              available: e.target.checked,
                            })
                          }
                          className="accent-[#FF4B16]"
                        />
                        <span>Available for online ordering</span>
                      </label>
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={productForm.featured}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              featured: e.target.checked,
                            })
                          }
                          className="accent-[#FF4B16]"
                        />
                        <span>Feature on Homepage</span>
                      </label>
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={productForm.isPlaceholder}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              isPlaceholder: e.target.checked,
                            })
                          }
                          className="accent-[#FF4B16]"
                        />
                        <span>Mark as sample placeholder</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-bold uppercase tracking-wider hover:bg-[#B51E18] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {editingProductId ? 'Update Product' : 'Add Product'}
                      </span>
                    </button>
                    {editingProductId && (
                      <button
                        type="button"
                        onClick={resetProductForm}
                        className="px-4 py-2.5 rounded-lg border border-[#393331] text-sm font-semibold text-[#FFF0DC]/80 hover:border-[#FF4B16] hover:text-white cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-white">
                    Published Menu ({filteredProducts.length})
                  </h3>
                  <select
                    value={menuCategoryFilter}
                    onChange={(e) =>
                      setMenuCategoryFilter(e.target.value as MenuCategory | 'All')
                    }
                    className="rounded-lg border border-[#393331] px-3 py-2 text-xs font-semibold bg-[#101010] text-white focus:outline-none focus:border-[#FF4B16]"
                  >
                    <option value="All">All Categories</option>
                    {availableCategoryNames.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredProducts.length === 0 ? (
                  <p className="text-sm text-[#FFF0DC]/70 py-4">
                    No saved products in Firestore yet. Add your first item above or import the editable sample menu to customize.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#393331] text-xs uppercase text-[#FFF0DC]/60">
                        <tr>
                          <th className="py-2.5 pr-4">Item</th>
                          <th className="py-2.5 pr-4">Category</th>
                          <th className="py-2.5 pr-4 text-right">Price</th>
                          <th className="py-2.5 pr-4">Availability</th>
                          <th className="py-2.5 pr-4">Featured</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#393331]/60">
                        {filteredProducts.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3 pr-4 font-semibold text-white">{p.name}</td>
                            <td className="py-3 pr-4 text-[#FFF0DC]/75">
                              {p.category}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#FFB000]">
                              {formatPKR(p.price)}
                            </td>
                            <td className="py-3 pr-4">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleToggleProductField(p, 'available')
                                }
                                className={`text-xs font-semibold cursor-pointer ${
                                  p.available ? 'text-emerald-400' : 'text-[#FF4B16]'
                                }`}
                              >
                                {p.available ? 'Available' : 'Disabled'}
                              </button>
                            </td>
                            <td className="py-3 pr-4">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleToggleProductField(p, 'featured')
                                }
                                className="text-xs font-semibold text-[#FFF0DC]/80 hover:text-[#FFB000] cursor-pointer"
                              >
                                {p.featured ? 'Featured' : 'Standard'}
                              </button>
                            </td>
                            <td className="py-3 text-right space-x-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProductId(p.id);
                                  setProductForm({
                                    name: p.name,
                                    category: p.category,
                                    price: String(p.price),
                                    description: p.description,
                                    imageUrl: p.imageUrl,
                                    available: p.available,
                                    featured: p.featured,
                                    isPlaceholder: p.isPlaceholder,
                                    sortOrder: String(p.sortOrder),
                                  });
                                }}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFF0DC]/80 hover:text-[#FFB000] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(p.id)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF4B16] hover:text-[#B51E18] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* WEBSITE, OFFERS, FAQS & REVIEWS TAB */}
          {activeTab === 'website' && (
            <div className="space-y-6">
              {/* Site Settings & Policies */}
              <form
                onSubmit={handleSaveSettings}
                className="bg-[#1B1716] rounded-xl border border-[#393331] p-6 space-y-5"
              >
                <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white">
                  Brand Identity, Content, Contact, Hours &amp; Policies
                </h2>

                <div>
                  <label className={LABEL_CLS}>
                    Official BITE LAB Logo (URL or Direct File Upload)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={500}
                      value={settingsForm.logoUrl || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          logoUrl: e.target.value,
                        })
                      }
                      placeholder="https://... or /uploads/..."
                      className={INPUT_CLS}
                    />
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#101010] border border-[#393331] text-xs font-semibold text-[#FFB000] hover:border-[#FF4B16] cursor-pointer whitespace-nowrap shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingLogoImg ? 'Uploading...' : 'Upload Logo'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={uploadingLogoImg}
                        onChange={(e) => void handleLogoImageUpload(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>
                      Hero Headline
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={settingsForm.heroHeadline}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          heroHeadline: e.target.value,
                        })
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>
                      City / Market
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={settingsForm.city}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, city: e.target.value })
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLS}>
                    Hero Tagline
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={settingsForm.heroTagline}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        heroTagline: e.target.value,
                      })
                    }
                    className={INPUT_CLS}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={LABEL_CLS}>
                      Phone Number
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={settingsForm.phone}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, phone: e.target.value })
                      }
                      placeholder="e.g. +92 300 0000000"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>
                      WhatsApp Ordering Number
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={settingsForm.whatsapp}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, whatsapp: e.target.value })
                      }
                      placeholder="92300XXXXXXX"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>
                      Opening Hours
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={settingsForm.openingHours}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          openingHours: e.target.value,
                        })
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>
                      Branch Address
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={settingsForm.address}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, address: e.target.value })
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>
                      Google Maps Search Query
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={settingsForm.mapsQuery}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          mapsQuery: e.target.value,
                        })
                      }
                      placeholder="e.g. BITE LAB Gulberg Lahore"
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={LABEL_CLS}>
                      Delivery Charge (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={settingsForm.deliveryCharge}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          deliveryCharge: Number(e.target.value) || 0,
                        })
                      }
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>
                      Free Delivery Over (PKR, 0 = off)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={settingsForm.freeDeliveryThreshold}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          freeDeliveryThreshold: Number(e.target.value) || 0,
                        })
                      }
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>
                      Instagram URL
                    </label>
                    <input
                      type="url"
                      maxLength={200}
                      value={settingsForm.instagramUrl}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          instagramUrl: e.target.value,
                        })
                      }
                      placeholder="https://instagram.com/..."
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div className="space-y-3 border-t border-[#393331] pt-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-[#FFF0DC] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsForm.bankTransferEnabled}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          bankTransferEnabled: e.target.checked,
                        })
                      }
                      className="accent-[#FF4B16]"
                    />
                    <span>Enable Bank / Digital Transfer Option at Checkout</span>
                  </label>
                  {settingsForm.bankTransferEnabled && (
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={settingsForm.bankTransferInstructions}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          bankTransferInstructions: e.target.value,
                        })
                      }
                      placeholder="Enter IBAN, Raast ID, or JazzCash/EasyPaisa instructions"
                      className={INPUT_CLS}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>
                      About Us Story
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1500}
                      value={settingsForm.aboutStory}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          aboutStory: e.target.value,
                        })
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>
                      Cancellation Policy
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1200}
                      value={settingsForm.cancellationPolicy}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          cancellationPolicy: e.target.value,
                        })
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-bold uppercase tracking-wider hover:bg-[#B51E18] transition-colors cursor-pointer"
                >
                  {savingSettings ? 'Saving...' : 'Save Website Settings'}
                </button>
              </form>

              {/* Offers Manager */}
              <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6 space-y-4">
                <h3 className="font-display text-lg font-bold uppercase tracking-tight text-white">
                  Special Offers &amp; Deals Manager
                </h3>
                <form onSubmit={handleSaveOffer} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={offerForm.title}
                    onChange={(e) =>
                      setOfferForm({ ...offerForm, title: e.target.value })
                    }
                    placeholder="Deal title"
                    className={INPUT_CLS}
                  />
                  <select
                    value={offerForm.category}
                    onChange={(e) =>
                      setOfferForm({
                        ...offerForm,
                        category: e.target.value as OfferCategory,
                      })
                    }
                    className={INPUT_CLS}
                  >
                    {OFFER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    required
                    min={0}
                    value={offerForm.price}
                    onChange={(e) =>
                      setOfferForm({ ...offerForm, price: e.target.value })
                    }
                    placeholder="Price (PKR)"
                    className={`${INPUT_CLS} font-mono`}
                  />
                  <input
                    type="text"
                    maxLength={60}
                    value={offerForm.badgeText}
                    onChange={(e) =>
                      setOfferForm({ ...offerForm, badgeText: e.target.value })
                    }
                    placeholder="Tag (e.g. Student Deal)"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    maxLength={500}
                    value={offerForm.description}
                    onChange={(e) =>
                      setOfferForm({ ...offerForm, description: e.target.value })
                    }
                    placeholder="Included items & validity details"
                    className={`sm:col-span-2 ${INPUT_CLS}`}
                  />
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#FF4B16] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#B51E18] transition-colors cursor-pointer"
                    >
                      {editingOfferId ? 'Update Offer' : 'Publish Offer'}
                    </button>
                  </div>
                </form>

                {offers.length > 0 && (
                  <div className="divide-y divide-[#393331]/60 pt-2">
                    {offers.map((off) => (
                      <div
                        key={off.id}
                        className="py-3 flex items-center justify-between gap-4 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-white">{off.title}</p>
                          <p className="text-xs text-[#FFF0DC]/65">
                            {off.category} · {formatPKR(off.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteOffer(off.id)}
                          className="text-xs font-semibold text-[#FF4B16] hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* FAQs & Reviews Moderation */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6 space-y-4">
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-white">
                    FAQ Manager
                  </h3>
                  <form onSubmit={handleAddFaq} className="space-y-3">
                    <select
                      value={faqForm.section}
                      onChange={(e) =>
                        setFaqForm({
                          ...faqForm,
                          section: e.target.value as FaqSection,
                        })
                      }
                      className={INPUT_CLS}
                    >
                      {FAQ_SECTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={faqForm.question}
                      onChange={(e) =>
                        setFaqForm({ ...faqForm, question: e.target.value })
                      }
                      placeholder="FAQ Question"
                      className={INPUT_CLS}
                    />
                    <textarea
                      rows={2}
                      required
                      maxLength={1500}
                      value={faqForm.answer}
                      onChange={(e) =>
                        setFaqForm({ ...faqForm, answer: e.target.value })
                      }
                      placeholder="FAQ Answer"
                      className={INPUT_CLS}
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#FF4B16] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#B51E18] transition-colors cursor-pointer"
                    >
                      Add FAQ
                    </button>
                  </form>
                  <div className="divide-y divide-[#393331]/60">
                    {faqs.map((f) => (
                      <div
                        key={f.id}
                        className="py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-medium text-[#FFF0DC]/85 truncate">{f.question}</span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteFaq(f.id)}
                          className="text-[#FF4B16] font-semibold shrink-0 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6 space-y-4">
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-white">
                    Customer Reviews Moderation
                  </h3>
                  {reviews.length === 0 ? (
                    <p className="text-xs text-[#FFF0DC]/65">
                      No submitted customer reviews yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#393331]/60">
                      {reviews.map((r) => (
                        <div key={r.id} className="py-3 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-white">
                              {r.authorName} ({r.rating}/5)
                            </span>
                            <span
                              className={
                                r.approved ? 'text-emerald-400' : 'text-[#FFB000]'
                              }
                            >
                              {r.approved ? 'Published' : 'Pending Approval'}
                            </span>
                          </div>
                          <p className="text-[#FFF0DC]/75">{r.comment}</p>
                          <div className="flex items-center gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                void handleApproveReview(r, !r.approved)
                              }
                              className="font-semibold text-[#FFB000] hover:underline cursor-pointer"
                            >
                              {r.approved ? 'Unpublish' : 'Approve & Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteReview(r.id)}
                              className="font-semibold text-[#FF4B16] hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CUSTOMERS TAB */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="bg-[#1B1716] rounded-xl border border-[#393331] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white">
                  Registered Customers ({customers.length})
                </h2>
                {customers.length === 0 ? (
                  <p className="text-sm text-[#FFF0DC]/70">
                    No registered customer accounts yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#393331] text-xs uppercase text-[#FFF0DC]/60">
                        <tr>
                          <th className="py-2.5 pr-4">Name</th>
                          <th className="py-2.5 pr-4">Email</th>
                          <th className="py-2.5 pr-4">Phone</th>
                          <th className="py-2.5 pr-4 text-right">Orders</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#393331]/60">
                        {customers.map((c) => {
                          const custOrderCount = orders.filter(
                            (o) => o.customerId === c.uid,
                          ).length;
                          return (
                            <tr key={c.id}>
                              <td className="py-3 pr-4 font-semibold text-white">
                                {c.displayName}
                              </td>
                              <td className="py-3 pr-4 text-[#FFF0DC]/75">
                                {c.email}
                              </td>
                              <td className="py-3 pr-4 font-mono text-xs text-[#FFF0DC]/80">
                                {c.phone || '—'}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#FFB000]">
                                {custOrderCount}
                              </td>
                              <td className="py-3 pr-4">
                                <span
                                  className={
                                    c.status === 'active'
                                      ? 'text-emerald-400 font-semibold text-xs'
                                      : 'text-[#FF4B16] font-semibold text-xs'
                                  }
                                >
                                  {c.status}
                                </span>
                              </td>
                              <td className="py-3 text-right space-x-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => void handleInspectCustomerOrders(c)}
                                  className="text-xs font-semibold text-[#FFB000] hover:underline cursor-pointer"
                                >
                                  Order History
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleCustomerStatus(c)}
                                  className="text-xs font-semibold text-[#FFF0DC]/80 hover:text-[#FF4B16] cursor-pointer"
                                >
                                  {c.status === 'active' ? 'Suspend' : 'Activate'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {selectedCustomer && (
                <div className="bg-[#1B1716] rounded-xl border border-[#FFB000]/40 p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        Order History — {selectedCustomer.displayName}
                      </h3>
                      <p className="text-xs text-[#FFF0DC]/65">
                        {selectedCustomer.email} · {selectedCustomer.phone || 'No phone saved'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(null)}
                      className="text-xs font-semibold text-[#FFF0DC]/70 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {loadingCustomerOrders ? (
                    <p className="text-xs text-[#FFB000]">Loading customer orders...</p>
                  ) : customerOrders.length === 0 ? (
                    <p className="text-sm text-[#FFF0DC]/70">
                      This customer has not placed any orders yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {customerOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="border border-[#393331] bg-[#101010] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-[#FFB000]">
                              {ord.orderNumber}
                            </span>
                            <span className="ml-2 text-white font-semibold">
                              {ord.status}
                            </span>
                            <p className="text-[#FFF0DC]/75 mt-1">
                              {ord.items
                                .map((it) => `${it.quantity}x ${it.name}`)
                                .join(', ')}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-white text-sm">
                            {formatPKR(ord.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
