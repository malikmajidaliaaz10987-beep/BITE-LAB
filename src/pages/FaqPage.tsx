import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FAQ_SECTIONS, FaqSection } from '../types';
import { WhatsAppIcon } from '../components/WhatsAppFloatingButton';
import { buildWhatsAppChatUrl } from '../lib/whatsapp';

export function FaqPage() {
  const { faqs, usingPlaceholderFaqs, siteSettings, navigate } = useApp();
  const [sectionFilter, setSectionFilter] = useState<FaqSection | 'All'>('All');
  const [openId, setOpenId] = useState<string | null>(null);

  const visibleFaqs = useMemo(() => {
    return faqs.filter((item) =>
      sectionFilter === 'All' ? true : item.section === sectionFilter,
    );
  }, [faqs, sectionFilter]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 text-white">
      <div className="border-b border-[#393331] pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
          FAQ &amp; Customer Support
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-1">
          Ordering, Delivery &amp; Policy Guide
        </h1>
        <p className="text-sm text-[#FFF0DC]/75 mt-2">
          All restaurant FAQs and policies below are managed directly by the BITE LAB administrator.
        </p>
      </div>

      {usingPlaceholderFaqs && (
        <div className="rounded-xl bg-[#1B1716] border border-[#B51E18]/60 px-4 py-3 text-xs sm:text-sm text-[#FFF0DC]">
          Showing editable default FAQs. The owner can edit, add, or remove any FAQ entry or policy in Admin &gt; Website Management.
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSectionFilter('All')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            sectionFilter === 'All'
              ? 'bg-[#FFB000] text-[#101010]'
              : 'bg-[#1B1716] border border-[#393331] text-[#FFF0DC]/80 hover:border-[#FF4B16]/70'
          }`}
        >
          All Topics
        </button>
        {FAQ_SECTIONS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSectionFilter(sec)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sectionFilter === sec
                ? 'bg-[#FF4B16] text-white'
                : 'bg-[#1B1716] border border-[#393331] text-[#FFF0DC]/80 hover:border-[#FF4B16]/70'
            }`}
          >
            {sec}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visibleFaqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div
              key={faq.id}
              className="bg-[#1B1716] rounded-xl border border-[#393331] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                aria-expanded={isOpen}
                className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[#393331]/25 transition-colors"
              >
                <div>
                  <span className="text-xs font-medium text-[#FFB000] block mb-0.5">
                    {faq.section}
                  </span>
                  <span className="font-display text-base font-semibold text-white">
                    {faq.question}
                  </span>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#FFF0DC]/70 shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#FFF0DC]/70 shrink-0" />
                )}
              </button>
              {isOpen && (
                <div className="px-6 pb-5 pt-2 text-sm text-[#FFF0DC]/80 leading-relaxed border-t border-[#393331]">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#1B1716] rounded-2xl border border-[#393331] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-white">
            Delivery Policy
          </h2>
          <p className="text-sm text-[#FFF0DC]/80 leading-relaxed whitespace-pre-line">
            {siteSettings.deliveryPolicy}
          </p>
        </div>
        <div className="bg-[#1B1716] rounded-2xl border border-[#393331] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-white">
            Cancellation Policy
          </h2>
          <p className="text-sm text-[#FFF0DC]/80 leading-relaxed whitespace-pre-line">
            {siteSettings.cancellationPolicy}
          </p>
        </div>
      </div>

      <div className="bg-[#1B1716] border border-[#393331] text-white rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">
            Need help with an active order?
          </h2>
          <p className="text-sm text-[#FFF0DC]/75 mt-1">
            {siteSettings.phone
              ? `Call us at ${siteSettings.phone} or check your live order status online.`
              : 'View your live order status or reach out through Contact & Order Online.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <a
            href={buildWhatsAppChatUrl(
              siteSettings.whatsapp,
              'Hello BITE LAB! I need help with an order.',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-lg bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1EBE5D] transition-colors whitespace-nowrap inline-flex items-center gap-2"
          >
            <WhatsAppIcon className="w-4 h-4 shrink-0" />
            <span>Chat on WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="ember-cta px-5 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors whitespace-nowrap cursor-pointer"
          >
            Contact &amp; Orders
          </button>
        </div>
      </div>
    </div>
  );
}
