import React from 'react';
import { CheckCircle2, Flame, Leaf, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GENERATED_IMAGES } from '../data/defaults';

export function AboutPage() {
  const { siteSettings, navigate } = useApp();

  return (
    <div className="bg-[#101010] text-white">
      <section className="smoke-atmosphere border-b border-[#393331] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
              About BITE LAB – Taste the Happiness
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-balance text-white">
              Hot Smoke, Bold Spice &amp; Kitchen Discipline
            </h1>
            <p className="text-base text-[#FFF0DC]/85 leading-relaxed">
              {siteSettings.aboutIntro}
            </p>
            {siteSettings.isPlaceholderConfig && (
              <p className="text-xs text-[#FFB000]">
                Note: Placeholder copy is shown below until updated by the restaurant owner in Admin.
              </p>
            )}
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#393331]">
              <img
                src={GENERATED_IMAGES.kitchenCraft}
                alt="Chefs cooking fresh fast food inside the BITE LAB kitchen"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-[#1B1716] rounded-2xl border border-[#393331] p-8 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">
              Our Brand Story
            </h2>
            <p className="text-sm sm:text-base text-[#FFF0DC]/80 leading-relaxed whitespace-pre-line">
              {siteSettings.aboutStory}
            </p>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#1B1716] rounded-2xl border border-[#393331] p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-white">
                Our Mission
              </h3>
              <p className="text-sm text-[#FFF0DC]/80 leading-relaxed">
                {siteSettings.aboutMission}
              </p>
            </div>
            <div className="bg-[#1B1716] rounded-2xl border border-[#393331] p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-white">
                Our Vision
              </h3>
              <p className="text-sm text-[#FFF0DC]/80 leading-relaxed">
                {siteSettings.aboutVision}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] lg:h-full rounded-2xl overflow-hidden border border-[#393331]">
              <img
                src={GENERATED_IMAGES.smashBurger}
                alt="Freshly seared burger with melted cheddar and crisp produce"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#1B1716] rounded-2xl border border-[#393331] p-8 flex flex-col justify-between space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
                Kitchen Standards
              </p>
              <h2 className="font-display text-2xl font-bold text-white mt-1">
                Food Quality &amp; Fresh Ingredients
              </h2>
              <p className="text-sm sm:text-base text-[#FFF0DC]/80 leading-relaxed mt-3">
                {siteSettings.aboutQuality}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#393331]">
              <div className="flex items-start gap-3">
                <Leaf className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Daily Prep &amp; Fresh Produce
                  </h3>
                  <p className="text-xs text-[#FFF0DC]/70 mt-1">
                    Vegetables, slaw, and house sauces are prepared fresh for daily service.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Flame className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Cooked Upon Order
                  </h3>
                  <p className="text-xs text-[#FFF0DC]/70 mt-1">
                    Burgers, zinger fillets, and pizzas go onto the grill or oven when ordered.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Clean Packaging
                  </h3>
                  <p className="text-xs text-[#FFF0DC]/70 mt-1">
                    Sealed delivery packaging keeps crisp items crunchy and hot items warm.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#FF4B16] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Customer Satisfaction
                  </h3>
                  <p className="text-xs text-[#FFF0DC]/70 mt-1">
                    Clear order tracking, transparent PKR pricing, and responsive support.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="ember-cta px-5 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors cursor-pointer"
              >
                Explore the Menu
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-5 py-2.5 rounded-lg border border-[#393331] text-[#FFF0DC] text-sm font-semibold hover:border-[#FFB000] hover:text-white transition-colors cursor-pointer"
              >
                Contact &amp; Order Online
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
