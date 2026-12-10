import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sanitizeSafeUrl } from '../lib/url';
import { AppRoute } from '../types';

const NAV_ITEMS: { label: string; path: AppRoute }[] = [
  { label: 'Home', path: '/' },
  { label: 'Menu', path: '/menu' },
  { label: 'Offers', path: '/offers' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'FAQ', path: '/faq' },
];

export function BrandMark({
  logoUrl,
  size = 'md',
}: {
  logoUrl?: string;
  size?: 'md' | 'lg';
}) {
  const safeLogo = sanitizeSafeUrl(logoUrl);
  const frameSize =
    size === 'lg' ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-10 h-10 sm:w-11 sm:h-11';

  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none">
      <span
        className={`relative inline-flex items-center justify-center shrink-0 pointer-events-none ${frameSize}`}
      >
        <span
          className="bite-lab-logo-halo absolute -inset-1.5 rounded-full pointer-events-none opacity-85 group-hover:opacity-100"
          aria-hidden="true"
        />
        {safeLogo ? (
          <img
            src={safeLogo}
            alt="BITE LAB – Taste the Happiness"
            referrerPolicy="no-referrer"
            className="bite-lab-logo-spin bite-lab-logo-glow relative z-10 w-full h-full object-contain pointer-events-none"
          />
        ) : (
          <span
            className="bite-lab-logo-spin bite-lab-logo-glow relative z-10 w-full h-full rounded-full bg-gradient-to-br from-[#1B1716] via-[#101010] to-[#B51E18]/60 border border-[#FF4B16]/75 flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <span className="font-display font-extrabold text-xs sm:text-sm tracking-tight bg-gradient-to-b from-[#FFB000] to-[#FF4B16] bg-clip-text text-transparent">
              BL
            </span>
          </span>
        )}
      </span>

      {!safeLogo && (
        <span
          className={`font-display font-extrabold tracking-tight text-white leading-none ${
            size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
          }`}
        >
          BITE LAB
        </span>
      )}
    </span>
  );
}

export function Navbar() {
  const { route, navigate, cartCount, setCartDrawerOpen, siteSettings } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (path: AppRoute) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#101010]/90 backdrop-blur-md border-b border-[#393331]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="group inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4B16] rounded-md shrink-0"
          aria-label="BITE LAB Home"
        >
          <BrandMark logoUrl={siteSettings.logoUrl} />
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#FFF0DC]/80"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4B16] rounded-sm ${
                  active ? 'text-white font-semibold' : 'hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FF4B16]"
                    aria-hidden="true"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="ember-cta inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB000]"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Order Bag</span>
            <span className="tabular-nums font-mono text-xs bg-[#101010]/40 px-1.5 py-0.5 rounded text-[#FFB000]">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#393331] text-white hover:bg-[#1B1716] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden bg-[#1B1716] border-t border-[#393331] px-4 py-4 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className={`block px-3 py-3 rounded-lg text-base font-medium transition-colors ${
                  active
                    ? 'bg-[#FF4B16] text-white'
                    : 'text-[#FFF0DC] hover:bg-[#393331]/40'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
