'use client';

import * as React from 'react';
import NoPrefetchLink from '../NoPrefetchLink';
import type { StorefrontCategory } from '../../lib/storefront-server';

const CategorySvg = ({ id }: { id: string }) => {
  switch (id) {
    case 'foryou':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 7.5C5 6.4 5.9 5.5 7 5.5H17C18.1 5.5 19 6.4 19 7.5L20 18.5C20.1 19.6 19.2 20.5 18.1 20.5H5.9C4.8 20.5 3.9 19.6 4 18.5L5 7.5Z" stroke="#212121" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M8.5 9.2C8.5 11.4 10.1 13 12 13C13.9 13 15.5 11.4 15.5 9.2Z" fill="#FFE51F" stroke="#212121" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'fashion':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8.5 4.5C9.2 5.7 10.5 6.4 12 6.4C13.5 6.4 14.8 5.7 15.5 4.5L19.5 6.8L18 11.2L16 10.4V19.5H8V10.4L6 11.2L4.5 6.8L8.5 4.5Z" stroke="#212121" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="8" y="16.2" width="8" height="3.3" fill="#FFE51F" stroke="#212121" strokeWidth="1.4" />
        </svg>
      );
    case 'mobiles':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="7.5" y="3.5" width="9" height="17" rx="1.8" stroke="#212121" strokeWidth="1.6" />
          <rect x="8" y="16.5" width="8" height="3.5" fill="#FFE51F" />
          <line x1="10.8" y1="6" x2="13.2" y2="6" stroke="#212121" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'electronics':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="5" y="5" width="14" height="10.5" rx="1.3" stroke="#212121" strokeWidth="1.6" />
          <path d="M3 16.5H21L19.8 19.2H4.2L3 16.5Z" fill="#FFE51F" stroke="#212121" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'beauty':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M10 9V4.8L14 3.5V9" fill="#FFE51F" stroke="#212121" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="8.5" y="9" width="7" height="4" rx="0.8" stroke="#212121" strokeWidth="1.5" />
          <rect x="7.8" y="13" width="8.4" height="7" rx="1" stroke="#212121" strokeWidth="1.6" />
        </svg>
      );
    case 'home':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8 5H16L17.8 12H6.2L8 5Z" fill="#FFE51F" stroke="#212121" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="12" y1="12" x2="12" y2="19.5" stroke="#212121" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="8.5" y1="19.5" x2="15.5" y2="19.5" stroke="#212121" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'appliances':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="4" y="5.5" width="16" height="11.5" rx="1.4" stroke="#212121" strokeWidth="1.6" />
          <rect x="4.5" y="14.5" width="15" height="2.2" fill="#FFE51F" />
          <path d="M9.5 19.5L12 17L14.5 19.5" stroke="#212121" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'toys':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="8" cy="6.5" r="2" stroke="#212121" strokeWidth="1.4" />
          <circle cx="16" cy="6.5" r="2" stroke="#212121" strokeWidth="1.4" />
          <circle cx="12" cy="9.5" r="4" fill="#FFFFFF" stroke="#212121" strokeWidth="1.5" />
          <path d="M7.5 16.5C7.5 14.2 9.5 12.8 12 12.8C14.5 12.8 16.5 14.2 16.5 16.5C16.5 18.8 14.5 20 12 20C9.5 20 7.5 18.8 7.5 16.5Z" stroke="#212121" strokeWidth="1.5" />
          <circle cx="12" cy="11.5" r="2.2" fill="#FFE51F" stroke="#212121" strokeWidth="1.4" />
        </svg>
      );
    case 'food':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="8.5" y="4" width="7" height="2.8" rx="0.8" stroke="#212121" strokeWidth="1.5" />
          <rect x="6.8" y="7" width="10.4" height="13" rx="2" stroke="#212121" strokeWidth="1.6" />
          <rect x="7" y="10.5" width="10" height="4.5" fill="#FFE51F" stroke="#212121" strokeWidth="1.3" />
        </svg>
      );
    default:
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 12C6 7.8 8.8 5 13 5C16.8 5 19 7.8 19 12V18.5C19 19.3 18.3 20 17.5 20H11.5C7.8 20 6 16.8 6 12Z" stroke="#212121" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M11 9.5H18.8V14.5H12.5C11.5 14.5 11 13.8 11 12.8V9.5Z" fill="#FFE51F" stroke="#212121" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
  }
};

const HEADER_CATEGORIES = [
  { id: 'foryou', label: 'For You', active: true },
  { id: 'fashion', label: 'Fashion', active: false },
  { id: 'mobiles', label: 'Mobiles', active: false },
  { id: 'electronics', label: 'Electronics', active: false },
  { id: 'beauty', label: 'Beauty', active: false },
  { id: 'home', label: 'Home', active: false },
  { id: 'appliances', label: 'Appliances', active: false },
  { id: 'toys', label: 'Toys, baby c...', active: false },
  { id: 'food', label: 'Food and hea...', active: false },
  { id: 'auto', label: 'Auto accesso...', active: false },
];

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
      {/* Mobile Flipkart Header (Exact image from reference link) */}
      <div className="relative top-image-full w-full max-w-[520px] mx-auto p-0 leading-none bg-white overflow-hidden">
        <img
          id="topImage"
          src="/banners/home_top_header_skyblue.jpg"
          alt="Flipkart Header"
          width={1192}
          height={800}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          draggable={false}
          className="w-full h-auto block select-none pointer-events-none"
        />
        <NoPrefetchLink
          href="/search"
          aria-label="Search for Products"
          className="absolute left-[4%] right-[4%] top-[44%] h-[19%] z-20 block"
        />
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
