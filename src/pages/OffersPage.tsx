import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPKR } from '../data/defaults';
import { OFFER_CATEGORIES, OfferCategory } from '../types';
import { ProductMedia } from '../components/CategoryArt';
import { WhatsAppIcon } from '../components/WhatsAppFloatingButton';
import { buildWhatsAppOrderUrl } from '../lib/whatsapp';

export function OffersPage() {
  const { offers, usingPlaceholderOffers, cart, addToCart, orderNow, navigate, siteSettings, showToast } = useApp();
  const [selectedCat, setSelectedCat] = useState<OfferCategory | 'All'>('All');
  const lastAddTsRef = useRef<Record<string, number>>({});

  const visibleOffers = useMemo(() => {
    return offers.filter((offer) => {
      if (!offer.active) return false;
      if (selectedCat !== 'All' && offer.category !== selectedCat) return false;
      return true;
    });
  }, [offers, selectedCat]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 text-white">
      <section className="smoke-atmosphere bg-[#1B1716] text-white rounded-2xl border border-[#393331] p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
            Special Offers &amp; Deals
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            Combos, Family Boxes &amp; Student Deals
          </h1>
          <p className="text-sm sm:text-base text-[#FFF0DC]/80 leading-relaxed">
            Every deal displayed here is published and verified directly by the BITE LAB restaurant owner in Pakistani Rupees (PKR).
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="ember-cta px-6 py-3 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors whitespace-nowrap self-start lg:self-auto cursor-pointer"
        >
          Browse Full Menu
        </button>
      </section>

      {usingPlaceholderOffers && (
        <div className="rounded-xl bg-[#1B1716] border border-[#B51E18]/60 px-4 py-3 text-xs sm:text-sm text-[#FFF0DC]">
          Notice: Owner-verified deals have not been published yet. The editable templates below demonstrate Burger Combos, Student Deals, and Family Deals and can be replaced or removed in Admin.
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSelectedCat('All')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCat === 'All'
              ? 'bg-[#FFB000] text-[#101010]'
              : 'bg-[#1B1716] border border-[#393331] text-[#FFF0DC]/80 hover:border-[#FF4B16]/70'
          }`}
        >
          All Offers
        </button>
        {OFFER_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCat(cat)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCat === cat
                ? 'bg-[#FF4B16] text-white'
                : 'bg-[#1B1716] border border-[#393331] text-[#FFF0DC]/80 hover:border-[#FF4B16]/70'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {visibleOffers.length === 0 ? (
        <div className="bg-[#1B1716] rounded-2xl border border-[#393331] p-12 text-center">
          <Tag className="w-7 h-7 text-[#FF4B16] mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-white">
            No active offers in this category right now
          </h2>
          <p className="text-sm text-[#FFF0DC]/70 mt-1">
            Check back soon or explore our regular menu items.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleOffers.map((offer) => {
            const dealId = `offer-${offer.id}`;
            const inCartItem = cart.find((c) => c.productId === dealId);
            const handleSafeAdd = () => {
              const now = Date.now();
              if (now - (lastAddTsRef.current[dealId] ?? 0) < 350) {
                return;
              }
              lastAddTsRef.current[dealId] = now;
              addToCart({
                productId: dealId,
                name: offer.title,
                price: offer.price,
                imageUrl: offer.imageUrl,
                category: offer.category,
              });
            };
            return (
              <article
                key={offer.id}
                className="bg-[#1B1716] rounded-2xl border border-[#393331] overflow-hidden flex flex-col hover:-translate-y-1 hover:border-[#FF4B16]/70 transition-all duration-200"
              >
                <div className="aspect-[4/3] bg-[#101010]">
                  <ProductMedia
                    src={offer.imageUrl}
                    alt={offer.title}
                    category={offer.category}
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#FFF0DC]/65">
                      <div className="flex items-center gap-2">
                        <span className="font-medium uppercase tracking-wide">
                          {offer.category}
                        </span>
                        {offer.badgeText && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#FFB000] font-semibold">
                              {offer.badgeText}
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
                    <h2 className="font-display text-xl font-bold text-white mt-1.5">
                      {offer.title}
                    </h2>
                    <p className="text-sm text-[#FFF0DC]/75 mt-2 leading-relaxed">
                      {offer.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#393331] space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-lg font-bold text-[#FFB000] tabular-nums">
                        {formatPKR(offer.price)}
                      </span>
                      <button
                        type="button"
                        onClick={handleSafeAdd}
                        className="px-4 py-2.5 rounded-lg bg-[#FF4B16] text-white text-xs font-semibold hover:bg-[#B51E18] transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                      >
                        {inCartItem ? 'Add More' : 'Add Deal to Bag'}
                      </button>
                    </div>
                    {inCartItem && (
                      <button
                        type="button"
                        onClick={() =>
                          orderNow({
                            productId: dealId,
                            name: offer.title,
                            price: offer.price,
                            imageUrl: offer.imageUrl,
                            category: offer.category,
                          })
                        }
                        className="ember-cta w-full py-2.5 px-3 rounded-lg bg-[#FFB000] text-[#101010] hover:bg-[#FFC433] text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                      >
                        <span>Order Now</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>
                    )}
                    <a
                      href={buildWhatsAppOrderUrl(
                        {
                          items: [
                            {
                              name: offer.title,
                              quantity: 1,
                              price: offer.price,
                            },
                          ],
                          subtotal: offer.price,
                          total: offer.price,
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
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
