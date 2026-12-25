'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

const BANNERS = [
  { src: '/banners/promo_electronics_sale.webp', alt: 'Festive Flash Deals - Mega Electronics & Audio Sale' },
  { src: '/banners/promo_kitchen_home.webp', alt: 'Home & Kitchen Special - Smart Home & Kitchen Deals' },
];

export const BannerSlider = () => {
  const [current, setCurrent] = React.useState(0);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setCurrent((prev) => (prev + 1) % BANNERS.length);
    }, 4000);
    return () => clearTimeout(timer);
  }, [current]);

  return (
    <div className="w-full bg-[#f1f3f6] select-none pb-2">
      <div className="relative mx-3.5 mt-1.5 aspect-[37/20] overflow-hidden rounded-2xl bg-white shadow-3xs">
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0.5, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0.5, x: -100 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="relative h-full w-full"
          >
            <img
              src={BANNERS[current].src}
              alt={BANNERS[current].alt}
              width={1344}
              height={756}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover select-none pointer-events-none"
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Carousel Dots Indicators */}
      <div className="flex justify-center items-center mt-2 gap-1.5">
        {BANNERS.map((banner, i) => (
          <button
            key={banner.src}
            type="button"
            aria-label={`Go to banner ${i + 1}`}
            onClick={() => setCurrent(i)}
            className={cn(
              'transition-all duration-300 rounded-full cursor-pointer',
              current === i
                ? 'w-5 h-1.5 bg-[#2874f0]'
                : 'w-1.5 h-1.5 bg-[#cbd5e1] hover:bg-[#94a3b8]'
            )}
          />
        ))}
      </div>
    </div>
  );
};
