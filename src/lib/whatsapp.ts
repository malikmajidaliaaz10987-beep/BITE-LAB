import { formatPKR } from '../data/defaults';

export const BITE_LAB_WHATSAPP_DISPLAY = '0329-6777878';
export const BITE_LAB_WHATSAPP_DIGITS = '923296777878';
export const BITE_LAB_WHATSAPP_BASE_URL = `https://wa.me/${BITE_LAB_WHATSAPP_DIGITS}`;

export function normalizeWhatsAppDigits(raw?: string | null): string {
  const digitsOnly = (raw || '').replace(/[^\d]/g, '');
  if (!digitsOnly) {
    return BITE_LAB_WHATSAPP_DIGITS;
  }
  if (digitsOnly.startsWith('0092') && digitsOnly.length >= 13) {
    return digitsOnly.slice(2);
  }
  if (digitsOnly.startsWith('92') && digitsOnly.length >= 12) {
    return digitsOnly;
  }
  if (digitsOnly.startsWith('03') && digitsOnly.length === 11) {
    return `92${digitsOnly.slice(1)}`;
  }
  if (digitsOnly.length >= 10) {
    return digitsOnly;
  }
  return BITE_LAB_WHATSAPP_DIGITS;
}

export function getWhatsAppDisplayNumber(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  return trimmed || BITE_LAB_WHATSAPP_DISPLAY;
}

export function buildWhatsAppChatUrl(
  whatsappRaw?: string | null,
  message?: string,
): string {
  const digits = normalizeWhatsAppDigits(whatsappRaw);
  const baseUrl = `https://wa.me/${digits}`;
  if (!message || !message.trim()) {
    return baseUrl;
  }
  return `${baseUrl}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppOrderItemInput {
  name: string;
  quantity: number;
  price: number;
}

export function generateOrderReference(): string {
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  return `BL-${timePart}${randomPart}`;
}

export interface WhatsAppOrderMessageInput {
  orderReference?: string;
  items: WhatsAppOrderItemInput[];
  subtotal: number;
  deliveryCharge?: number;
  total: number;
  customerName?: string;
  phone?: string;
  deliveryAddress?: string;
  instructions?: string;
  paymentMethod?: string;
}

export function buildWhatsAppOrderMessage(
  input: WhatsAppOrderMessageInput,
): string {
  const lines: string[] = [
    'Hello BITE LAB! I would like to place an order:',
  ];

  if (input.orderReference?.trim()) {
    lines.push(`*Order Reference:* ${input.orderReference.trim()}`);
  }

  lines.push('');
  lines.push('*Order Items:*');

  for (const item of input.items) {
    const qty = Math.max(1, Math.floor(item.quantity));
    const unitPrice = Math.max(0, Number(item.price) || 0);
    const lineTotal = unitPrice * qty;
    lines.push(
      `- ${qty}x ${item.name} (${formatPKR(unitPrice)} each = ${formatPKR(lineTotal)})`,
    );
  }

  lines.push('');
  lines.push(`Subtotal: ${formatPKR(input.subtotal)}`);
  if (typeof input.deliveryCharge === 'number') {
    lines.push(`Delivery Charges: ${formatPKR(input.deliveryCharge)}`);
  }
  lines.push(`*Total Amount: ${formatPKR(input.total)}*`);

  if (input.paymentMethod) {
    lines.push(`Payment Method: ${input.paymentMethod}`);
  }

  lines.push('');
  lines.push('*Customer Details:*');
  lines.push(`Customer Name: ${input.customerName?.trim() || '[Enter Name]'}`);
  lines.push(`Phone Number: ${input.phone?.trim() || '[Enter Phone]'}`);
  lines.push(
    `Delivery Address: ${input.deliveryAddress?.trim() || '[Enter Delivery Address]'}`,
  );

  if (input.instructions?.trim()) {
    lines.push(`Delivery Instructions: ${input.instructions.trim()}`);
  }

  lines.push('');
  lines.push('Please confirm my order and delivery time. Thank you!');

  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(
  input: WhatsAppOrderMessageInput,
  whatsappRaw?: string | null,
): string {
  return buildWhatsAppChatUrl(whatsappRaw, buildWhatsAppOrderMessage(input));
}

export function openWhatsAppUrl(url: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
