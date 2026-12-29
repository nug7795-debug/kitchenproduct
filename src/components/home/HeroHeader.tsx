'use client';

import * as React from 'react';
import type { StorefrontCategory } from '../../lib/storefront-server';

interface HeroHeaderProps {
  category?: StorefrontCategory | null;
}

const OFFER_HERO_COPY: Record<string, { badge: string; title: string; subtitle: string; gradient: string }> = {
  travel: {
    badge: 'TRAVEL IN STYLE • UP TO 90% OFF',
    title: 'Luggage, Trolley Bags & Cabin Pro',
    subtitle: 'Rideable smart luggage, hard-shell trolleys & 3-piece travel sets',
    gradient: 'from-[#1a3a8f] via-[#2874f0] to-[#0f62fe]',
  },
  kitchen: {
    badge: 'KITCHEN & DINING SALE • UP TO 90% OFF',
    title: 'Cookware, Kettles & Pressure Cookers',
    subtitle: 'Everyday kitchen essentials & induction-safe cookware sets',
    gradient: 'from-[#b45309] via-[#ea580c] to-[#f59e0b]',
  },
};

const HOME_BANNERS = [
  { src: '/banners/bbd_home_3.webp', alt: 'Big Billion Days Sale is Now Live - Up to 80% OFF' },
  { src: '/banners/bbd_home_1.webp', alt: 'The Big Billion Days - India\'s Biggest Shopping Sale' },
  { src: '/banners/bbd_home_2.webp', alt: 'Big Billion Sale Started Now - Shop your essentials now' },
  {
    src: '/banners/maha_home_sale_banner.webp',
    alt: 'Big Sale across Travel, Electronics, Kitchen & Home - Up to 90% OFF',
  },
];

const HomeBannerCarousel = () => {
  const [current, setCurrent] = React.useState(0);
  const touchStartX = React.useRef<number | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setCurrent((prev) => (prev + 1) % HOME_BANNERS.length);
    }, 4000);
    return () => clearTimeout(timer);
  }, [current]);

  const go = (dir: number) =>
    setCurrent((prev) => (prev + dir + HOME_BANNERS.length) % HOME_BANNERS.length);

  return (
    <div>
      <div
        className="relative rounded-[10px] overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.1)] bg-white aspect-[1280/700]"
        onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchStartX.current = null;
        }}
      >
        <div
          className="flex h-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {HOME_BANNERS.map((banner, i) => (
            <img
              key={banner.src}
              src={banner.src}
              alt={banner.alt}
              width={1280}
              height={700}
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={i === 0 ? 'high' : 'auto'}
              draggable={false}
              className="w-full h-full flex-shrink-0 object-cover block select-none pointer-events-none"
            />
          ))}
        </div>
      </div>
      <div className="flex justify-center items-center mt-2 gap-1.5">
        {HOME_BANNERS.map((banner, i) => (
          <button
            key={banner.src}
            type="button"
            aria-label={`Go to banner ${i + 1}`}
            onClick={() => setCurrent(i)}
            className={`transition-all duration-300 rounded-full cursor-pointer ${
              current === i ? 'w-5 h-1.5 bg-[#2874f0]' : 'w-1.5 h-1.5 bg-[#cbd5e1]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export const HeroHeader = ({ category }: HeroHeaderProps) => {
  const slug = category?.slug?.toLowerCase() || '';
  const offerCopy = category
    ? OFFER_HERO_COPY[slug] || {
        badge: `${category.name.toUpperCase()} DEALS • UP TO 90% OFF`,
        title: `${category.name} Collection`,
        subtitle: `Exclusive offers on ${category.name} products with fast delivery`,
        gradient: 'from-[#1f3fb8] via-[#2874f0] to-[#1d4ed8]',
      }
    : null;

  return (
    <div className="w-full bg-white pb-0 select-none font-sans max-w-[520px] mx-auto">
      {/* Top Header (Exact cropped Flipkart festive party header + rising balloons) */}
      <div className="relative top-image-full w-full max-w-[520px] mx-auto p-0 leading-none bg-white overflow-hidden">
        <img
          id="topImage"
          src="/banners/home_top_header_party.png?v=2"
          alt="Header"
          width={576}
          height={374}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          draggable={false}
          className="w-full h-auto block select-none pointer-events-none"
        />

        {/* Foreground UI Cutout (cards, location pill, search bar, category icons) above balloons */}
        <img
          src="/banners/home_top_header_party_fg.png"
          alt=""
          aria-hidden="true"
          width={576}
          height={374}
          loading="eager"
          decoding="async"
          draggable={false}
          className="absolute inset-0 z-20 w-full h-full block select-none pointer-events-none"
        />

        {/* Clean location text inside translucent location pill */}
        <span
          aria-hidden="true"
          className="absolute z-30 left-[11%] right-[35%] top-[34.2%] text-[10.5px] leading-none truncate pointer-events-none"
        >
          <strong className="font-bold text-[#111827]">Location not set</strong>{' '}
          <span className="font-semibold text-[#1d4ed8]">Select delivery location</span>
        </span>

        {/* Clean placeholder inside white search bar */}
        <span
          aria-hidden="true"
          className="absolute z-30 left-[17%] top-[55.5%] text-[13px] font-normal text-[#6b7280] pointer-events-none"
        >
          Search for Products
        </span>

        {/* Rising Party Balloons Animation Overlay (behind foreground cards, search bar & icons) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 520 260"
          preserveAspectRatio="none"
          className="absolute inset-0 z-10 w-full h-full pointer-events-none"
        >
          <g className="balloon-rise-1">
            <path d="M78 44 Q72 54 81 62 Q86 68 77 76" stroke="#9d174d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <ellipse cx="78" cy="22" rx="18" ry="22" fill="#fde047" stroke="#ca8a04" strokeWidth="1.4" />
            <ellipse cx="72" cy="14" rx="4" ry="7" fill="#fef9c3" opacity="0.7" transform="rotate(-18 72 14)" />
            <polygon points="78,-12 69,3 87,3" fill="#ec4899" stroke="#9d174d" strokeWidth="1.2" />
            <line x1="73" y1="-3" x2="83" y2="-3" stroke="#fde047" strokeWidth="2" />
            <circle cx="78" cy="-12" r="2.2" fill="#fde047" />
            <circle cx="72" cy="20" r="1.8" fill="#111827" />
            <circle cx="84" cy="20" r="1.8" fill="#111827" />
            <path d="M72 26 Q78 32 84 26" stroke="#111827" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>

          <g className="balloon-rise-2">
            <path d="M148 48 Q155 58 144 68 Q139 74 150 82" stroke="#9d174d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <ellipse cx="148" cy="22" rx="22" ry="26" fill="#f9a8d4" stroke="#db2777" strokeWidth="1.5" />
            <ellipse cx="140" cy="11" rx="5" ry="9" fill="#ffffff" opacity="0.55" transform="rotate(-20 140 11)" />
            <polygon points="145,48 151,48 148,52" fill="#db2777" />
          </g>

          <g className="balloon-rise-3">
            <path d="M258 44 Q265 54 255 64 Q250 70 260 78" stroke="#9d174d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <ellipse cx="258" cy="22" rx="18" ry="22" fill="#fde047" stroke="#ca8a04" strokeWidth="1.4" />
            <ellipse cx="252" cy="14" rx="4" ry="7" fill="#fef9c3" opacity="0.7" transform="rotate(-18 252 14)" />
            <polygon points="258,-12 249,3 267,3" fill="#f43f5e" stroke="#9f1239" strokeWidth="1.2" />
            <line x1="253" y1="-3" x2="263" y2="-3" stroke="#fde047" strokeWidth="2" />
            <circle cx="258" cy="-12" r="2.2" fill="#38bdf8" />
            <circle cx="252" cy="20" r="1.8" fill="#111827" />
            <circle cx="264" cy="20" r="1.8" fill="#111827" />
            <path d="M252 26 Q258 32 264 26" stroke="#111827" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>

          <g className="balloon-rise-4">
            <path d="M382 45 Q375 55 386 64 Q392 70 380 78" stroke="#0369a1" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <ellipse cx="382" cy="22" rx="19" ry="23" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.5" />
            <ellipse cx="375" cy="12" rx="4.5" ry="8" fill="#e0f2fe" opacity="0.7" transform="rotate(-18 375 12)" />
            <polygon points="379,45 385,45 382,49" fill="#0284c7" />
          </g>

          <g className="balloon-rise-5">
            <path d="M442 38 Q438 46 445 52" stroke="#0369a1" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            <ellipse cx="442" cy="24" rx="13" ry="16" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.3" />
            <ellipse cx="438" cy="17" rx="3" ry="5" fill="#e0f2fe" opacity="0.7" transform="rotate(-18 438 17)" />
          </g>
        </svg>
      </div>

      {/* Hero Promo Banner */}
      <div className="fk-banner-carousel max-w-[520px] mx-auto mt-[8px] px-[10px] pb-[4px] bg-white">
        {offerCopy ? (
          <div
            className={`rounded-[10px] overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.12)] bg-gradient-to-r ${offerCopy.gradient} text-white px-4 py-5`}
          >
            <span className="inline-block text-[10px] font-extrabold tracking-wider uppercase bg-white/20 backdrop-blur-xs px-2.5 py-0.5 rounded-full mb-2">
              {offerCopy.badge}
            </span>
            <h1 className="text-[19px] font-extrabold leading-tight tracking-tight">
              {offerCopy.title}
            </h1>
            <p className="text-[12px] text-white/90 mt-1 font-medium">
              {offerCopy.subtitle}
            </p>
          </div>
        ) : (
          <HomeBannerCarousel />
        )}
      </div>
    </div>
  );
};
