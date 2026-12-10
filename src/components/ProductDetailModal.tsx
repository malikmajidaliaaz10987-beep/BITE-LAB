import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, X } from 'lucide-react';
import { Product } from '../types';
import { formatPKR } from '../data/defaults';
import { useApp } from '../context/AppContext';
import { ProductMedia } from './CategoryArt';
import { WhatsAppIcon } from './WhatsAppFloatingButton';
import { buildWhatsAppOrderUrl } from '../lib/whatsapp';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const { addToCart, orderNow, siteSettings, showToast } = useApp();
  const [qty, setQty] = useState(1);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="bg-[#1B1716] text-white rounded-2xl max-w-2xl w-full overflow-hidden border border-[#393331] shadow-2xl">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="aspect-[4/3] md:aspect-auto md:min-h-[320px] bg-[#101010] relative">
            <ProductMedia
              src={product.imageUrl}
              alt={product.name}
              category={product.category}
            />
          </div>
          <div className="p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#FFF0DC]/70">
                  <span>{product.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {product.available ? 'Available' : 'Currently Unavailable'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-400 hover:bg-[#393331]/50 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close product details"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h3 className="font-display text-2xl font-bold text-white mt-2">
                {product.name}
              </h3>

              <p className="font-mono text-xl font-bold text-[#FFB000] tabular-nums mt-2">
                {formatPKR(product.price)}
              </p>

              {product.isPlaceholder && (
                <p className="text-xs text-[#FFF0DC] bg-[#B51E18]/25 border border-[#B51E18]/60 rounded-md px-2.5 py-1.5 mt-3">
                  Editable sample menu item — update name, description &amp; PKR price in Admin.
                </p>
              )}

              <p className="text-sm text-[#FFF0DC]/80 leading-relaxed mt-4">
                {product.description || 'Prepared fresh to order at BITE LAB.'}
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-[#393331] space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#393331] rounded-lg bg-[#101010]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 flex items-center justify-center text-[#FFF0DC] hover:bg-[#393331]/40 rounded-l-lg cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-mono font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(50, q + 1))}
                    className="w-10 h-11 flex items-center justify-center text-[#FFF0DC] hover:bg-[#393331]/40 rounded-r-lg cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!product.available}
                  onClick={() => {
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
                    onClose();
                  }}
                  className="ember-cta flex-1 py-3 px-4 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] disabled:bg-[#393331] disabled:text-neutral-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {product.available ? 'Add to Order Bag' : 'Unavailable'}
                </button>
              </div>

              {product.available && (
                <button
                  type="button"
                  onClick={() => {
                    orderNow(
                      {
                        productId: product.id,
                        name: product.name,
                        price: product.price,
                        imageUrl: product.imageUrl,
                        category: product.category,
                      },
                      qty,
                    );
                    onClose();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#FFB000] text-[#101010] hover:bg-[#FFC433] text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                >
                  <span>Order Now · {formatPKR(product.price * qty)}</span>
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
                  className="w-full py-2.5 px-4 rounded-lg border border-[#25D366]/60 bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>Order on WhatsApp · {formatPKR(product.price * qty)}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
