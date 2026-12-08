'use client';

import * as React from 'react';

const STATIC_BANNER = '/banners/promo_banner_1.jpg';

export const BannerSlider = () => {
  return (
    <div className="w-full bg-[#f1f3f6] select-none pb-2">
      <div className="relative mx-3.5 mt-1.5 aspect-[2/1] overflow-hidden rounded-2xl bg-white shadow-3xs">
        <img
          src={STATIC_BANNER}
          alt="Trolley Fest Banner"
          className="w-full h-full object-cover select-none pointer-events-none"
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
        />
        {/* Bottom Advertisement Tag */}
        <div className="absolute bottom-2.5 right-2.5 bg-black/25 text-[7px] text-white/90 px-1 py-0.5 rounded-xs font-semibold tracking-wider backdrop-blur-3xs">
          AD
        </div>
      </div>
    </div>
  );
};
