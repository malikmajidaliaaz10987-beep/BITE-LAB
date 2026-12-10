import type { CalculatedOrderResult } from './pricing.ts';

export class OrderEmailError extends Error {
  status: number;
  code: string;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export interface GuestOrderEmailPayload {
  order: CalculatedOrderResult;
  customerName: string;
  phone: string;
  deliveryAddress: string;
  instructions: string;
  paymentMethod: 'Cash on Delivery' | 'Bank Transfer';
  orderedAtIso: string;
  idempotencyKey: string;
}

export interface OrderEmailDeliveryResult {
  emailId: string;
  recipientEmail: string;
}

const DEFAULT_NOTIFICATION_EMAIL = 'aliofficialtech1@gmail.com';
const DISALLOWED_SENDER_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'resend.dev',
  'resend.com',
  'example.com',
  'example.org',
  'test.com',
  'yourdomain.com',
]);

function stripOuterQuotes(value: string): string {
  let clean = value.trim();
  while (
    clean.length >= 2 &&
    ((clean.startsWith('"') && clean.endsWith('"')) ||
      (clean.startsWith("'") && clean.endsWith("'")))
  ) {
    clean = clean.slice(1, -1).trim();
  }
  return clean;
}

function extractEmailAddress(address: string): string {
  const angleMatch = address.match(/<([^>]+)>/);
  return (angleMatch ? angleMatch[1] : address).trim().toLowerCase();
}

function extractEmailDomain(address: string): string {
  const emailOnly = extractEmailAddress(address);
  const atIdx = emailOnly.lastIndexOf('@');
  return atIdx >= 0 ? emailOnly.slice(atIdx + 1) : '';
}

function isSimpleValidEmail(email: string): boolean {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email);
}

function getResendApiKey(): string {
  const raw = stripOuterQuotes(process.env.RESEND_API_KEY || '');
  if (!raw || raw === 'MY_RESEND_API_KEY') {
    return '';
  }
  return raw;
}

export function getOrderNotificationEmail(): string {
  const raw = stripOuterQuotes(process.env.ORDER_NOTIFICATION_EMAIL || '');
  return raw && isSimpleValidEmail(raw) ? raw : DEFAULT_NOTIFICATION_EMAIL;
}

export function validateResendSenderConfig(): {
  valid: boolean;
  fromEmail: string;
  setupMessage?: string;
} {
  const raw = stripOuterQuotes(process.env.RESEND_FROM_EMAIL || '');
  if (!raw) {
    return {
      valid: false,
      fromEmail: '',
      setupMessage:
        'Email sender setup required: RESEND_FROM_EMAIL is not configured. Add a sender address using your verified Resend domain (do not use onboarding@resend.dev or Gmail), or order via WhatsApp at 0329-6777878.',
    };
  }

  const emailOnly = extractEmailAddress(raw);
  const domain = extractEmailDomain(raw);

  if (!isSimpleValidEmail(emailOnly) || !domain) {
    return {
      valid: false,
      fromEmail: '',
      setupMessage:
        'Email sender setup required: RESEND_FROM_EMAIL must be a valid sender address on your verified Resend domain (e.g. "BITE LAB Orders <orders@your-domain>").',
    };
  }

  if (domain === 'resend.dev' || domain.endsWith('.resend.dev') || domain === 'resend.com') {
    return {
      valid: false,
      fromEmail: '',
      setupMessage:
        'Email sender setup required: onboarding@resend.dev and resend.com cannot be used for production orders. Set RESEND_FROM_EMAIL to a sender on your own verified domain.',
    };
  }

  if (
    domain === 'gmail.com' ||
    domain === 'googlemail.com' ||
    DISALLOWED_SENDER_DOMAINS.has(domain) ||
    domain.endsWith('.example.com')
  ) {
    return {
      valid: false,
      fromEmail: '',
      setupMessage:
        'Email sender setup required: Gmail, free webmail, and placeholder domains cannot be used in RESEND_FROM_EMAIL. Set RESEND_FROM_EMAIL to your own verified Resend domain.',
    };
  }

  return {
    valid: true,
    fromEmail: raw,
  };
}

export function isEmailSenderConfigured(): boolean {
  return validateResendSenderConfig().valid;
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(getResendApiKey()) && isEmailSenderConfigured();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function formatPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

function formatKarachiDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return `${date.toLocaleString('en-PK', {
      timeZone: 'Asia/Karachi',
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })} (PKT)`;
  } catch {
    return date.toISOString();
  }
}

export function buildOrderEmailContent(payload: GuestOrderEmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const {
    order,
    customerName,
    phone,
    deliveryAddress,
    instructions,
    paymentMethod,
    orderedAtIso,
  } = payload;

  const formattedDate = formatKarachiDateTime(orderedAtIso);
  const safeInstructions = instructions.trim() || 'None provided';

  const subject = sanitizeHeaderLine(
    `New BITE LAB Order ${order.orderNumber} — ${formatPKR(order.total)} (${customerName})`,
  );

  const itemRowsHtml = order.items
    .map((item) => {
      const lineTotal = item.price * item.quantity;
      return `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #2e2927;color:#ffffff;font-weight:600;">${escapeHtml(item.name)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #2e2927;color:#fff0dc;text-align:center;font-family:monospace;">${item.quantity}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #2e2927;color:#fff0dc;text-align:right;font-family:monospace;">${escapeHtml(formatPKR(item.price))}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #2e2927;color:#ffb000;text-align:right;font-family:monospace;font-weight:700;">${escapeHtml(formatPKR(lineTotal))}</td>
        </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px;background-color:#101010;font-family:Arial,Helvetica,sans-serif;color:#ffffff;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;background-color:#1b1716;border:1px solid #393331;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="padding:24px;background:linear-gradient(135deg,#1b1716,#2c140e);border-bottom:1px solid #393331;">
        <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#ffb000;">BITE LAB — New Customer Order</p>
        <h1 style="margin:0;font-size:24px;line-height:1.25;color:#ffffff;">Order Reference: ${escapeHtml(order.orderNumber)}</h1>
        <p style="margin:8px 0 0 0;font-size:13px;color:#fff0dc;">Ordered on ${escapeHtml(formattedDate)}</p>
      </td>
    </tr>

    <tr>
      <td style="padding:24px;">
        <h2 style="margin:0 0 12px 0;font-size:15px;text-transform:uppercase;letter-spacing:0.6px;color:#ffb000;">Customer &amp; Delivery Details</h2>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#101010;border:1px solid #393331;border-radius:8px;margin-bottom:24px;">
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #2e2927;font-size:13px;color:#fff0dc;width:160px;">Customer Name</td>
            <td style="padding:10px 14px;border-bottom:1px solid #2e2927;font-size:14px;color:#ffffff;font-weight:700;">${escapeHtml(customerName)}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #2e2927;font-size:13px;color:#fff0dc;">Phone / WhatsApp</td>
            <td style="padding:10px 14px;border-bottom:1px solid #2e2927;font-size:14px;color:#ffffff;font-family:monospace;">${escapeHtml(phone)}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #2e2927;font-size:13px;color:#fff0dc;">Delivery Address</td>
            <td style="padding:10px 14px;border-bottom:1px solid #2e2927;font-size:14px;color:#ffffff;">${escapeHtml(deliveryAddress)}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #2e2927;font-size:13px;color:#fff0dc;">Payment Method</td>
            <td style="padding:10px 14px;border-bottom:1px solid #2e2927;font-size:14px;color:#ffffff;font-weight:600;">${escapeHtml(paymentMethod)}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;font-size:13px;color:#fff0dc;">Delivery Instructions</td>
            <td style="padding:10px 14px;font-size:14px;color:#fff0dc;">${escapeHtml(safeInstructions)}</td>
          </tr>
        </table>

        <h2 style="margin:0 0 12px 0;font-size:15px;text-transform:uppercase;letter-spacing:0.6px;color:#ffb000;">Ordered Items</h2>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#101010;border:1px solid #393331;border-radius:8px;border-collapse:collapse;">
          <thead>
            <tr>
              <th style="padding:10px 12px;border-bottom:1px solid #393331;text-align:left;font-size:12px;text-transform:uppercase;color:#fff0dc;">Product</th>
              <th style="padding:10px 12px;border-bottom:1px solid #393331;text-align:center;font-size:12px;text-transform:uppercase;color:#fff0dc;">Qty</th>
              <th style="padding:10px 12px;border-bottom:1px solid #393331;text-align:right;font-size:12px;text-transform:uppercase;color:#fff0dc;">Unit Price</th>
              <th style="padding:10px 12px;border-bottom:1px solid #393331;text-align:right;font-size:12px;text-transform:uppercase;color:#fff0dc;">Line Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemRowsHtml}
          </tbody>
        </table>

        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:16px;background-color:#101010;border:1px solid #393331;border-radius:8px;">
          <tr>
            <td style="padding:10px 14px;font-size:13px;color:#fff0dc;">Subtotal</td>
            <td style="padding:10px 14px;font-size:14px;color:#ffffff;text-align:right;font-family:monospace;">${escapeHtml(formatPKR(order.subtotal))}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;border-top:1px solid #2e2927;font-size:13px;color:#fff0dc;">Delivery Charges</td>
            <td style="padding:10px 14px;border-top:1px solid #2e2927;font-size:14px;color:#ffffff;text-align:right;font-family:monospace;">${escapeHtml(formatPKR(order.deliveryCharge))}</td>
          </tr>
          <tr>
            <td style="padding:12px 14px;border-top:1px solid #393331;font-size:16px;font-weight:700;color:#ffffff;">Final Total (PKR)</td>
            <td style="padding:12px 14px;border-top:1px solid #393331;font-size:18px;font-weight:700;color:#ffb000;text-align:right;font-family:monospace;">${escapeHtml(formatPKR(order.total))}</td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td style="padding:16px 24px;background-color:#101010;border-top:1px solid #393331;font-size:12px;color:#999999;">
        Submitted via BITE LAB Guest Checkout · Timestamp (UTC): ${escapeHtml(orderedAtIso)}
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textLines = [
    'BITE LAB — NEW CUSTOMER ORDER',
    '==============================',
    `Order Reference: ${order.orderNumber}`,
    `Order Date & Time: ${formattedDate}`,
    `UTC Timestamp: ${orderedAtIso}`,
    '',
    'CUSTOMER & DELIVERY DETAILS',
    `Customer Name: ${customerName}`,
    `Phone / WhatsApp: ${phone}`,
    `Delivery Address: ${deliveryAddress}`,
    `Payment Method: ${paymentMethod}`,
    `Delivery Instructions: ${safeInstructions}`,
    '',
    'ORDERED PRODUCTS',
    ...order.items.map(
      (item) =>
        `- ${item.quantity}x ${item.name} @ ${formatPKR(item.price)} each = ${formatPKR(item.price * item.quantity)}`,
    ),
    '',
    `Subtotal: ${formatPKR(order.subtotal)}`,
    `Delivery Charges: ${formatPKR(order.deliveryCharge)}`,
    `Final Total: ${formatPKR(order.total)}`,
  ];

  return {
    subject,
    html,
    text: textLines.join('\n'),
  };
}

export async function sendOrderEmailViaResend(
  payload: GuestOrderEmailPayload,
): Promise<OrderEmailDeliveryResult> {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    throw new OrderEmailError(
      'EMAIL_NOT_CONFIGURED',
      424,
      'Online email ordering setup required: RESEND_API_KEY is not configured on the server. Please contact BITE LAB on WhatsApp at 0329-6777878.',
    );
  }

  const senderConfig = validateResendSenderConfig();
  if (!senderConfig.valid) {
    throw new OrderEmailError(
      'EMAIL_SENDER_NOT_CONFIGURED',
      424,
      senderConfig.setupMessage ||
        'Email sender setup required: configure a verified custom domain in RESEND_FROM_EMAIL.',
    );
  }

  const recipientEmail = getOrderNotificationEmail();
  const fromEmail = senderConfig.fromEmail;
  const { subject, html, text } = buildOrderEmailContent(payload);

  let response: Response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `bitelab-order-${payload.idempotencyKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    const detail =
      err instanceof Error && err.name === 'TimeoutError'
        ? 'The email provider timed out.'
        : 'Unable to reach the email delivery service.';
    throw new OrderEmailError(
      'EMAIL_PROVIDER_UNREACHABLE',
      424,
      `${detail} Please try again in a moment.`,
    );
  }

  const rawBody = await response.text();
  let parsed: { id?: unknown; message?: unknown; name?: unknown } = {};
  if (rawBody) {
    try {
      parsed = JSON.parse(rawBody) as {
        id?: unknown;
        message?: unknown;
        name?: unknown;
      };
    } catch {
      // ignore non-JSON body
    }
  }

  if (!response.ok || typeof parsed.id !== 'string' || !parsed.id.trim()) {
    const providerMessage =
      typeof parsed.message === 'string' && parsed.message.trim()
        ? parsed.message.trim()
        : `Email provider rejected the request (${response.status}).`;
    const providerName =
      typeof parsed.name === 'string' && parsed.name.trim()
        ? parsed.name.trim()
        : 'provider_error';

    if (response.status >= 500) {
      console.error(
        `[BITE LAB Email] Resend server error (${response.status} ${providerName}): ${providerMessage}`,
      );
    }

    if (providerName === 'validation_error' || response.status === 403) {
      throw new OrderEmailError(
        'EMAIL_DOMAIN_UNVERIFIED',
        424,
        'Email sender domain verification required: the domain configured in RESEND_FROM_EMAIL is not yet verified in Resend. Verify the domain DNS records at resend.com/domains or contact BITE LAB on WhatsApp at 0329-6777878.',
      );
    }

    if (response.status === 401) {
      throw new OrderEmailError(
        'EMAIL_AUTH_FAILED',
        424,
        'Email provider authentication failed: verify RESEND_API_KEY in server environment variables or reach BITE LAB on WhatsApp at 0329-6777878.',
      );
    }

    throw new OrderEmailError(
      'EMAIL_DELIVERY_FAILED',
      424,
      'We could not deliver your order email right now. Please tap Confirm Order to retry or contact BITE LAB on WhatsApp at 0329-6777878.',
    );
  }

  return {
    emailId: parsed.id.trim(),
    recipientEmail,
  };
}
