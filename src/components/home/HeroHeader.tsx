'use client';

import * as React from 'react';

export const HeroHeader = () => {
  return (
    <div className="w-full bg-white pb-0 select-none font-sans max-w-[520px] mx-auto">
      {/* Top Header (Flipkart, Minutes, Travel, Value 365, Location, Search, Categories) */}
      <div className="top-image-full w-full max-w-[520px] mx-auto p-0 leading-none bg-white">
        <img
          id="topImage"
          src="/banners/home_top_header_winter.jpg"
          alt="Flipkart Header"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          draggable={false}
          className="w-full h-auto block select-none pointer-events-none"
        />
      </div>

      {/* Hero Promo Banner */}
      <div className="fk-banner-carousel max-w-[520px] mx-auto mt-[8px] px-[10px] pb-[4px] bg-white">
        <div className="rounded-[10px] overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.1)] bg-white">
          <img
            src="/banners/maha_home_sale_banner.jpg"
            alt="Maha Home Sale - Save big on Home needs - Up to 90% OFF"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            draggable={false}
            className="w-full h-auto block select-none pointer-events-none"
          />
        </div>
      </div>
    </div>
  );
};
