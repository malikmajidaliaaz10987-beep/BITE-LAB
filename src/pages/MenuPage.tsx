import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Minus, Plus, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPKR } from '../data/defaults';
import { MenuCategory, Product } from '../types';
import { ProductMedia } from '../components/CategoryArt';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { WhatsAppIcon } from '../components/WhatsAppFloatingButton';
import { buildWhatsAppOrderUrl } from '../lib/whatsapp';

interface MenuPageProps {
  initialCategory: MenuCategory | 'All';
  onCategoryChange: (cat: MenuCategory | 'All') => void;
}

export function MenuPage({ initialCategory, onCategoryChange }: MenuPageProps) {
  const {
    products,
    categories,
    usingPlaceholderProducts,
    cart,
    addToCart,
    orderNow,
    catalogLoading,
    siteSettings,
    showToast,
  } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const lastAddTsRef = useRef<Record<string, number>>({});

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((item) => {
      if (initialCategory !== 'All' && item.category !== initialCategory) {
        return false;
      }
      if (onlyAvailable && !item.available) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.category} ${item.description}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [products, initialCategory, onlyAvailable, searchTerm]);

  const getQty = (id: string) => quantities[id] ?? 1;
  const setQty = (id: string, next: number) =>
    setQuantities((prev) => ({ ...prev, [id]: Math.max(1, Math.min(50, next)) }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-white">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#393331]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
            BITE LAB Menu
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-1">
            Order Fresh Fast Food in PKR
          </h1>
          <p className="text-sm text-[#FFF0DC]/75 mt-2 max-w-2xl">
            Filter across all nine categories, adjust quantities, inspect dish details, and add items directly to your order bag.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search burgers, zinger, pizza..."
              aria-label="Search menu items"
              className="w-full sm:w-64 pl-10 pr-4 py-2.5 rounded-lg bg-[#1B1716] border border-[#393331] text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FF4B16]"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyAvailable((prev) => !prev)}
            className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              onlyAvailable
                ? 'bg-[#FF4B16] text-white border-[#FF4B16]'
                : 'bg-[#1B1716] text-[#FFF0DC]/85 border-[#393331] hover:border-[#FF4B16]/70'
            }`}
          >
            {onlyAvailable ? 'Available Only: On' : 'Show All Availability'}
          </button>
        </div>
      </div>

      {usingPlaceholderProducts && (
        <div className="mt-6 rounded-xl bg-[#1B1716] border border-[#B51E18]/60 px-4 py-3 text-xs sm:text-sm text-[#FFF0DC]">
          Previewing editable sample items across the nine BITE LAB categories. Sign in as Owner in Admin (or provide your menu transcription) to publish your exact items and PKR prices.
        </div>
      )}

      <div
        role="tablist"
        aria-label="Menu Categories"
        className="flex items-center gap-2 overflow-x-auto py-6 no-scrollbar"
      >
        <button
          type="button"
          role="tab"
          aria-selected={initialCategory === 'All'}
          onClick={() => onCategoryChange('All')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            initialCategory === 'All'
              ? 'bg-[#FFB000] text-[#101010]'
              : 'bg-[#1B1716] border border-[#393331] text-[#FFF0DC]/80 hover:border-[#FF4B16]/70'
          }`}
        >
          All Items
        </button>
        {categories
          .filter((c) => c.active !== false)
          .map((cat) => {
            const category = cat.name;
            const active = initialCategory === category;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(category)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FF4B16] text-white'
                    : 'bg-[#1B1716] border border-[#393331] text-[#FFF0DC]/80 hover:border-[#FF4B16]/70'
                }`}
              >
                {category}
              </button>
            );
          })}
      </div>

      {catalogLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-[#1B1716] rounded-2xl border border-[#393331] overflow-hidden animate-pulse"
            >
              <div className="aspect-[4/3] bg-[#101010]" />
              <div className="p-5 space-y-3">
                <div className="h-3 bg-[#393331] rounded w-1/3" />
                <div className="h-5 bg-[#393331] rounded w-2/3" />
                <div className="h-4 bg-[#393331] rounded w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-[#1B1716] rounded-2xl border border-[#393331] p-12 text-center">
          <p className="font-display text-lg font-bold text-white">
            No menu items match your filter
          </p>
          <p className="text-sm text-[#FFF0DC]/70 mt-1.5 mb-5">
            Try clearing your search query or switching to All Items.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setOnlyAvailable(false);
              onCategoryChange('All');
            }}
            className="ember-cta px-5 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const qty = getQty(product.id);
            const inCartItem = cart.find((c) => c.productId === product.id);
            const handleSafeAdd = () => {
              const now = Date.now();
              if (now - (lastAddTsRef.current[product.id] ?? 0) < 350) {
                return;
              }
              lastAddTsRef.current[product.id] = now;
              addToCart(
                {
                  productId: product.id,
                  name: product.name,
                  price: product.price,
                  imageUrl: product.imageUrl,
                  category: product.category,
                },
                qty,
              );
            };
            return (
              <article
                key={product.id}
                className="bg-[#1B1716] rounded-2xl border border-[#393331] overflow-hidden flex flex-col hover:-translate-y-1 hover:border-[#FF4B16]/70 transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => setDetailProduct(product)}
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
                    <div className="flex items-center flex-wrap gap-2 text-xs text-[#FFF0DC]/65">
                      <span className="uppercase tracking-wide font-medium">
                        {product.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          product.available ? 'text-emerald-400 font-medium' : 'text-[#FF4B16] font-medium'
                        }
                      >
                        {product.available ? 'Available' : 'Unavailable'}
                      </span>
                      {product.isPlaceholder && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#FFB000] font-medium">
                            Sample Price
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailProduct(product)}
                      className="text-left block w-full mt-1.5 cursor-pointer group"
                    >
                      <h2 className="font-display text-lg font-bold text-white group-hover:text-[#FFB000] transition-colors">
                        {product.name}
                      </h2>
                    </button>

                    <p className="text-sm text-[#FFF0DC]/75 mt-1.5 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#393331]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-base font-bold text-[#FFB000] tabular-nums">
                        {formatPKR(product.price)}
                      </span>
                      {inCartItem ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>In Bag ({inCartItem.quantity})</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="text-xs font-semibold text-[#FFF0DC]/70 hover:text-white cursor-pointer"
                        >
                          View Details
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center border border-[#393331] rounded-lg bg-[#101010]">
                        <button
                          type="button"
                          onClick={() => setQty(product.id, qty - 1)}
                          className="w-9 h-10 flex items-center justify-center text-[#FFF0DC] hover:bg-[#393331]/40 rounded-l-lg cursor-pointer touch-manipulation"
                          aria-label={`Decrease quantity for ${product.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-mono font-semibold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty(product.id, qty + 1)}
                          className="w-9 h-10 flex items-center justify-center text-[#FFF0DC] hover:bg-[#393331]/40 rounded-r-lg cursor-pointer touch-manipulation"
                          aria-label={`Increase quantity for ${product.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={!product.available}
                        onClick={handleSafeAdd}
                        className="flex-1 h-10 px-4 rounded-lg bg-[#FF4B16] text-white text-xs font-semibold hover:bg-[#B51E18] disabled:bg-[#393331] disabled:text-neutral-400 transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                      >
                        {product.available
                          ? inCartItem
                            ? 'Add More'
                            : 'Add to Bag'
                          : 'Out of Stock'}
                      </button>
                    </div>

                    {product.available && inCartItem && (
                      <button
                        type="button"
                        onClick={() =>
                          orderNow(
                            {
                              productId: product.id,
                              name: product.name,
                              price: product.price,
                              imageUrl: product.imageUrl,
                              category: product.category,
                            },
                            qty,
                          )
                        }
                        className="ember-cta w-full h-10 px-4 rounded-lg bg-[#FFB000] text-[#101010] hover:bg-[#FFC433] text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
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
                                quantity: qty,
                                price: product.price,
                              },
                            ],
                            subtotal: product.price * qty,
                            total: product.price * qty,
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
                        className="w-full h-10 px-3 rounded-lg border border-[#25D366]/60 bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap touch-manipulation"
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
      )}

      <ProductDetailModal
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
      />
    </div>
  );
}
