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

const TOP_STRIP_CATEGORIES = [
  { key: 'foryou', label: 'For You', active: true },
  { key: 'fashion', label: 'Fashion', active: false },
  { key: 'mobiles', label: 'Mobiles', active: false },
  { key: 'electronics', label: 'Electron...', active: false },
  { key: 'beauty', label: 'Beauty', active: false },
  { key: 'home', label: 'Home', active: false },
  { key: 'appliances', label: 'Appli', active: false },
];

const CategoryStripIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'foryou':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
          <path d="M7 9.5h14l1.2 12.5a2 2 0 0 1-2 2.2H7.8a2 2 0 0 1-2-2.2L7 9.5z" fill="#ffffff" stroke="#111827" strokeWidth="1.6" />
          <path d="M10.5 9.5a3.5 3.5 0 0 1 7 0" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M10.5 14a3.5 3.5 0 0 0 7 0" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'fashion':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
          <path d="M10.5 5.5 7 7.5 4.5 11l3 2 1.5-2V22h10V11l1.5 2 3-2L21 7.5l-3.5-2a3.5 3.5 0 0 1-7 0z" fill="#ffffff" stroke="#111827" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 17.5h10V22H9z" fill="#f43f8e" opacity="0.85" />
        </svg>
      );
    case 'mobiles':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
          <rect x="8" y="3.5" width="12" height="21" rx="2.5" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
          <rect x="10" y="6.5" width="8" height="13" rx="1" fill="#f43f8e" opacity="0.75" />
          <circle cx="14" cy="21.8" r="1" fill="#111827" />
        </svg>
      );
    case 'electronics':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
          <rect x="5" y="6" width="18" height="12" rx="1.8" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
          <rect x="7" y="8" width="14" height="8" rx="0.8" fill="#f43f8e" opacity="0.75" />
          <path d="M3 20.5h22l-1.2 2H4.2L3 20.5z" fill="#e5e7eb" stroke="#111827" strokeWidth="1.3" />
        </svg>
      );
    case 'beauty':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
          <rect x="10" y="14" width="8" height="9.5" rx="1.2" fill="#facc15" stroke="#111827" strokeWidth="1.5" />
          <path d="M11.5 14v-3.5h5V14" fill="#ffffff" stroke="#111827" strokeWidth="1.4" />
          <path d="M12.2 10.5V5.5l3.6-1.8v6.8" fill="#ec4899" stroke="#111827" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'home':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
          <path d="M9.5 6h9l2.5 7.5H7L9.5 6z" fill="#f43f8e" opacity="0.85" stroke="#111827" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="14" y1="13.5" x2="14" y2="22" stroke="#111827" strokeWidth="1.8" />
          <path d="M10 22h8" stroke="#111827" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
          <rect x="4" y="6.5" width="20" height="13" rx="1.8" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
          <rect x="6" y="8.5" width="16" height="9" rx="0.8" fill="#f43f8e" opacity="0.7" />
          <path d="M10 22.5h8" stroke="#111827" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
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
      {/* Top Header with Festive Pink/Magenta Party Background */}
      <div
        id="topImage"
        className="relative w-full max-w-[520px] mx-auto overflow-hidden"
        style={{
          background:
            'linear-gradient(180deg, #db1268 0%, #f13b8b 36%, #fb6fa8 64%, #fbcfe8 82%, #ffffff 95%)',
        }}
      >
        {/* Festive Party Confetti & Bokeh Overlay */}
        <svg
          aria-hidden="true"
          viewBox="0 0 520 260"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <radialGradient id="partyGlowL" cx="15%" cy="15%" r="45%">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="partyGlowR" cx="85%" cy="20%" r="45%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="520" height="260" fill="url(#partyGlowL)" />
          <rect width="520" height="260" fill="url(#partyGlowR)" />
          {/* Bokeh circles & confetti */}
          <circle cx="48" cy="36" r="24" fill="#ffffff" fillOpacity="0.14" />
          <circle cx="196" cy="22" r="18" fill="#fde047" fillOpacity="0.2" />
          <circle cx="330" cy="44" r="28" fill="#ffffff" fillOpacity="0.14" />
          <circle cx="468" cy="30" r="22" fill="#38bdf8" fillOpacity="0.18" />
          <rect x="78" y="88" width="9" height="4" rx="2" transform="rotate(-24 78 88)" fill="#fde047" fillOpacity="0.7" />
          <rect x="262" y="76" width="10" height="4" rx="2" transform="rotate(32 262 76)" fill="#38bdf8" fillOpacity="0.7" />
          <rect x="372" y="82" width="8" height="4" rx="2" transform="rotate(-18 372 82)" fill="#ffffff" fillOpacity="0.75" />
          <rect x="442" y="106" width="9" height="4" rx="2" transform="rotate(22 442 106)" fill="#fde047" fillOpacity="0.75" />

          {/* Balloon 1: Yellow smiley balloon with party hat under Flipkart card */}
          <g className="balloon-float-slow" style={{ transformOrigin: '88px 82px' }}>
            <path d="M88 104 Q82 114 91 122 Q96 128 87 136" stroke="#9d174d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <ellipse cx="88" cy="82" rx="18" ry="22" fill="#fde047" stroke="#ca8a04" strokeWidth="1.4" />
            <ellipse cx="82" cy="74" rx="4" ry="7" fill="#fef9c3" opacity="0.7" transform="rotate(-18 82 74)" />
            {/* Party hat */}
            <polygon points="88,48 79,63 97,63" fill="#ec4899" stroke="#9d174d" strokeWidth="1.2" />
            <line x1="83" y1="57" x2="93" y2="57" stroke="#fde047" strokeWidth="2" />
            <circle cx="88" cy="48" r="2.2" fill="#fde047" />
            {/* Smiley face */}
            <circle cx="82" cy="80" r="1.8" fill="#111827" />
            <circle cx="94" cy="80" r="1.8" fill="#111827" />
            <path d="M82 86 Q88 92 94 86" stroke="#111827" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>

          {/* Balloon 2: Big glossy pink balloon between Flipkart & Value 365 */}
          <g className="balloon-float-med" style={{ transformOrigin: '140px 92px' }}>
            <path d="M140 118 Q147 128 136 138 Q131 144 142 152" stroke="#9d174d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <ellipse cx="140" cy="92" rx="22" ry="26" fill="#f9a8d4" stroke="#db2777" strokeWidth="1.5" />
            <ellipse cx="132" cy="81" rx="5" ry="9" fill="#ffffff" opacity="0.55" transform="rotate(-20 132 81)" />
            <polygon points="137,118 143,118 140,122" fill="#db2777" />
          </g>

          {/* Balloon 3: Yellow smiley balloon with party hat between Value 365 & Travel */}
          <g className="balloon-float-fast" style={{ transformOrigin: '258px 66px' }}>
            <path d="M258 88 Q265 98 255 108 Q250 114 260 122" stroke="#9d174d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <ellipse cx="258" cy="66" rx="18" ry="22" fill="#fde047" stroke="#ca8a04" strokeWidth="1.4" />
            <ellipse cx="252" cy="58" rx="4" ry="7" fill="#fef9c3" opacity="0.7" transform="rotate(-18 252 58)" />
            {/* Party hat */}
            <polygon points="258,32 249,47 267,47" fill="#f43f5e" stroke="#9f1239" strokeWidth="1.2" />
            <line x1="253" y1="41" x2="263" y2="41" stroke="#fde047" strokeWidth="2" />
            <circle cx="258" cy="32" r="2.2" fill="#38bdf8" />
            {/* Smiley face */}
            <circle cx="252" cy="64" r="1.8" fill="#111827" />
            <circle cx="264" cy="64" r="1.8" fill="#111827" />
            <path d="M252 70 Q258 76 264 70" stroke="#111827" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>

          {/* Balloon 4: Cyan/blue glossy balloon near Grocery & location bar */}
          <g className="balloon-float-slow" style={{ transformOrigin: '382px 94px' }}>
            <path d="M382 117 Q375 127 386 136 Q392 142 380 150" stroke="#0369a1" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <ellipse cx="382" cy="94" rx="19" ry="23" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.5" />
            <ellipse cx="375" cy="84" rx="4.5" ry="8" fill="#e0f2fe" opacity="0.7" transform="rotate(-18 375 84)" />
            <polygon points="379,117 385,117 382,121" fill="#0284c7" />
          </g>

          {/* Balloon 5: Small blue balloon floating near Home category */}
          <g className="balloon-float-med" style={{ transformOrigin: '412px 194px' }}>
            <path d="M412 208 Q408 216 415 222" stroke="#0369a1" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            <ellipse cx="412" cy="194" rx="12" ry="14" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.3" />
            <ellipse cx="408" cy="188" rx="3" ry="5" fill="#e0f2fe" opacity="0.7" transform="rotate(-18 408 188)" />
          </g>
        </svg>

        {/* Row 1: 4 Service Cards */}
        <div className="relative z-10 grid grid-cols-4 gap-2 px-3 pt-2.5">
          <div className="bg-[#ffe500] rounded-[11px] py-1.5 px-1 flex flex-col items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.12)]">
            <svg viewBox="0 0 28 24" className="w-6 h-5" fill="none">
              <path
                d="M17.5 3.5c-2.8 0-4.4 1.6-4.9 4.5l-.4 2.2H9.5l-.5 2.7h2.7L10.3 21h3.3l1.4-8.1h2.9l.5-2.7h-2.9l.3-1.6c.2-1.1.8-1.6 1.9-1.6h1.3l.6-3.3c-.6-.1-1.3-.2-2.1-.2z"
                fill="#1d4ed8"
              />
              <path d="M5 10.6h4.2l-.4 1.6H4.6zM4 13.5h4.2l-.4 1.5H3.6z" fill="#1d4ed8" opacity="0.85" />
            </svg>
            <span className="text-[11px] font-extrabold italic text-[#111827] leading-tight mt-0.5">
              Flipkart
            </span>
          </div>

          <div className="bg-white rounded-[11px] py-1.5 px-1 flex flex-col items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
            <svg viewBox="0 0 28 24" className="w-6 h-5" fill="none">
              <path d="M6 12.5 13.5 5h6.5v6.5L12.5 19a1.8 1.8 0 0 1-2.6 0L6 15.1a1.8 1.8 0 0 1 0-2.6z" fill="#ef4444" />
              <circle cx="17" cy="8" r="1.3" fill="#ffffff" />
              <circle cx="17.5" cy="15.5" r="4.2" fill="#facc15" />
              <text x="17.5" y="17.5" fontSize="6" fontWeight="800" fill="#92400e" textAnchor="middle">₹</text>
            </svg>
            <span className="text-[10.5px] font-bold text-[#111827] leading-tight mt-0.5 whitespace-nowrap">
              Value 365
            </span>
          </div>

          <div className="bg-white rounded-[11px] py-1.5 px-1 flex flex-col items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
            <svg viewBox="0 0 28 24" className="w-6 h-5" fill="none">
              <path
                d="M14 3.5c.8 0 1.4.7 1.4 1.6v4.6l6.2 3.8v2.1l-6.2-2v4.3l1.9 1.4v1.6l-3.3-.9-3.3.9v-1.6l1.9-1.4v-4.3l-6.2 2v-2.1l6.2-3.8V5.1c0-.9.6-1.6 1.4-1.6z"
                fill="#f97316"
              />
            </svg>
            <span className="text-[10.5px] font-bold text-[#111827] leading-tight mt-0.5">
              Travel
            </span>
          </div>

          <div className="bg-white rounded-[11px] py-1.5 px-1 flex flex-col items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
            <svg viewBox="0 0 28 24" className="w-6 h-5" fill="none">
              <rect x="7.5" y="9" width="13" height="10.5" rx="1.8" fill="#facc15" />
              <rect x="11" y="5" width="4.5" height="6" rx="1" fill="#ec4899" />
              <rect x="15.8" y="6.5" width="3.8" height="4.5" rx="0.8" fill="#3b82f6" />
              <circle cx="10.5" cy="14" r="2.2" fill="#22c55e" />
            </svg>
            <span className="text-[10.5px] font-bold text-[#111827] leading-tight mt-0.5">
              Grocery
            </span>
          </div>
        </div>

        {/* Row 2: Location Pill & Coins */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-3 mt-2">
          <div className="flex items-center gap-1.5 bg-white/50 backdrop-blur-xs rounded-full px-2.5 py-1 flex-1 min-w-0">
            <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="#111827">
              <path
                fillRule="evenodd"
                d="M10 2a5.5 5.5 0 0 0-5.5 5.5c0 4.05 5.5 10.5 5.5 10.5s5.5-6.45 5.5-10.5A5.5 5.5 0 0 0 10 2zm0 7.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-[11px] font-semibold text-[#111827] truncate">
              Location not set • Select delivery location
            </span>
            <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0 text-[#111827]" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M7.5 5.5 12 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="bg-white/85 rounded-lg p-1 shadow-xs">
              <svg viewBox="0 0 20 20" className="w-4 h-4" fill="#9333ea">
                <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h11A1.5 1.5 0 0 1 17 6.5v2a1.5 1.5 0 0 0 0 3v2a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 13.5v-2a1.5 1.5 0 0 0 0-3v-2z" />
              </svg>
            </div>
            <div className="bg-[#fef3c7]/95 rounded-full px-2 py-0.5 flex items-center gap-1 shadow-xs">
              <span className="w-3.5 h-3.5 rounded-full bg-[#f59e0b] text-white text-[9px] font-black flex items-center justify-center">
                ⚡
              </span>
              <span className="text-[11px] font-extrabold text-[#111827]">0</span>
            </div>
          </div>
        </div>

        {/* Row 3: Search Bar + QR Icon */}
        <div className="relative z-10 flex items-center gap-2 px-3 mt-2">
          <div className="bg-white rounded-[12px] border-[1.5px] border-[#3b82f6] px-3 py-2 flex items-center gap-2 flex-1 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
            <svg viewBox="0 0 20 20" className="w-4 h-4 text-[#4b5563] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 3.5 3.5" strokeLinecap="round" />
            </svg>
            <span className="text-[12.5px] text-[#6b7280] flex-1 truncate">
              Search for Products
            </span>
            <svg viewBox="0 0 20 20" className="w-4 h-4 text-[#6b7280] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="7.5" y="2.5" width="5" height="9" rx="2.5" />
              <path d="M5 9.5a5 5 0 0 0 10 0M10 14.5v3" strokeLinecap="round" />
            </svg>
          </div>
          <div className="w-8 h-8 rounded-lg bg-white/35 flex items-center justify-center shrink-0 text-[#4c1d95]">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" strokeLinecap="round" />
              <rect x="8" y="8" width="3" height="3" fill="currentColor" />
              <rect x="13" y="8" width="3" height="3" fill="currentColor" />
              <rect x="8" y="13" width="3" height="3" fill="currentColor" />
              <rect x="13" y="13" width="3" height="3" fill="currentColor" />
            </svg>
          </div>
        </div>

        {/* Row 4: Category Strip fading onto white */}
        <div className="relative z-10 flex items-end justify-between gap-1 px-2.5 pt-2.5 pb-1.5 overflow-x-auto no-scrollbar">
          {TOP_STRIP_CATEGORIES.map((item) => (
            <div
              key={item.key}
              className="flex flex-col items-center shrink-0 min-w-[54px]"
            >
              <div
                className={`w-10 h-9 rounded-[10px] flex items-center justify-center ${
                  item.active
                    ? 'bg-[#e8f1ff]/95 border border-[#bfdbfe] shadow-xs'
                    : 'bg-white/60'
                }`}
              >
                <CategoryStripIcon type={item.key} />
              </div>
              <span
                className={`text-[10.5px] mt-1 leading-tight pb-1 ${
                  item.active
                    ? 'font-bold text-[#111827] border-b-[2.5px] border-[#2874f0]'
                    : 'font-medium text-[#1f2937]'
                }`}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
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
