import React, { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { sanitizeSafeUrl } from '../lib/url';

interface ProductMediaProps {
  src?: string;
  alt: string;
  category: string;
  className?: string;
}

export function ProductMedia({ src, alt, category, className = '' }: ProductMediaProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeSafeUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (safeSrc && !failed) {
    return (
      <img
        src={safeSrc}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full bg-[#101010] text-white flex flex-col items-center justify-center p-6 text-center relative overflow-hidden ${className}`}
    >
      <div
        className="w-16 h-16 rounded-2xl bg-[#FF4B16]/15 border border-[#FF4B16]/35 flex items-center justify-center mb-3"
        aria-hidden="true"
      >
        {category === 'Drinks' ? (
          <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#FFB000]" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10 10h16l-2 20H12L10 10z" />
            <path d="M18 10V4l5-2" />
            <path d="M11 16h14" />
          </svg>
        ) : category === 'Sandwiches' ? (
          <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#FFB000]" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 20L18 8l12 12H6z" />
            <path d="M6 25h24" />
            <path d="M8 29h20" />
          </svg>
        ) : category === 'Snacks' ? (
          <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#FFB000]" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="13" cy="18" r="5" />
            <circle cx="23" cy="14" r="4" />
            <circle cx="22" cy="24" r="4.5" />
          </svg>
        ) : (
          <UtensilsCrossed className="w-7 h-7 text-[#FFB000]" />
        )}
      </div>
      <span className="text-xs font-medium tracking-wide uppercase text-neutral-400">
        {category}
      </span>
      <span className="text-sm font-semibold text-white mt-1 line-clamp-1">
        {alt}
      </span>
    </div>
  );
}
