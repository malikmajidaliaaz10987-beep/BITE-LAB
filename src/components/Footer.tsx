import React from 'react';
import { Clock, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sanitizeSafeUrl } from '../lib/url';
import {
  buildWhatsAppChatUrl,
  getWhatsAppDisplayNumber,
} from '../lib/whatsapp';
import { BrandMark } from './Navbar';
import { WhatsAppIcon } from './WhatsAppFloatingButton';

export function Footer() {
  const { navigate, siteSettings, user, isAdmin, logout } = useApp();
  const safeInstagramUrl = sanitizeSafeUrl(siteSettings.instagramUrl);
  const waDisplay = getWhatsAppDisplayNumber(siteSettings.whatsapp);
  const waHref = buildWhatsAppChatUrl(
    siteSettings.whatsapp,
    'Hello BITE LAB! I would like to inquire about your menu.',
  );

  return (
    <footer className="bg-[#101010] text-[#FFF0DC]/80 border-t border-[#393331]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-28 sm:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="group inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4B16] rounded-md"
              aria-label="BITE LAB Home"
            >
              <BrandMark logoUrl={siteSettings.logoUrl} size="lg" />
            </a>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
              Taste the Happiness
            </p>
            <p className="text-sm text-[#FFF0DC]/70 leading-relaxed max-w-xs">
              Fresh Bites. Bold Flavours. Pure Happiness. Fired fresh to order across Pakistan.
            </p>
            {safeInstagramUrl ? (
              <a
                href={safeInstagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-sm font-medium text-[#FFB000] hover:text-[#FF4B16] transition-colors"
              >
                Follow on Instagram
              </a>
            ) : (
              <p className="text-xs text-neutral-500">
                Social links can be added by the owner in Admin.
              </p>
            )}
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/');
                  }}
                  className="hover:text-[#FFB000] transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="/menu"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/menu');
                  }}
                  className="hover:text-[#FFB000] transition-colors"
                >
                  Full Menu
                </a>
              </li>
              <li>
                <a
                  href="/offers"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/offers');
                  }}
                  className="hover:text-[#FFB000] transition-colors"
                >
                  Special Offers &amp; Deals
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/about');
                  }}
                  className="hover:text-[#FFB000] transition-colors"
                >
                  About Us
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/contact');
                  }}
                  className="hover:text-[#FFB000] transition-colors"
                >
                  Contact &amp; Order Online
                </a>
              </li>
              <li>
                <a
                  href="/faq"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/faq');
                  }}
                  className="hover:text-[#FFB000] transition-colors"
                >
                  FAQ &amp; Policies
                </a>
              </li>
              {user && (
                <li>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="text-left hover:text-[#FFB000] transition-colors cursor-pointer"
                  >
                    Sign Out ({user.displayName || user.email})
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Kitchen Details
            </h3>
            <ul className="space-y-3 text-sm text-[#FFF0DC]/70">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {siteSettings.address
                    ? `${siteSettings.address}, ${siteSettings.city}`
                    : 'Branch address — editable by owner in Admin'}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{siteSettings.openingHours}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {siteSettings.phone || waDisplay}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0 mt-0.5" />
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#25D366] hover:underline font-medium"
                >
                  WhatsApp: {waDisplay}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#393331] flex flex-col sm:flex-row items-center justify-between gap-4 sm:pr-20 text-xs text-neutral-400">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} BITE LAB – Taste the Happiness. Prices in PKR.
          </p>
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              navigate('/admin');
            }}
            className="relative z-20 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-[#393331] bg-[#1B1716] text-xs font-semibold text-[#FFF0DC]/85 hover:text-white hover:border-[#FF4B16] transition-colors shrink-0 whitespace-nowrap touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4B16]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF4B16] shrink-0" aria-hidden="true" />
            <span>{isAdmin ? 'Admin Dashboard' : 'Admin Panel'}</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
