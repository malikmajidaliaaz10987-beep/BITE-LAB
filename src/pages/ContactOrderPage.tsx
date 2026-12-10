import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Minus,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { formatPKR } from '../data/defaults';
import { apiRequest } from '../lib/api';
import { db } from '../lib/firebase';
import { ProductMedia } from '../components/CategoryArt';
import { OrderProgressTracker } from '../components/OrderProgressTracker';
import { WhatsAppIcon } from '../components/WhatsAppFloatingButton';
import {
  BITE_LAB_WHATSAPP_DIGITS,
  buildWhatsAppChatUrl,
  buildWhatsAppOrderMessage,
  generateOrderReference,
  getWhatsAppDisplayNumber,
  openWhatsAppUrl,
} from '../lib/whatsapp';

function formatOrderTimestamp(raw: unknown): string {
  if (!raw) return 'Just now';
  let date: Date | null = null;
  if (typeof raw === 'string') {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  } else if (typeof raw === 'object') {
    const obj = raw as { seconds?: number; toDate?: () => Date };
    if (typeof obj.toDate === 'function') {
      date = obj.toDate();
    } else if (typeof obj.seconds === 'number') {
      date = new Date(obj.seconds * 1000);
    }
  }
  if (!date) return 'Just now';
  return date.toLocaleString('en-PK', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

interface PreparedWhatsAppOrder {
  orderNumber: string;
  customerName: string;
  phone: string;
  deliveryAddress: string;
  instructions: string;
  paymentMethod: 'Cash on Delivery' | 'Bank Transfer';
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
  }>;
  subtotal: number;
  deliveryCharge: number;
  total: number;
  whatsappMessage: string;
  whatsappUrl: string;
  preparedAt: string;
}

export function ContactOrderPage() {
  const {
    user,
    isAdmin,
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartSubtotal,
    siteSettings,
    myOrders,
    ordersLoading,
    loadMyOrders,
    navigate,
    showToast,
  } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'Cash on Delivery' | 'Bank Transfer'
  >('Cash on Delivery');
  const [preparedOrder, setPreparedOrder] =
    useState<PreparedWhatsAppOrder | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    if (!customerName && user.displayName) {
      setCustomerName(user.displayName);
    }
    const fetchProfile = async () => {
      try {
        const snap = await getDoc(doc(db, 'customers', user.uid));
        if (snap.exists()) {
          const d = snap.data() as {
            phone?: string;
            defaultAddress?: string;
            displayName?: string;
          };
          if (d.displayName && !customerName) setCustomerName(d.displayName);
          if (d.phone && !phone) setPhone(d.phone);
          if (d.defaultAddress && !deliveryAddress)
            setDeliveryAddress(d.defaultAddress);
        }
      } catch {
        // ignore pre-fill read issue
      }
    };
    void fetchProfile();
  }, [user]);

  useEffect(() => {
    if (!siteSettings.bankTransferEnabled && paymentMethod === 'Bank Transfer') {
      setPaymentMethod('Cash on Delivery');
    }
  }, [siteSettings.bankTransferEnabled, paymentMethod]);

  const freeOver = siteSettings.freeDeliveryThreshold;
  const deliveryFee =
    cart.length === 0
      ? 0
      : freeOver > 0 && cartSubtotal >= freeOver
        ? 0
        : siteSettings.deliveryCharge;
  const totalAmount = cartSubtotal + deliveryFee;

  const cleanName = customerName.trim();
  const cleanPhone = phone.trim();
  const cleanPhoneDigits = cleanPhone.replace(/[^\d]/g, '');
  const isPhoneValid =
    cleanPhoneDigits.length >= 10 &&
    cleanPhoneDigits.length <= 15 &&
    /^[+\d\s()-]+$/.test(cleanPhone);
  const cleanAddress = deliveryAddress.trim();
  const cleanNotes = instructions.trim();

  const validateGuestForm = (): boolean => {
    setFormError(null);
    if (cart.length === 0) {
      setFormError(
        'Your order bag is empty. Add items from the menu before placing an order.',
      );
      return false;
    }
    if (cleanName.length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return false;
    }
    if (!isPhoneValid) {
      setFormError(
        'Please enter a valid mobile or WhatsApp number (at least 10 digits, e.g. 0300-1234567).',
      );
      return false;
    }
    if (cleanAddress.length < 5) {
      setFormError('Please enter your complete delivery address.');
      return false;
    }
    return true;
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGuestForm()) return;

    const orderNumber = generateOrderReference();
    const orderItems = cart.map((item) => ({
      productId: item.productId,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    }));

    const whatsappMessage = buildWhatsAppOrderMessage({
      orderReference: orderNumber,
      items: orderItems.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
      })),
      subtotal: cartSubtotal,
      deliveryCharge: deliveryFee,
      total: totalAmount,
      customerName: cleanName,
      phone: cleanPhone,
      deliveryAddress: cleanAddress,
      instructions: cleanNotes || undefined,
      paymentMethod,
    });

    const businessNumber = siteSettings.whatsapp?.trim()
      ? siteSettings.whatsapp
      : BITE_LAB_WHATSAPP_DIGITS;
    const whatsappUrl = buildWhatsAppChatUrl(businessNumber, whatsappMessage);

    setPreparedOrder({
      orderNumber,
      customerName: cleanName,
      phone: cleanPhone,
      deliveryAddress: cleanAddress,
      instructions: cleanNotes,
      paymentMethod,
      items: orderItems,
      subtotal: cartSubtotal,
      deliveryCharge: deliveryFee,
      total: totalAmount,
      whatsappMessage,
      whatsappUrl,
      preparedAt: new Date().toISOString(),
    });
    setCopiedMessage(false);
    openWhatsAppUrl(whatsappUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(
      'Your order message is ready! Please send it on WhatsApp to complete your order request.',
    );
  };

  const handleCopyMessage = async () => {
    if (!preparedOrder) return;
    try {
      await navigator.clipboard.writeText(preparedOrder.whatsappMessage);
      setCopiedMessage(true);
      showToast('WhatsApp order message copied.');
    } catch {
      showToast('Unable to copy automatically — please tap Open WhatsApp.');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await apiRequest<{ ok: boolean }>(
        `/api/orders/${encodeURIComponent(orderId)}/cancel`,
        {
          method: 'PATCH',
        },
      );
      await loadMyOrders();
      showToast('Order cancelled.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to cancel this order.',
      );
    }
  };

  const waDisplayPhone = getWhatsAppDisplayNumber(siteSettings.whatsapp);
  const waChatHref = buildWhatsAppChatUrl(
    siteSettings.whatsapp,
    'Hello BITE LAB! I would like to chat with your team about an order.',
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 text-white">
      <div className="border-b border-[#393331] pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
          Contact &amp; Order Online
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-1">
          Complete Your BITE LAB Order
        </h1>
        <p className="text-sm text-[#FFF0DC]/75 mt-2">
          Review your order bag, enter your delivery details, and click Confirm Order to open WhatsApp with your formatted order message ready to send in PKR — no account or login needed.
        </p>
      </div>

      {preparedOrder && (
        <div
          role="status"
          className="bg-[#1B1716] border border-[#25D366]/70 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#25D366]/20 border border-[#25D366]/50 flex items-center justify-center shrink-0 mt-0.5">
              <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-mono uppercase tracking-wider text-[#FFB000]">
                Order Reference: {preparedOrder.orderNumber}
              </p>
              <h2 className="font-display text-xl font-bold text-white">
                Your order message is ready! Please send it on WhatsApp to complete your order request.
              </h2>
              <p className="text-sm text-[#FFF0DC]/80">
                WhatsApp has been prepared for <strong className="text-white">+923296777878</strong>. You must manually press <strong className="text-white">Send</strong> inside WhatsApp — BITE LAB has not received your order until you send the message.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#101010] rounded-xl border border-[#393331] p-4 text-xs text-[#FFF0DC]/85">
            <div>
              <span className="text-[#FFF0DC]/60 block">Customer</span>
              <span className="font-semibold text-white">
                {preparedOrder.customerName}
              </span>
            </div>
            <div>
              <span className="text-[#FFF0DC]/60 block">Phone / WhatsApp</span>
              <span className="font-mono text-white">
                {preparedOrder.phone}
              </span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-[#FFF0DC]/60 block">Delivery Address</span>
              <span className="text-white">{preparedOrder.deliveryAddress}</span>
            </div>
            {preparedOrder.instructions && (
              <div className="sm:col-span-2">
                <span className="text-[#FFF0DC]/60 block">
                  Delivery Instructions
                </span>
                <span className="text-white">{preparedOrder.instructions}</span>
              </div>
            )}
          </div>

          <div className="bg-[#101010] rounded-xl border border-[#393331] p-4 text-sm space-y-2">
            {preparedOrder.items.map((item) => (
              <div
                key={item.productId}
                className="flex items-center justify-between text-[#FFF0DC]/85"
              >
                <span>
                  {item.quantity}x {item.name} ({formatPKR(item.price)} each)
                </span>
                <span className="font-mono tabular-nums font-medium">
                  {formatPKR(item.price * item.quantity)}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-[#393331] flex items-center justify-between text-xs text-[#FFF0DC]/70">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatPKR(preparedOrder.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#FFF0DC]/70">
              <span>Delivery Charges</span>
              <span className="font-mono tabular-nums">
                {formatPKR(preparedOrder.deliveryCharge)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#393331] flex items-center justify-between font-bold text-white">
              <span>Total ({preparedOrder.paymentMethod})</span>
              <span className="font-mono tabular-nums text-[#FFB000]">
                {formatPKR(preparedOrder.total)}
              </span>
            </div>
          </div>

          <details className="rounded-xl bg-[#101010] border border-[#393331] p-4 text-xs text-[#FFF0DC]/80">
            <summary className="cursor-pointer font-semibold text-[#FFB000]">
              Preview WhatsApp Order Message
            </summary>
            <pre className="mt-3 whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#FFF0DC]/90">
              {preparedOrder.whatsappMessage}
            </pre>
          </details>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={preparedOrder.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 rounded-xl bg-[#25D366] text-white text-sm font-extrabold hover:bg-[#1EBE5D] transition-colors inline-flex items-center gap-2 shadow-lg"
            >
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <span>Open WhatsApp &amp; Send Order</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => void handleCopyMessage()}
              className="px-4 py-3.5 rounded-xl border border-[#393331] text-xs font-semibold text-[#FFF0DC]/90 hover:border-[#FF4B16] hover:text-white transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              {copiedMessage ? (
                <>
                  <Check className="w-4 h-4 text-[#25D366]" aria-hidden="true" />
                  <span>Copied Message</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy Order Message</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                clearCart();
                setPreparedOrder(null);
                setInstructions('');
                showToast('Order bag cleared.');
              }}
              className="px-4 py-3.5 rounded-xl border border-[#393331] text-xs font-semibold text-[#FFF0DC]/75 hover:border-[#FF4B16] hover:text-white transition-colors cursor-pointer"
            >
              Clear Bag &amp; New Order
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          noValidate
          onSubmit={handleSubmitOrder}
          className="lg:col-span-7 bg-[#1B1716] rounded-2xl border border-[#393331] p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              Delivery Details
            </h2>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
              Guest Checkout
            </span>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg bg-[#B51E18]/25 border border-[#B51E18] px-4 py-3 text-sm text-[#FFF0DC]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="checkout-name"
                className="block text-xs font-semibold text-[#FFF0DC]/85 mb-1.5"
              >
                Customer Full Name *
              </label>
              <input
                id="checkout-name"
                type="text"
                required
                maxLength={100}
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="e.g. Hamza Tariq"
                className="w-full rounded-lg border border-[#393331] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FF4B16]"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-phone"
                className="block text-xs font-semibold text-[#FFF0DC]/85 mb-1.5"
              >
                Mobile / WhatsApp Number *
              </label>
              <input
                id="checkout-phone"
                type="tel"
                required
                maxLength={30}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="03XX-XXXXXXX"
                className="w-full rounded-lg border border-[#393331] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FF4B16]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="checkout-address"
              className="block text-xs font-semibold text-[#FFF0DC]/85 mb-1.5"
            >
              Complete Delivery Address *
            </label>
            <textarea
              id="checkout-address"
              rows={2}
              required
              maxLength={300}
              value={deliveryAddress}
              onChange={(e) => {
                setDeliveryAddress(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="House / Flat number, street, sector or block, city"
              className="w-full rounded-lg border border-[#393331] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FF4B16]"
            />
          </div>

          <div>
            <label
              htmlFor="checkout-instructions"
              className="block text-xs font-semibold text-[#FFF0DC]/85 mb-1.5"
            >
              Delivery Instructions (Optional)
            </label>
            <input
              id="checkout-instructions"
              type="text"
              maxLength={400}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Spice level, gate code, or rider note"
              className="w-full rounded-lg border border-[#393331] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FF4B16]"
            />
          </div>

          <div className="space-y-2.5 pt-2">
            <span className="block text-xs font-semibold text-[#FFF0DC]/85">
              Payment Method
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'Cash on Delivery'
                    ? 'border-[#FF4B16] bg-[#101010]'
                    : 'border-[#393331] bg-[#101010]/60'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'Cash on Delivery'}
                  onChange={() => setPaymentMethod('Cash on Delivery')}
                  className="accent-[#FF4B16]"
                />
                <span className="text-sm font-semibold text-white">
                  Cash on Delivery (PKR)
                </span>
              </label>

              {siteSettings.bankTransferEnabled && (
                <label
                  className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'Bank Transfer'
                      ? 'border-[#FF4B16] bg-[#101010]'
                      : 'border-[#393331] bg-[#101010]/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Bank Transfer'}
                    onChange={() => setPaymentMethod('Bank Transfer')}
                    className="accent-[#FF4B16]"
                  />
                  <span className="text-sm font-semibold text-white">
                    Bank / Digital Transfer
                  </span>
                </label>
              )}
            </div>

            {siteSettings.bankTransferEnabled &&
              paymentMethod === 'Bank Transfer' &&
              siteSettings.bankTransferInstructions && (
                <div className="rounded-lg bg-[#101010] border border-[#393331] p-3.5 text-xs text-[#FFF0DC]/80 whitespace-pre-line">
                  {siteSettings.bankTransferInstructions}
                </div>
              )}
          </div>

          <div className="pt-2 space-y-3">
            {formError && (
              <div
                role="alert"
                className="rounded-lg bg-[#B51E18]/25 border border-[#B51E18] px-4 py-3 text-xs sm:text-sm text-[#FFF0DC]"
              >
                {formError}
              </div>
            )}

            {cart.length === 0 && (
              <p className="text-xs text-[#FFB000]">
                Your order bag is empty. Add items from the{' '}
                <button
                  type="button"
                  onClick={() => navigate('/menu')}
                  className="underline font-semibold cursor-pointer"
                >
                  Menu
                </button>{' '}
                to place an order.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                className="ember-cta flex-1 py-4 px-6 rounded-xl bg-[#FF4B16] text-white text-base font-extrabold tracking-wide hover:bg-[#B51E18] transition-colors inline-flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer touch-manipulation shadow-lg"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                <span>
                  {cart.length > 0
                    ? `CONFIRM ORDER · ${formatPKR(totalAmount)}`
                    : 'CONFIRM ORDER'}
                </span>
              </button>
            </div>

            <div className="rounded-xl bg-[#101010] border border-[#393331] p-3.5 text-xs text-[#FFF0DC]/75 space-y-1 leading-relaxed">
              <p>
                <strong className="text-white">
                  No Login Required (Free WhatsApp Ordering):
                </strong>{' '}
                Tap <strong className="text-white">CONFIRM ORDER</strong> to prepare your itemized order message and open WhatsApp (+923296777878). You must manually press <strong className="text-white">Send</strong> in WhatsApp to complete your order request.
              </p>
            </div>
          </div>
        </form>

        <aside className="lg:col-span-5 bg-[#1B1716] rounded-2xl border border-[#393331] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">
              Order Summary
            </h2>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="text-xs font-semibold text-[#FFB000] hover:underline cursor-pointer"
            >
              + Add More Items
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-[#393331] rounded-xl">
              <p className="text-sm text-[#FFF0DC]/70 mb-3">
                No items in your bag yet.
              </p>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-4 py-2 rounded-lg bg-[#FF4B16] text-white text-xs font-semibold hover:bg-[#B51E18] cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 pb-3 border-b border-[#393331]"
                >
                  <div className="w-14 h-12 rounded-lg overflow-hidden shrink-0 bg-[#101010] border border-[#393331]">
                    <ProductMedia
                      src={item.imageUrl}
                      alt={item.name}
                      category={item.category || 'Food'}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#FFF0DC]/65 font-mono tabular-nums">
                      {formatPKR(item.price)} each
                    </p>
                  </div>
                  <div className="inline-flex items-center border border-[#393331] rounded-lg bg-[#101010] shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-[#393331]/40 cursor-pointer touch-manipulation"
                      aria-label={`Decrease ${item.name}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center text-xs font-mono tabular-nums font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-[#393331]/40 cursor-pointer touch-manipulation"
                      aria-label={`Increase ${item.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-sm font-mono font-semibold tabular-nums text-[#FFB000] w-20 text-right shrink-0">
                    {formatPKR(item.price * item.quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    className="text-neutral-400 hover:text-[#FF4B16] p-1 cursor-pointer shrink-0 touch-manipulation"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <div className="space-y-2 pt-2 text-sm">
                <div className="flex justify-between text-[#FFF0DC]/70">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-white">
                    {formatPKR(cartSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#FFF0DC]/70">
                  <span>Delivery Charges</span>
                  <span className="font-mono tabular-nums text-white">
                    {formatPKR(deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-[#393331]">
                  <span>Total Amount</span>
                  <span className="font-mono tabular-nums text-[#FFB000]">
                    {formatPKR(totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {isAdmin && user && (
        <section
          aria-labelledby="recent-orders-heading"
          className="bg-[#1B1716] rounded-2xl border border-[#393331] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#393331] pb-4">
            <div>
              <h2
                id="recent-orders-heading"
                className="font-display text-xl font-bold text-white"
              >
                Your Recent Orders
              </h2>
              <p className="text-xs text-[#FFF0DC]/65 mt-0.5">
                Signed in as {user.email} · Live status updates enabled
              </p>
            </div>
            {myOrders.length > 0 && (
              <p className="text-xs font-mono tabular-nums text-[#FFF0DC]/60">
                Showing {myOrders.length} recent{' '}
                {myOrders.length === 1 ? 'order' : 'orders'}
              </p>
            )}
          </div>

          {ordersLoading && myOrders.length === 0 ? (
            <p className="text-sm text-[#FFF0DC]/70 py-2">
              Loading your order history...
            </p>
          ) : myOrders.length === 0 ? (
            <p className="text-sm text-[#FFF0DC]/70">
              You have not placed any online orders yet.
            </p>
          ) : (
            <div className="divide-y divide-[#393331]">
              {myOrders.map((order) => (
                <article
                  key={order.id}
                  className="py-5 first:pt-0 last:pb-0 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#FFF0DC]/65">
                        <span className="font-mono text-sm font-bold text-white tabular-nums">
                          {order.orderNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatOrderTimestamp(order.createdAt)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{order.paymentMethod}</span>
                      </div>
                      <p className="text-sm text-[#FFF0DC]/85 leading-relaxed">
                        {order.items
                          .map((i) => `${i.quantity}x ${i.name}`)
                          .join(', ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-5 shrink-0">
                      <div className="text-right">
                        <p
                          className={`text-xs font-semibold ${
                            order.status === 'Completed'
                              ? 'text-emerald-400'
                              : order.status === 'Cancelled'
                                ? 'text-[#FF4B16]'
                                : 'text-[#FFB000]'
                          }`}
                        >
                          {order.status}
                        </p>
                        <p className="text-sm font-mono tabular-nums font-bold text-white mt-0.5">
                          {formatPKR(order.total)}
                        </p>
                      </div>

                      {order.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => void handleCancelOrder(order.id)}
                          className="px-3 py-1.5 rounded-lg border border-[#393331] text-xs font-semibold text-[#FF4B16] hover:border-[#FF4B16] hover:bg-[#FF4B16]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>

                  <OrderProgressTracker
                    status={order.status}
                    orderNumber={order.orderNumber}
                  />
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#1B1716] text-white rounded-2xl border border-[#393331] p-8 space-y-5">
          <h2 className="font-display text-2xl font-bold">
            Restaurant Contact &amp; Hours
          </h2>
          <div className="space-y-4 text-sm text-[#FFF0DC]/80">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Location</p>
                <p className="text-[#FFF0DC]/65 mt-0.5">
                  {siteSettings.address
                    ? `${siteSettings.address}, ${siteSettings.city}`
                    : '[Owner Editable Placeholder] Configure street address and city in Admin > Website Management.'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Phone &amp; WhatsApp</p>
                <p className="text-[#FFF0DC]/65 mt-0.5">
                  {siteSettings.phone || waDisplayPhone}
                </p>
                <a
                  href={waChatHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-semibold text-[#25D366] hover:underline mt-1"
                >
                  WhatsApp: {waDisplayPhone}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Opening Hours</p>
                <p className="text-[#FFF0DC]/65 mt-0.5">
                  {siteSettings.openingHours}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <a
              href={waChatHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-5 rounded-lg bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1EBE5D] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#1B1716] rounded-2xl border border-[#393331] overflow-hidden min-h-[280px] flex items-center justify-center">
          {siteSettings.mapsQuery ? (
            <iframe
              title="BITE LAB Location Map"
              className="w-full h-full min-h-[280px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(
                siteSettings.mapsQuery,
              )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
            />
          ) : (
            <div className="p-8 text-center max-w-md space-y-2">
              <MapPin className="w-7 h-7 text-[#FF4B16] mx-auto" />
              <h3 className="font-display text-lg font-bold text-white">
                Google Maps Location Placeholder
              </h3>
              <p className="text-sm text-[#FFF0DC]/70">
                Once the restaurant owner saves their verified branch address or Google Maps query in the Admin Dashboard, the interactive map will appear here automatically.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
