import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Flame, ShieldCheck, Star, Truck } from 'lucide-react';
import { useApp, submitCustomerReview } from '../context/AppContext';
import { GENERATED_IMAGES, formatPKR } from '../data/defaults';
import { MenuCategory, Product } from '../types';
import { ProductMedia } from '../components/CategoryArt';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { WhatsAppIcon } from '../components/WhatsAppFloatingButton';
import { buildWhatsAppChatUrl, buildWhatsAppOrderUrl } from '../lib/whatsapp';

interface HomePageProps {
  onSelectCategory: (cat: MenuCategory) => void;
}

export function HomePage({ onSelectCategory }: HomePageProps) {
  const {
    navigate,
    products,
    categories,
    usingPlaceholderProducts,
    offers,
    reviews,
    siteSettings,
    cart,
    addToCart,
    orderNow,
    user,
    showToast,
  } = useApp();

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const lastAddTsRef = useRef<Record<string, number>>({});

  const featuredProducts = products
    .filter((p) => p.featured && p.available)
    .slice(0, 3);
  const displayFeatured =
    featuredProducts.length > 0 ? featuredProducts : products.slice(0, 3);

  const activeOffer = offers.find((o) => o.active) || offers[0];

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast('Please write at least 5 characters for your review.');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitCustomerReview({
        userId: user.uid,
        authorName: user.displayName || 'BITE LAB Admin',
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewComment('');
      showToast('Thank you! Your review was submitted for approval.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const reviewWhatsAppHref = buildWhatsAppChatUrl(
    siteSettings.whatsapp,
    `Hello BITE LAB! Here is my ${reviewRating}/5 star review:\n${reviewComment.trim() || 'Great food and service!'}`,
  );

  return (
    <div className="bg-[#101010] text-white">
      {/* 1. Hero Section — Hot Smoke & Spice */}
      <section className="smoke-atmosphere border-b border-[#393331]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#FFB000]">
                BITE LAB – Taste the Happiness
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.06] text-balance text-white">
                {siteSettings.heroHeadline || 'CRAVING SOMETHING HOT?'}
              </h1>
              <p className="text-base sm:text-lg text-[#FFF0DC]/90 leading-relaxed max-w-xl">
                {siteSettings.heroTagline || 'Fresh Bites. Bold Flavours. Pure Happiness.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="ember-cta inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#FF4B16] text-white text-sm font-bold tracking-wide hover:bg-[#B51E18] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>ORDER NOW</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href={buildWhatsAppChatUrl(
                    siteSettings.whatsapp,
                    'Hello BITE LAB! I would like to place an order from your menu.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg bg-[#25D366] text-white text-sm font-bold tracking-wide hover:bg-[#1EBE5D] transition-colors whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>ORDER ON WHATSAPP</span>
                </a>
                <button
                  type="button"
                  onClick={() => navigate('/menu')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-[#393331] bg-[#1B1716]/80 text-[#FFF0DC] text-sm font-bold tracking-wide hover:border-[#FFB000] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>EXPLORE MENU</span>
                </button>
              </div>
              <p className="text-xs text-[#FFF0DC]/65">
                Cash on Delivery in PKR · WhatsApp Orders: 0329-6777878 · {siteSettings.city || 'Pakistan'}
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="relative aspect-[16/9] lg:h-full lg:min-h-[400px] rounded-2xl overflow-hidden border border-[#393331] bg-[#1B1716] shadow-2xl">
                <img
                  src={GENERATED_IMAGES.heroFeast}
                  alt="BITE LAB juicy burger, crispy fries, and spicy chicken on a dark smoky background"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#101010]/85 via-black/20 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                  <p className="text-sm font-medium text-[#FFF0DC]">
                    Juicy smashed patties, crispy spicy chicken &amp; golden fries.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/menu')}
                    className="text-xs font-semibold text-[#FFB000] hover:text-[#FF4B16] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Browse 9 Menu Categories →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Popular Food Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#393331]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
              Browse by Category
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Crafted Across Nine Kitchen Stations
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="text-sm font-semibold text-[#FF4B16] hover:text-[#FFB000] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            View Full Menu →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {categories
            .filter((c) => c.active !== false)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onSelectCategory(cat.name);
                  navigate('/menu');
                }}
                className="text-left px-4 py-4 rounded-xl bg-[#1B1716] border border-[#393331] hover:border-[#FF4B16] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer group"
              >
                <span className="block font-display text-sm font-semibold text-white group-hover:text-[#FFB000] transition-colors truncate">
                  {cat.name}
                </span>
                <span className="block text-xs text-[#FFF0DC]/60 mt-1">
                  Explore items
                </span>
              </button>
            ))}
        </div>
      </section>

      {/* 3. Best-Selling / Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-b border-[#393331]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
              Featured Selection
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Kitchen Favourites
            </h2>
            {usingPlaceholderProducts && (
              <p className="text-xs text-[#FFF0DC]/70 mt-2">
                Previewing editable sample menu items — owner can manage all dishes and PKR prices in Admin.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="text-sm font-semibold text-[#FF4B16] hover:text-[#FFB000] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            See All Dishes →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayFeatured.map((product) => {
            const inCartItem = cart.find((c) => c.productId === product.id);
            const handleSafeAdd = () => {
              const now = Date.now();
              if (now - (lastAddTsRef.current[product.id] ?? 0) < 350) {
                return;
              }
              lastAddTsRef.current[product.id] = now;
              addToCart({
                productId: product.id,
                name: product.name,
                price: product.price,
                imageUrl: product.imageUrl,
                category: product.category,
              });
            };
            return (
              <article
                key={product.id}
                className="bg-[#1B1716] rounded-2xl border border-[#393331] overflow-hidden flex flex-col hover:-translate-y-1 hover:border-[#FF4B16]/70 transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className="aspect-[4/3] w-full bg-[#101010] overflow-hidden block cursor-pointer text-left"
                >
                  <ProductMedia
                    src={product.imageUrl}
                    alt={product.name}
                    category={product.category}
                    className="hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#FFF0DC]/65">
                      <div className="flex items-center gap-2">
                        <span className="uppercase tracking-wide font-medium">
                          {product.category}
                        </span>
                        {product.isPlaceholder && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#FFB000] font-medium">
                              Editable Sample
                            </span>
                          </>
                        )}
                      </div>
                      {inCartItem && (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>In Bag ({inCartItem.quantity})</span>
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-1">
                      {product.name}
                    </h3>
                    <p className="text-sm text-[#FFF0DC]/75 mt-1.5 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-[#393331]">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-base font-bold text-[#FFB000] tabular-nums">
                        {formatPKR(product.price)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="px-3 py-2 rounded-lg text-xs font-semibold text-[#FFF0DC]/80 hover:bg-[#393331]/40 transition-colors cursor-pointer"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={!product.available}
                          onClick={handleSafeAdd}
                          className="px-4 py-2 rounded-lg bg-[#FF4B16] text-white text-xs font-semibold hover:bg-[#B51E18] disabled:bg-[#393331] transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                        >
                          {inCartItem ? 'Add More' : 'Add to Bag'}
                        </button>
                      </div>
                    </div>
                    {product.available && inCartItem && (
                      <button
                        type="button"
                        onClick={() =>
                          orderNow({
                            productId: product.id,
                            name: product.name,
                            price: product.price,
                            imageUrl: product.imageUrl,
                            category: product.category,
                          })
                        }
                        className="ember-cta w-full py-2.5 px-3 rounded-lg bg-[#FFB000] text-[#101010] hover:bg-[#FFC433] text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                      >
                        <span>Order Now</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>
                    )}
                    {product.available && (
                      <a
                        href={buildWhatsAppOrderUrl(
                          {
                            items: [
                              {
                                name: product.name,
                                quantity: 1,
                                price: product.price,
                              },
                            ],
                            subtotal: product.price,
                            total: product.price,
                          },
                          siteSettings.whatsapp,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          showToast(
                            'WhatsApp opened — review and send your message to confirm with BITE LAB.',
                          )
                        }
                        className="w-full py-2 px-3 rounded-lg border border-[#25D366]/60 bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap touch-manipulation"
                      >
                        <WhatsAppIcon className="w-4 h-4 shrink-0" />
                        <span>Order on WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. Special Offers Highlight + Why Choose BITE LAB */}
      <section className="py-16 border-b border-[#393331]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {activeOffer && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-[#393331] rounded-2xl p-6 sm:p-10 bg-[#1B1716]">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
                  {activeOffer.category} · {activeOffer.badgeText}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance text-white">
                  {activeOffer.title}
                </h2>
                <p className="text-sm sm:text-base text-[#FFF0DC]/85 leading-relaxed max-w-xl">
                  {activeOffer.description}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <span className="font-mono text-2xl font-bold text-[#FFB000] tabular-nums">
                    {formatPKR(activeOffer.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/offers')}
                    className="ember-cta px-5 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors cursor-pointer"
                  >
                    View All Deals
                  </button>
                </div>
              </div>
              <div className="lg:col-span-5">
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#101010] border border-[#393331]">
                  <ProductMedia
                    src={activeOffer.imageUrl}
                    alt={activeOffer.title}
                    category={activeOffer.category}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6">
              <div className="aspect-[16/9] lg:h-full rounded-2xl overflow-hidden border border-[#393331]">
                <img
                  src={GENERATED_IMAGES.kitchenCraft}
                  alt="BITE LAB open kitchen chefs grilling fresh burger patties"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
                  Why Choose BITE LAB
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-white">
                  Built Around Fresh Prep &amp; Bold Spice
                </h2>
              </div>
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <Flame className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Cooked Fresh to Order
                    </h3>
                    <p className="text-sm text-[#FFF0DC]/75 mt-1">
                      Every burger patty, crispy zinger fillet, and stone-baked pizza is prepared upon order confirmation.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <ShieldCheck className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Transparent PKR Pricing
                    </h3>
                    <p className="text-sm text-[#FFF0DC]/75 mt-1">
                      Clear item pricing, exact delivery charges shown upfront, and Cash on Delivery across supported areas.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Truck className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Live Order Status Tracking
                    </h3>
                    <p className="text-sm text-[#FFF0DC]/75 mt-1">
                      Follow your order from Pending to Preparing, Out for Delivery, and Completed directly in your account.
                    </p>
                  </div>
                </div>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="text-sm font-semibold text-[#FFB000] hover:text-[#FF4B16] transition-colors cursor-pointer"
                >
                  Read Our Kitchen Story →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Customer Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
                Customer Reviews
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Verified Guest Feedback
              </h2>
            </div>

            {reviews.length === 0 ? (
              <div className="bg-[#1B1716] rounded-2xl border border-[#393331] p-8">
                <p className="font-display text-base font-semibold text-white">
                  No approved customer reviews published yet
                </p>
                <p className="text-sm text-[#FFF0DC]/75 mt-2 leading-relaxed">
                  BITE LAB only displays real reviews approved by the restaurant owner. Share your experience with our team anytime via WhatsApp.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="bg-[#1B1716] rounded-2xl border border-[#393331] p-6 space-y-3"
                  >
                    <div className="flex items-center gap-1 text-[#FFB000]" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-[#FFF0DC]/85 leading-relaxed">
                      “{rev.comment}”
                    </p>
                    <p className="text-xs font-semibold text-white">
                      {rev.authorName}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleReviewSubmit}
              className="bg-[#1B1716] rounded-2xl border border-[#393331] p-6 sm:p-8 space-y-4"
            >
              <h3 className="font-display text-lg font-bold text-white">
                Leave a Review
              </h3>
              <p className="text-xs text-[#FFF0DC]/70">
                Submitted reviews appear publicly once verified by the BITE LAB owner.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#FFF0DC]/85 mb-1.5">
                  Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setReviewRating(num)}
                      className={`w-10 h-10 rounded-lg border text-sm font-mono font-semibold cursor-pointer transition-colors ${
                        reviewRating >= num
                          ? 'bg-[#FFB000] border-[#FFB000] text-[#101010]'
                          : 'bg-[#101010] border-[#393331] text-neutral-400'
                      }`}
                      aria-label={`Rate ${num} stars`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-semibold text-[#FFF0DC]/85 mb-1.5"
                >
                  Your Feedback
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  maxLength={500}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share what you ordered and how it tasted..."
                  className="w-full rounded-lg border border-[#393331] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FF4B16]"
                />
              </div>
              {user ? (
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="ember-cta w-full py-3 px-4 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] disabled:opacity-60 transition-colors cursor-pointer touch-manipulation"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              ) : (
                <a
                  href={reviewWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    showToast(
                      'WhatsApp opened — send your feedback message manually to share it with BITE LAB.',
                    )
                  }
                  className="w-full py-3 px-4 rounded-lg bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1EBE5D] transition-colors inline-flex items-center justify-center gap-2 touch-manipulation"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>Send Feedback on WhatsApp</span>
                </a>
              )}
            </form>
          </div>
        </div>
      </section>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
