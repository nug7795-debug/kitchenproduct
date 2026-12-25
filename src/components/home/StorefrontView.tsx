'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { HeroHeader } from './HeroHeader';
import { ProductCard } from '../product/ProductCard';
import type { StorefrontCategory } from '../../lib/storefront-server';
import { formatOfferTimerColon, useSharedOfferTimer } from '../../lib/offer-timer';

interface StorefrontViewProps {
  initialProducts: any[];
  categories?: StorefrontCategory[];
  activeCategory?: StorefrontCategory | null;
}

const LiveSaleTimer = () => {
  const timeLeft = useSharedOfferTimer();

  if (timeLeft === null) {
    return (
      <span className="deal-timer text-[#5f6368] font-normal">
        Ends in <b className="font-extrabold text-[#e65100] tabular-nums">--:--</b>
      </span>
    );
  }

  if (timeLeft <= 0) {
    return (
      <span className="deal-timer text-[#5f6368] font-normal">
        <b className="font-extrabold text-[#e65100]">Time is up!</b>
      </span>
    );
  }

  return (
    <span className="deal-timer text-[#5f6368] font-normal">
      Ends in{' '}
      <b className="font-extrabold text-[#e65100] tabular-nums">
        {formatOfferTimerColon(timeLeft, true)}
      </b>
    </span>
  );
};

export const StorefrontView = ({
  initialProducts,
  categories = [],
  activeCategory = null,
}: StorefrontViewProps) => {
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string | null>(null);

  const populatedCategories = React.useMemo(() => {
    if (activeCategory || categories.length === 0) return [];
    const counts = new Map<string, number>();
    for (const p of initialProducts) {
      if (p?.category_id) {
        counts.set(p.category_id, (counts.get(p.category_id) || 0) + 1);
      }
    }
    return categories
      .filter((c) => (counts.get(c.id) || 0) > 0)
      .map((c) => ({ ...c, count: counts.get(c.id) || 0 }));
  }, [activeCategory, categories, initialProducts]);

  const displayedProducts = React.useMemo(() => {
    if (activeCategory || !selectedCategoryId) {
      return initialProducts;
    }
    return initialProducts.filter((p) => p?.category_id === selectedCategoryId);
  }, [activeCategory, initialProducts, selectedCategoryId]);

  const dealLabel = activeCategory ? `${activeCategory.name.toUpperCase()} DEALS` : 'SALE LIVE';

  return (
    <div className="flex flex-col bg-[#f1f3f6] min-h-screen">
      {/* Top Header, Banner & Deal Bar on White Surface */}
      <div className="w-full max-w-[520px] mx-auto bg-white">
        <HeroHeader category={activeCategory} />

        {/* Deal Bar */}
        <div
          className="deal-bar w-full mt-[4px] py-[9px] px-[14px] bg-white border-b border-[#f1f3f6] flex items-center justify-between gap-3 text-[13px] select-none"
          id="dealBar"
        >
          <div className="deal-left flex items-center gap-[8px] whitespace-nowrap min-w-0">
            <span className="deal-dot w-[7px] h-[7px] rounded-full bg-[#00c853] shrink-0" />
            <span className="deal-title font-bold text-[#1f3fb8]">{dealLabel}</span>
            <span className="deal-sep text-[#9aa3b2]">•</span>
            <LiveSaleTimer />
          </div>

          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('homeList') || document.getElementById('products-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="deal-btn shrink-0 text-white font-bold text-[12px] py-[6px] px-[12px] rounded-[10px] bg-gradient-to-br from-[#2874f0] to-[#1f4bd8] shadow-[0_6px_14px_rgba(40,116,240,0.35)] active:scale-97 flex items-center gap-0.5 cursor-pointer"
          >
            Shop Now
            <ChevronRight className="w-3.5 h-3.5 text-white stroke-[2.5]" />
          </button>
        </div>

        {/* Category Filter Strip on Main Storefront */}
        {!activeCategory && populatedCategories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-[10px] py-[8px] bg-white border-b border-[#f1f3f6]">
            <button
              type="button"
              onClick={() => setSelectedCategoryId(null)}
              className={`shrink-0 px-3 py-1 rounded-full text-[11.5px] font-bold transition-colors cursor-pointer ${
                selectedCategoryId === null
                  ? 'bg-[#2874f0] text-white'
                  : 'bg-[#f1f3f6] text-[#212121] hover:bg-slate-200'
              }`}
            >
              All ({initialProducts.length})
            </button>
            {populatedCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`shrink-0 px-3 py-1 rounded-full text-[11.5px] font-bold transition-colors cursor-pointer ${
                  selectedCategoryId === cat.id
                    ? 'bg-[#2874f0] text-white'
                    : 'bg-[#f1f3f6] text-[#212121] hover:bg-slate-200'
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Grid */}
      <div className="bg-[#f1f3f6] pb-2" id="products-section">
        {displayedProducts.length === 0 ? (
          <div className="max-w-[520px] mx-auto px-3 py-8">
            <div className="bg-white rounded-xl p-6 text-center shadow-xs border border-slate-100 space-y-3">
              <p className="text-sm font-bold text-slate-800">
                {activeCategory
                  ? `No products are currently available in ${activeCategory.name}.`
                  : 'No products are currently available.'}
              </p>
              <Link
                href="/"
                className="inline-flex items-center justify-center bg-[#2874f0] text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-[#1e60d5] transition-colors"
              >
                Browse All Categories
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="list grid grid-cols-2 gap-[6px] p-[6px] max-w-[520px] mx-auto w-full" id="homeList">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <div
              id="moreProductsLoader"
              aria-live="polite"
              className="w-full max-w-[520px] mx-auto pt-4 pb-8 flex flex-col items-center justify-center gap-2 select-none"
            >
              <div className="flex items-center gap-2 text-[#5f6368] text-[12.5px] font-medium">
                <span className="w-4 h-4 rounded-full border-2 border-[#2874f0] border-t-transparent animate-spin inline-block" />
                <span>Loading more products...</span>
              </div>
              <div className="premium-loader" style={{ padding: 0 }}>
                <div className="dots">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
