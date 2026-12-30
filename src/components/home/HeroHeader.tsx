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
