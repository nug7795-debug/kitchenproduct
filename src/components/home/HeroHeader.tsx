'use client';

import * as React from 'react';
import NoPrefetchLink from '../NoPrefetchLink';
import type { StorefrontCategory } from '../../lib/storefront-server';

const HEADER_CATEGORIES = [
  { label: 'For You', icon: '/images/fk_header/cat-foryou.png', active: true },
  { label: 'Fashion', icon: '/images/fk_header/cat-fashion.png', active: false },
  { label: 'Mobiles', icon: '/images/fk_header/cat-mobiles.png', active: false },
  { label: 'Electronics', icon: '/images/fk_header/cat-electronics.png', active: false },
  { label: 'Beauty', icon: '/images/fk_header/cat-beauty.png', active: false },
  { label: 'Home', icon: '/images/fk_header/cat-home.png', active: false },
  { label: 'Appliances', icon: '/images/fk_header/cat-appliances.png', active: false },
  { label: 'Toys, baby c...', icon: '/images/fk_header/cat-toys.png', active: false },
  { label: 'Food and hea...', icon: '/images/fk_header/cat-food.png', active: false },
  { label: 'Auto accesso...', icon: '/images/fk_header/cat-auto.png', active: false },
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
      {/* Mobile Flipkart Header (Clean white background, exact cropped icons & layout) */}
      <div className="w-full max-w-[520px] mx-auto bg-white">
        {/* Row 1: Big Flipkart pill (left) + empty space + Big Travel (right) */}
        <div className="px-3 pt-2.5 pb-1.5 flex items-center justify-between gap-4">
          <div className="h-[34px] w-[155px] rounded-[9px] overflow-hidden bg-[#ffe500] flex items-center justify-center shrink-0">
            <img
              src="/images/fk_header/fk-brand-pill.png"
              alt="Flipkart"
              width={336}
              height={44}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              draggable={false}
              className="h-full w-full object-cover object-center block"
            />
          </div>

          <div className="h-[32px] px-2 rounded-[9px] bg-white border border-[#f0f0f0] flex items-center justify-center shrink-0">
            <img
              src="/images/fk_header/fk-travel-pill.png"
              alt="Travel"
              width={82}
              height={32}
              loading="eager"
              decoding="async"
              draggable={false}
              className="h-[24px] w-auto object-contain block"
            />
          </div>
        </div>

        {/* Row 2: Location bar between Flipkart/Travel and Search bar */}
        <div className="px-3 pb-2 flex items-center gap-1 text-[11.5px] leading-none">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="#111827" className="shrink-0" aria-hidden="true">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
          </svg>
          <span className="font-semibold text-[#111827]">Location not set</span>
          <span className="font-semibold text-[#2874f0] whitespace-nowrap">
            Select delivery location &rsaquo;
          </span>
        </div>

        {/* Row 2: Blue-bordered Search Box + App & Cart icons */}
        <div className="px-2.5 pb-2 flex items-center gap-2.5 border-b border-[#f0f0f0]">
          <NoPrefetchLink
            href="/search"
            className="flex-1 min-w-0 h-[36px] rounded-[10px] border-[1.5px] border-[#2874f0] bg-white px-2.5 flex items-center gap-2 no-underline"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#757575" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span className="text-[12.5px] text-[#757575] truncate">
              Search for Products, Brands and More
            </span>
          </NoPrefetchLink>

          <div className="flex items-center gap-2.5 shrink-0 text-[#212121]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="6" y="2" width="12" height="20" rx="2" />
              <path d="M12 9v6m0 0l-2.5-2.5M12 15l2.5-2.5" />
            </svg>
            <NoPrefetchLink href="/cart" className="flex items-center gap-1 text-[#212121] no-underline">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span className="text-[12px] font-medium">Cart</span>
            </NoPrefetchLink>
          </div>
        </div>

        {/* Row 3: Category Icons Strip */}
        <div className="flex items-stretch overflow-x-auto no-scrollbar bg-white border-b border-[#e8eaed] px-1 pt-1.5">
          {HEADER_CATEGORIES.map((cat) => (
            <div
              key={cat.label}
              className={`min-w-[68px] px-1.5 pb-1.5 flex flex-col items-center justify-end gap-0.5 shrink-0 ${
                cat.active ? 'border-b-[2.5px] border-[#2874f0]' : ''
              }`}
            >
              <img
                src={cat.icon}
                alt={cat.label}
                width={48}
                height={42}
                loading="eager"
                decoding="async"
                className="h-[34px] w-auto object-contain block pointer-events-none"
              />
              <span
                className={`text-[10.5px] leading-tight whitespace-nowrap ${
                  cat.active ? 'font-bold text-[#111827]' : 'font-medium text-[#374151]'
                }`}
              >
                {cat.label}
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
