'use client';

import * as React from 'react';
import { Search } from 'lucide-react';

const HERO_BANNER = { src: '/banners/home_banner_3.jpg', alt: 'Big Billion Sale Is Live' };

const CATEGORIES = [
  { name: 'Mobiles', img: '/cat_mobiles.jpg' },
  { name: 'Electronics', img: '/cat_electronics.jpg' },
  { name: 'Appliances', img: '/cat_appliances.png' },
  { name: 'Furniture', img: '/cat_furniture.jpg' },
  { name: 'Grocery', img: '/cat_grocery.png' }
];

const TopStripForYouIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 7.5h12l1 11.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2l1-11.5z" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.5" />
    <path d="M9 7.5a3 3 0 0 1 6 0" stroke="#1d4ed8" strokeWidth="1.6" />
    <path d="M9.5 11.5a2.5 2.5 0 0 0 5 0" stroke="#ffffff" strokeWidth="1.6" />
  </svg>
);

const TopStripFashionIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 4H8L4.5 7l2 3.5L9 9.5V20h6V9.5l2.5 1L19.5 7 16 4z" fill="#fb7185" stroke="#be123c" strokeWidth="1.5" />
    <path d="M9.5 4a2.5 2.5 0 0 0 5 0" fill="#fde047" stroke="#be123c" strokeWidth="1.4" />
  </svg>
);

const TopStripMobilesIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.3" fill="#0f172a" stroke="#0f172a" strokeWidth="1.3" />
    <rect x="8" y="4.5" width="8" height="12.5" rx="0.8" fill="#38bdf8" />
    <circle cx="12" cy="19.2" r="0.9" fill="#e2e8f0" />
  </svg>
);

const TopStripElectronicsIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="4.5" width="16" height="11" rx="1.6" fill="#4f46e5" stroke="#312e81" strokeWidth="1.4" />
    <rect x="5.8" y="6.3" width="12.4" height="7.4" rx="0.6" fill="#a5b4fc" />
    <path d="M2 17.8h20l-1 2.2H3l-1-2.2z" fill="#6366f1" stroke="#312e81" strokeWidth="1.3" />
  </svg>
);

const TopStripBeautyIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8" y="12" width="8" height="9" rx="1.2" fill="#f59e0b" stroke="#92400e" strokeWidth="1.4" />
    <path d="M9.5 12V8.5h5V12" fill="#fde68a" stroke="#92400e" strokeWidth="1.3" />
    <path d="M10.5 8.5V4.5l3-1.8v5.8" fill="#ec4899" stroke="#9d174d" strokeWidth="1.3" />
  </svg>
);

const TopStripHomeIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.5 4h7l2.2 6.5H6.3L8.5 4z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.4" />
    <line x1="12" y1="10.5" x2="12" y2="19" stroke="#78350f" strokeWidth="1.8" />
    <path d="M8.5 19h7" stroke="#78350f" strokeWidth="2" />
  </svg>
);

const TOP_STRIP_CATEGORIES = [
  { name: 'For You', icon: TopStripForYouIcon, tileBg: 'bg-gradient-to-br from-[#dbeafe] to-[#bfdbfe] border border-[#93c5fd]' },
  { name: 'Fashion', icon: TopStripFashionIcon, tileBg: 'bg-[#fff1f2] border border-[#fecdd3]' },
  { name: 'Mobiles', icon: TopStripMobilesIcon, tileBg: 'bg-[#f0f9ff] border border-[#bae6fd]' },
  { name: 'Electronics', icon: TopStripElectronicsIcon, tileBg: 'bg-[#eef2ff] border border-[#c7d2fe]' },
  { name: 'Beauty', icon: TopStripBeautyIcon, tileBg: 'bg-[#fdf2f8] border border-[#fbcfe8]' },
  { name: 'Home', icon: TopStripHomeIcon, tileBg: 'bg-[#fffbeb] border border-[#fde68a]' },
];

const FlipkartFIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 48 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="fkBlueGrad" x1="18" y1="4" x2="28" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#133BA6" />
        <stop offset="55%" stopColor="#1A48BA" />
        <stop offset="100%" stopColor="#11369A" />
      </linearGradient>
    </defs>
    {/* Speed streaks on left of crossbar + italic f */}
    <path
      d="M27.8 20.5H32.2C33.5 20.5 34.3 21.3 34.1 22.6L33.5 26.2C33.3 27.3 32.5 28 31.3 28H26.5L24.5 39.2C24.3 40.3 23.4 41 22.3 41H17.8C16.6 41 15.8 40.1 16 38.9L17.9 28H12.2L5.5 27.4C5.1 27.3 5.1 26.8 5.5 26.7L12.8 25.5L8.8 24.7C8.4 24.6 8.4 24.1 8.8 24L13.1 23.2L6.2 21.8C5.8 21.7 5.8 21.2 6.2 21.1L14.2 20.5H19.2L19.8 17.2C21.2 9.4 26.1 4.2 34.4 4.2C35.8 4.2 37.2 4.4 38.3 4.7C39.2 5 39.7 5.8 39.5 6.8L38.8 10.6C38.6 11.6 37.7 12.2 36.7 12C35.8 11.8 34.9 11.7 34.1 11.7C30.4 11.7 28.9 13.7 28.2 17.7L27.8 20.5Z"
      fill="url(#fkBlueGrad)"
    />
  </svg>
);

const TravelPlaneIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 56 46"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Under-wing flap track fairings */}
    <rect x="13" y="28.5" width="2.2" height="3.8" rx="1.1" transform="rotate(-10 13 28.5)" fill="#A53F2E" />
    <rect x="19" y="26.8" width="2.2" height="3.8" rx="1.1" transform="rotate(-10 19 26.8)" fill="#A53F2E" />
    <rect x="40.8" y="28.1" width="2.2" height="3.8" rx="1.1" transform="rotate(10 40.8 28.1)" fill="#A53F2E" />
    <rect x="34.8" y="26.4" width="2.2" height="3.8" rx="1.1" transform="rotate(10 34.8 26.4)" fill="#A53F2E" />

    {/* Main swept wings */}
    <path
      d="M24.6 14.5L4.5 27.6C3.9 28 3.6 28.7 3.8 29.4L4.3 31.2C4.5 31.9 5.2 32.3 5.9 32.1L25.2 26.1L24.6 14.5Z"
      fill="#EB5B3E"
    />
    <path
      d="M31.4 14.5L51.5 27.6C52.1 28 52.4 28.7 52.2 29.4L51.7 31.2C51.5 31.9 50.8 32.3 50.1 32.1L30.8 26.1L31.4 14.5Z"
      fill="#EB5B3E"
    />

    {/* Tail horizontal stabilizers */}
    <path
      d="M26.2 33.2L17.2 39.2C16.7 39.5 16.5 40.1 16.7 40.7L17.1 41.8C17.3 42.3 17.8 42.6 18.4 42.4L26.8 39.6L26.2 33.2Z"
      fill="#DF5236"
    />
    <path
      d="M29.8 33.2L38.8 39.2C39.3 39.5 39.5 40.1 39.3 40.7L38.9 41.8C38.7 42.3 38.2 42.6 37.6 42.4L29.2 39.6L29.8 33.2Z"
      fill="#DF5236"
    />

    {/* Central fuselage */}
    <path
      d="M28 3C30.4 3 31.8 6.8 31.8 11.5L31.3 31.5C31.2 36.2 29.8 42.2 28 43C26.2 42.2 24.8 36.2 24.7 31.5L24.2 11.5C24.2 6.8 25.6 3 28 3Z"
      fill="#FA8B74"
    />
    {/* Subtle center highlight on fuselage */}
    <path
      d="M28 5.2C29.1 5.2 29.9 8.2 29.9 12.2L29.6 30.8C29.5 34.4 28.8 39.2 28 40.4C27.2 39.2 26.5 34.4 26.4 30.8L26.1 12.2C26.1 8.2 26.9 5.2 28 5.2Z"
      fill="#FFA38E"
      opacity="0.55"
    />

    {/* Cockpit windshield */}
    <path
      d="M25.2 10.2C26.1 8.6 29.9 8.6 30.8 10.2"
      stroke="#A53F2E"
      strokeWidth="1.9"
      strokeLinecap="round"
    />

    {/* Vertical tail stabilizer fin */}
    <rect x="27.2" y="34.5" width="1.6" height="8.5" rx="0.8" fill="#C9452C" />
  </svg>
);

export const HeroHeader = () => {
  const scrollToProducts = () => {
    const el = document.getElementById('homeList') || document.getElementById('products-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="w-full bg-white pb-0 select-none font-sans max-w-[520px] mx-auto">
      {/* Top Header matching reference screenshot (Flipkart & Travel buttons + Search bar) */}
      <div
        className="w-full pt-[14px] pb-[12px] px-[20px] select-none"
        style={{
          background:
            'linear-gradient(180deg, #5EB0FA 0%, #8AC6FC 24%, #B8DDFE 56%, #D4EBFF 82%, #E3F2FF 100%)',
        }}
      >
        <div className="grid grid-cols-2 gap-[16px]">
          <button
            type="button"
            onClick={scrollToProducts}
            className="h-[52px] flex flex-col items-center justify-center pt-[3px] pb-[5px] px-3 rounded-[14px] bg-[#FFE51F] shadow-[0_2px_6px_rgba(0,0,0,0.06)] active:scale-[0.98] transition-transform cursor-pointer"
          >
            <FlipkartFIcon className="w-[26px] h-[24px] shrink-0" />
            <span className="mt-[1px] text-[13.5px] font-bold italic tracking-[-0.01em] text-[#1A1A1A] leading-none">
              Flpkart
            </span>
          </button>

          <button
            type="button"
            onClick={scrollToProducts}
            className="h-[52px] flex flex-col items-center justify-center pt-[3px] pb-[5px] px-3 rounded-[14px] bg-white shadow-[0_2px_6px_rgba(0,0,0,0.06)] active:scale-[0.98] transition-transform cursor-pointer"
          >
            <TravelPlaneIcon className="w-[29px] h-[24px] shrink-0" />
            <span className="mt-[1px] text-[13.5px] font-bold italic tracking-[-0.01em] text-[#1A1A1A] leading-none">
              Travel
            </span>
          </button>
        </div>

        {/* Search Bar */}
        <div
          className="mt-[12px] w-full h-[46px] flex items-center gap-2.5 px-3.5 rounded-[14px] bg-white border-[1.5px] border-[#66AEEB] text-left shadow-[0_1px_4px_rgba(0,0,0,0.03)] pointer-events-none select-none"
        >
          <Search className="w-[20px] h-[20px] text-[#35699E] stroke-[1.75] shrink-0" />
          <span className="text-[14.5px] text-[#4A4A4A] font-normal">Search for Products</span>
        </div>
      </div>

      {/* Top Category Strip (fixed, non-scrollable, non-clickable, 6th item half-visible) */}
      <div className="w-full bg-gradient-to-b from-[#f5f9ff] to-white border-b border-[#e5eef9] pl-1.5 pr-0 pt-2.5 pb-0 select-none pointer-events-none overflow-hidden">
        <div className="flex items-end flex-nowrap overflow-hidden">
          {TOP_STRIP_CATEGORIES.map((cat, idx) => {
            const isActive = idx === 0;
            const Icon = cat.icon;
            return (
              <div
                key={cat.name}
                className="flex flex-col items-center justify-end w-[18.4%] shrink-0"
              >
                <div
                  className={`w-[38px] h-[36px] flex items-center justify-center rounded-[12px] mb-1 shadow-2xs ${cat.tileBg}`}
                >
                  <Icon className="w-[22px] h-[22px]" />
                </div>
                <span
                  className={`text-[11px] leading-tight whitespace-nowrap tracking-[-0.01em] ${
                    isActive ? 'font-extrabold text-[#1d4ed8]' : 'font-semibold text-[#334155]'
                  }`}
                >
                  {cat.name}
                </span>
                <div
                  className={`h-[3px] w-[42px] mt-1.5 rounded-t-full ${
                    isActive ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6]' : 'bg-transparent'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Single Static Hero Banner */}
      <div
        className="fk-banner-carousel max-w-[520px] mx-auto pt-1.5 pb-2 px-2.5"
        style={{
          background:
            'linear-gradient(180deg, #E3F2FF 0%, #EEF7FF 38%, #FFFFFF 75%, #FFFFFF 100%)',
        }}
      >
        <div className="relative w-full rounded-[10px] overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.10)] bg-white aspect-[37/20]">
          <img
            src={HERO_BANNER.src}
            alt={HERO_BANNER.alt}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="w-full h-full object-cover select-none pointer-events-none"
          />
        </div>
      </div>

      {/* 5 Categories Grid matching goats-sale.com categories-container */}
      <div className="categories-container pt-1 px-1 pb-1.5 bg-white mt-1">
        <div className="categories-grid grid grid-cols-5 gap-1">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.name}
              onClick={scrollToProducts}
              className="category-item flex flex-col items-center justify-center text-center cursor-pointer group select-none"
            >
              <img
                src={cat.img}
                alt={cat.name}
                loading="eager"
                decoding="async"
                className="w-[42px] h-[42px] mb-1.5 object-contain"
              />
              <span className="category-label text-[12px] font-medium text-[#333333] text-center leading-[1.2]">
                {cat.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
