'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

const HERO_BANNERS = [
  { src: '/banners/promo_banner_1.jpg', alt: 'Trolley Fest Up To 90% Off' },
  { src: '/banners/home_banner_2.jpg', alt: 'Flipkart The Big Billion Days Sale' },
  { src: '/banners/home_banner_3.jpg', alt: 'Big Billion Sale Is Live' },
  { src: '/banners/home_banner_4.jpg', alt: 'Big Billion Days Sale Up To 80% Off' },
];

const CATEGORIES = [
  { name: 'Mobiles', img: '/cat_mobiles.jpg' },
  { name: 'Electronics', img: '/cat_electronics.jpg' },
  { name: 'Appliances', img: '/cat_appliances.png' },
  { name: 'Furniture', img: '/cat_furniture.jpg' },
  { name: 'Grocery', img: '/cat_grocery.png' }
];

const TopStripForYouIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 7h12l1 12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L6 7z" fill="#ffffff" />
    <path d="M9 7a3 3 0 0 1 6 0" />
    <path d="M9.5 11.5a2.5 2.5 0 0 0 5 0" />
  </svg>
);

const TopStripFashionIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 4H8L4.5 7l2 3.5L9 9.5V20h6V9.5l2.5 1L19.5 7 16 4z" />
    <path d="M9.5 4a2.5 2.5 0 0 0 5 0" fill="#ffd600" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

const TopStripMobilesIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="7" y="2.5" width="10" height="19" rx="2" />
    <rect x="8.8" y="5" width="6.4" height="11" rx="0.5" fill="#ffd600" stroke="none" />
    <line x1="12" y1="18.5" x2="12.01" y2="18.5" strokeWidth="2.2" />
  </svg>
);

const TopStripElectronicsIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="4.5" width="16" height="11" rx="1.5" />
    <rect x="5.8" y="6.3" width="12.4" height="7.4" fill="#ffd600" stroke="none" />
    <path d="M2 18h20v1.8H2z" fill="#ffd600" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

const TopStripBeautyIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8" y="11" width="8" height="10" rx="1" />
    <path d="M9.5 11V7.5h5V11" />
    <path d="M10.5 7.5V4l3-1.5v5" fill="#ffd600" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

const TopStripHomeIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.5 4h7l2 6.5h-11L8.5 4z" fill="#ffd600" stroke="currentColor" strokeWidth="1.5" />
    <line x1="12" y1="10.5" x2="12" y2="19" />
    <path d="M8.5 19h7" strokeWidth="1.8" />
  </svg>
);

const TOP_STRIP_CATEGORIES = [
  { name: 'For You', icon: TopStripForYouIcon },
  { name: 'Fashion', icon: TopStripFashionIcon },
  { name: 'Mobiles', icon: TopStripMobilesIcon },
  { name: 'Electronics', icon: TopStripElectronicsIcon },
  { name: 'Beauty', icon: TopStripBeautyIcon },
  { name: 'Home', icon: TopStripHomeIcon },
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
  const [currentSlide, setCurrentSlide] = React.useState(0);
  const [activeTopCat, setActiveTopCat] = React.useState('For You');
  const touchStartXRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_BANNERS.length);
    }, 3500);
    return () => clearTimeout(timer);
  }, [currentSlide]);

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + HERO_BANNERS.length) % HERO_BANNERS.length);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_BANNERS.length);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') {
      touchStartXRef.current = null;
      return;
    }
    const diff = touchStartXRef.current - endX;
    if (Math.abs(diff) >= 40) {
      if (diff > 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
    touchStartXRef.current = null;
  };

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

      {/* Top Category Strip (above Hero Banner) */}
      <div className="w-full bg-white border-b border-slate-100 px-2 pt-2.5 pb-0 select-none">
        <div className="flex items-end justify-between gap-1 overflow-x-auto no-scrollbar">
          {TOP_STRIP_CATEGORIES.map((cat) => {
            const isActive = activeTopCat === cat.name;
            const Icon = cat.icon;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setActiveTopCat(cat.name);
                  scrollToProducts();
                }}
                className="flex flex-col items-center justify-end min-w-[60px] flex-1 shrink-0 cursor-pointer group"
              >
                <div
                  className={`w-[36px] h-[34px] flex items-center justify-center rounded-[10px] mb-1 transition-colors ${
                    isActive ? 'bg-[#e6f0ff]' : 'bg-transparent group-hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-[22px] h-[22px] text-[#212121]" />
                </div>
                <span
                  className={`text-[11.5px] leading-tight text-[#212121] max-w-[66px] truncate ${
                    isActive ? 'font-bold text-[#111827]' : 'font-medium'
                  }`}
                >
                  {cat.name}
                </span>
                <div
                  className={`h-[3px] w-[44px] mt-1.5 rounded-t-full transition-colors ${
                    isActive ? 'bg-[#2874f0]' : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Hero Banner Carousel (4 banners) */}
      <div
        className="fk-banner-carousel max-w-[520px] mx-auto pt-1 pb-1 px-2.5"
        style={{
          background:
            'linear-gradient(180deg, #E3F2FF 0%, #EEF7FF 38%, #FFFFFF 75%, #FFFFFF 100%)',
        }}
      >
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative w-full rounded-[10px] overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.10)] bg-white aspect-[37/20]"
        >
          <div
            className="flex h-full w-full transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {HERO_BANNERS.map((banner, index) => (
              <div key={banner.src} className="w-full h-full shrink-0">
                <img
                  src={banner.src}
                  alt={banner.alt}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  className="w-full h-full object-cover select-none pointer-events-none"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            aria-label="Previous banner"
            onClick={prevSlide}
            className="absolute left-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-black/35 text-white flex items-center justify-center hover:bg-black/55 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          <button
            type="button"
            aria-label="Next banner"
            onClick={nextSlide}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-black/35 text-white flex items-center justify-center hover:bg-black/55 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Slide Indicator Dots below banner */}
        <div className="flex justify-center items-center mt-2 gap-1.5">
          {HERO_BANNERS.map((banner, i) => (
            <button
              key={banner.src}
              type="button"
              aria-label={`Go to banner ${i + 1}`}
              onClick={() => setCurrentSlide(i)}
              className={`transition-all duration-300 rounded-full cursor-pointer ${
                currentSlide === i
                  ? 'w-5 h-1.5 bg-[#2874f0]'
                  : 'w-1.5 h-1.5 bg-[#cbd5e1] hover:bg-[#94a3b8]'
              }`}
            />
          ))}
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
