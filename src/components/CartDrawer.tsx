import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPKR } from '../data/defaults';
import { ProductMedia } from './CategoryArt';

export function CartDrawer() {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    cartSubtotal,
    siteSettings,
    navigate,
  } = useApp();

  if (!cartDrawerOpen) return null;

  const freeOver = siteSettings.freeDeliveryThreshold;
  const deliveryFee =
    cart.length === 0
      ? 0
      : freeOver > 0 && cartSubtotal >= freeOver
        ? 0
        : siteSettings.deliveryCharge;
  const total = cartSubtotal + deliveryFee;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Order Bag"
    >
      <div
        className="flex-1"
        onClick={() => setCartDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="w-full max-w-md bg-[#1B1716] text-white h-full flex flex-col border-l border-[#393331] shadow-2xl">
        <div className="px-6 py-5 border-b border-[#393331] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FF4B16]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold tracking-tight">
              Your Order Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-neutral-400 hover:bg-[#393331]/50 hover:text-white transition-colors cursor-pointer"
            aria-label="Close order bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#101010] border border-[#393331] flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="w-6 h-6 text-[#FF4B16]" />
              </div>
              <p className="font-display text-base font-semibold text-white mb-1">
                Your order bag is empty
              </p>
              <p className="text-sm text-[#FFF0DC]/70 mb-6">
                Browse the BITE LAB menu to add burgers, pizzas, zinger chicken, or drinks.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/menu');
                }}
                className="ember-cta px-5 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors cursor-pointer"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="flex gap-4 pb-4 border-b border-[#393331] last:border-b-0"
              >
                <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 bg-[#101010] border border-[#393331]">
                  <ProductMedia
                    src={item.imageUrl}
                    alt={item.name}
                    category={item.category || 'Food'}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {item.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="text-neutral-400 hover:text-[#FF4B16] transition-colors p-1 cursor-pointer"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#FFF0DC]/70 mt-0.5 tabular-nums font-mono">
                    {formatPKR(item.price)} each
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#393331] rounded-lg bg-[#101010]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.quantity - 1)
                        }
                        className="w-8 h-8 flex items-center justify-center text-[#FFF0DC] hover:bg-[#393331]/40 rounded-l-lg cursor-pointer"
                        aria-label={`Decrease ${item.name} quantity`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.quantity + 1)
                        }
                        className="w-8 h-8 flex items-center justify-center text-[#FFF0DC] hover:bg-[#393331]/40 rounded-r-lg cursor-pointer"
                        aria-label={`Increase ${item.name} quantity`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#FFB000] tabular-nums font-mono">
                      {formatPKR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 bg-[#101010] border-t border-[#393331] space-y-3">
            <div className="flex items-center justify-between text-sm text-[#FFF0DC]/75">
              <span>Subtotal</span>
              <span className="font-mono font-medium tabular-nums text-white">
                {formatPKR(cartSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-[#FFF0DC]/75">
              <span>Delivery Charge</span>
              <span className="font-mono font-medium tabular-nums text-white">
                {deliveryFee === 0 ? 'PKR 0' : formatPKR(deliveryFee)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#393331] flex items-center justify-between text-base font-bold text-white">
              <span>Total</span>
              <span className="font-mono tabular-nums text-[#FFB000]">{formatPKR(total)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                navigate('/contact');
              }}
              className="ember-cta w-full py-3 px-5 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
