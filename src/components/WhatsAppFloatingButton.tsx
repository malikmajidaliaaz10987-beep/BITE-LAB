import React from 'react';
import { useApp } from '../context/AppContext';
import { buildWhatsAppChatUrl } from '../lib/whatsapp';

export function WhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.91c0 2.1.55 4.15 1.6 5.95L0 24l6.33-1.66a11.9 11.9 0 0 0 5.73 1.46h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.4Zm-8.45 18.31h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.21-3.76.98 1-3.66-.24-.38a9.87 9.87 0 0 1-1.52-5.23c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.47-4.45 9.88-9.88 9.88Zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.04-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function WhatsAppFloatingButton() {
  const { siteSettings } = useApp();
  const href = buildWhatsAppChatUrl(
    siteSettings.whatsapp,
    'Hello BITE LAB! I would like to chat about your menu and place an order.',
  );

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 group flex items-center gap-2.5 pointer-events-none">
      <span
        role="tooltip"
        className="pointer-events-none select-none rounded-lg bg-[#1B1716] border border-[#393331] px-3 py-1.5 text-xs font-semibold text-[#FFF0DC] shadow-xl opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-200 hidden sm:inline-block whitespace-nowrap"
      >
        Chat with Us
      </span>

      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Us on WhatsApp"
        title="Chat with Us on WhatsApp"
        className="bite-lab-wa-float pointer-events-auto relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] text-white shadow-2xl hover:bg-[#1EBE5D] active:scale-95 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25D366]"
      >
        <span
          aria-hidden="true"
          className="bite-lab-wa-ring absolute inset-0 rounded-full bg-[#25D366]/45"
        />
        <WhatsAppIcon className="w-7 h-7 relative z-10" />
      </a>
    </div>
  );
}
