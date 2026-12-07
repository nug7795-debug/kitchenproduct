'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { isHomeOfferPathname } from '../../lib/routes';

export const Footer = () => {
  const pathname = usePathname();

  const handleFooterOptionClick = React.useCallback((e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
    }
    if (typeof window === 'undefined') return;

    if (isHomeOfferPathname(pathname)) {
      const productsEl = document.getElementById('products-section') || document.getElementById('homeList');
      if (productsEl) {
        productsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  return (
    <footer className="w-full bg-transparent text-center select-none font-sans mt-auto py-[18px] px-4">
      <button
        type="button"
        onClick={handleFooterOptionClick}
        className="text-[12px] font-normal text-[#878787] bg-transparent border-none p-0 cursor-pointer"
      >
        © 2007–2026 Flipkart.com — All Rights Reserved
      </button>
    </footer>
  );
};
