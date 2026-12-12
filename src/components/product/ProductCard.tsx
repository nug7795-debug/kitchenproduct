'use client';

import * as React from 'react';
import Link from 'next/link';
import { getDynamicDeliveryDate } from '../../lib/utils';
import { proxyStorageUrl } from '../../lib/image-url';

interface ProductCardProps {
  product: any;
}

// Crisp inline WOW! speech-bubble badge SVG matching Flipkart
const WowBadge = () => (
  <svg 
    viewBox="0 0 38 16" 
    className="h-[15px] w-auto shrink-0 select-none align-middle inline-block" 
    xmlns="http://www.w3.org/2000/svg"
  >
    <path 
      d="M 3 1 L 35 1 C 36.5 1, 37 1.5, 37 3 L 37 11 C 37 12.5, 36.5 13, 35 13 L 9 13 L 5 15.5 L 6.5 13 L 3 13 C 1.5 13, 1 12.5, 1 11 L 1 3 C 1 1.5, 1.5 1, 3 1 Z" 
      fill="#FFFFFF" 
      stroke="#1c54d4" 
      strokeWidth="1.1" 
      strokeLinejoin="round"
    />
    <text 
      x="19" 
      y="10.2" 
      fontFamily="system-ui, -apple-system, sans-serif" 
      fontSize="8.5" 
      fontWeight="900" 
      fontStyle="italic" 
      fill="#1c54d4" 
      textAnchor="middle"
      letterSpacing="-0.1"
    >
      WOW!
    </text>
  </svg>
);

// High-fidelity Star Rating (4 filled stars + 1 hollow star)
const StarRating = () => (
  <div className="flex items-center gap-[1px] shrink-0 text-[#26a541] font-bold text-[11px]">
    ★★★★☆
  </div>
);

// Helper to identify Trolley Bags and Luggage products strictly
export const isTrolleyOrLuggageProduct = (prod: any): boolean => {
  if (!prod) return false;
  const name = (prod.name || '').toLowerCase();
  const slug = (prod.slug || '').toLowerCase();
  const desc = (prod.description || '').toLowerCase();
  const cat = (prod.categoryName || prod.categories?.name || prod.category || '').toLowerCase();

  // Exclude kitchen/utility rolling storage racks
  if (name.includes('utility trolley') || name.includes('storage rack') || name.includes('kitchen trolley')) {
    return false;
  }

  const keywords = [
    'trolley', 
    'luggage', 
    'suitcase', 
    'strolley', 
    'cabin', 
    'check-in', 
    'checkin',
    'spinner', 
    'wheels set',
    'travel bag',
    'safari pentagon',
    'rover combo',
    'transit luggage',
    'lumolite',
    'urban jungle',
    'nasher miles',
    'mokobara',
    'kamiliant',
    'aristocrat'
  ];
  return keywords.some(k => name.includes(k) || slug.includes(k) || desc.includes(k) || cat.includes(k));
};

// Live synchronized countdown timer badge for Trolley Bags / Luggage with Soft Peach (#FFF1E3) background
const TrolleyCountdownBadge = () => {
  const [timeLeft, setTimeLeft] = React.useState(15 * 60);

  React.useEffect(() => {
    const getOrSetLiveSaleTime = () => {
      const stored = localStorage.getItem('shared_offer_ends_at');
      const now = Date.now();

      if (stored) {
        const endsAt = parseInt(stored, 10);
        const remaining = Math.floor((endsAt - now) / 1000);
        if (remaining > 0) {
          return { endsAt, remaining };
        }
      }

      const endsAt = now + 15 * 60 * 1000;
      localStorage.setItem('shared_offer_ends_at', endsAt.toString());
      return { endsAt, remaining: 15 * 60 };
    };

    const init = getOrSetLiveSaleTime();
    setTimeLeft(init.remaining);

    const timer = setInterval(() => {
      const now = Date.now();
      const stored = localStorage.getItem('shared_offer_ends_at');
      if (stored) {
        const endsAt = parseInt(stored, 10);
        const remaining = Math.floor((endsAt - now) / 1000);
        if (remaining > 0) {
          setTimeLeft(remaining);
        } else {
          const newEndsAt = now + 15 * 60 * 1000;
          localStorage.setItem('shared_offer_ends_at', newEndsAt.toString());
          setTimeLeft(15 * 60);
        }
      } else {
        const newEndsAt = now + 15 * 60 * 1000;
        localStorage.setItem('shared_offer_ends_at', newEndsAt.toString());
        setTimeLeft(15 * 60);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const secondsStr = seconds < 10 ? `0${seconds}` : seconds;
  const minutesStr = minutes < 10 ? `0${minutes}` : minutes;

  return (
    <div className="w-full flex justify-center mb-[6px]">
      <div 
        className="inline-flex items-center justify-center py-[3px] px-2.5 rounded-full border border-[#ffddbe] select-none text-[10.5px] font-bold shadow-2xs"
        style={{ backgroundColor: '#FFF1E3' }}
      >
        <span className="font-extrabold text-[#e65100] tabular-nums leading-none whitespace-nowrap">
          00h : {minutesStr}m : {secondsStr}s
        </span>
      </div>
    </div>
  );
};

const PRODUCT_TAGS = [
  { label: 'Only 2 left', color: '#d32f2f' },
  { label: 'Hot Deal', color: '#388e3c' },
  { label: 'Only 3 left', color: '#d32f2f' },
  { label: 'Special offer', color: '#388e3c' },
  { label: 'Best deals', color: '#388e3c' },
] as const;

const getProductTag = (productId?: string | number) => {
  let hash = 0;
  const idStr = String(productId || '1');
  for (let i = 0; i < idStr.length; i++) {
    hash = idStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PRODUCT_TAGS[Math.abs(hash) % PRODUCT_TAGS.length];
};

export const ProductCard = ({ product }: ProductCardProps) => {
  if (!product) return null;

  const {
    id,
    name,
    price,
    sale_price,
    product_images,
  } = product;

  const displayPrice = price || product.price || 0;
  const displaySalePrice = sale_price || product.salePrice || displayPrice;
  const rawImageUrl = product_images?.[0]?.image_url || product.imageUrl || '';
  const imageUrl = rawImageUrl ? proxyStorageUrl(rawImageUrl) : 'https://via.placeholder.com/300';
  
  const discount = (displaySalePrice && displayPrice && displayPrice > displaySalePrice) ? Math.round(((displayPrice - displaySalePrice) / displayPrice) * 100) : 99;

  const totalRatings = product.total_ratings || 500;

  const offerPrice = displaySalePrice;
  const productTag = getProductTag(id);

  return (
    <Link 
      href={`/product/${id}`} 
      className="item flex flex-col w-full h-full text-left bg-white p-[10px] rounded-lg border border-slate-100/80 shadow-2xs active:shadow-md cursor-pointer overflow-hidden select-none transition-all"
      style={{ textDecoration: 'none', color: 'inherit' }}
    >
      {/* Product Image Wrapper */}
      <div className="img-wrap w-full h-[160px] flex items-center justify-center mb-[10px] overflow-hidden">
        <img 
          src={imageUrl} 
          alt={name}
          loading="lazy"
          decoding="async"
          className="max-w-full max-h-full w-auto h-auto object-contain"
        />
      </div>

      {/* Product Details */}
      <div className="details flex flex-col flex-1 w-full min-w-0">
        {/* Title */}
        <div className="title text-[13px] font-medium text-[#212121] leading-[1.4] line-clamp-2 mb-[6px] break-words">
          {name}
        </div>

        {/* Rating Row (5 green filled stars + (1,000) + F-Assured Badge inline matching goats-sale.com) */}
        <div className="rating-row flex items-center gap-[4px] mb-[6px] min-w-0 max-w-full flex-wrap">
          <div className="stars text-[#26a541] text-[11px] flex gap-[1px] shrink-0 font-bold">
            ★★★★★
          </div>
          <span className="count text-[11px] text-[#878787]">(1,000)</span>
          <img 
            src="/fa_user_badge.png" 
            alt="Assured" 
            className="assured h-[14px] ml-[2px] max-w-[58px] object-contain inline-block shrink-0" 
          />
        </div>

        {/* Price Row (Discount % + Strikethrough Price + Sale Price) */}
        <div className="price-row flex items-center gap-[6px] mb-[4px] min-w-0 flex-wrap">
          <span className="disc text-[14px] font-bold text-[#388e3c] shrink-0">
            ↓{discount}%
          </span>
          {displayPrice > displaySalePrice && (
            <span className="mrp text-[12px] font-medium text-[#878787] line-through shrink-0">
              ₹{displayPrice.toLocaleString('en-IN')}
            </span>
          )}
          <span className="sell text-[16px] font-bold text-[#212121] shrink-0">
            ₹{displaySalePrice.toLocaleString('en-IN')}
          </span>
        </div>

        {/* WOW! Offer Row matching goats-sale.com */}
        <div className="wow flex items-center gap-[5px] mb-[6px] min-w-0 flex-wrap">
          <img 
            src="/wow_user_badge.png" 
            alt="WOW!" 
            className="h-[15px] shrink-0 object-contain inline-block" 
          />
          <span className="wow-price text-[14px] font-bold text-[#1a4fb8]">
            ₹{offerPrice.toLocaleString('en-IN')}
          </span>
          <span className="wow-text text-[12px] text-[#1a4fb8]">
            with offer
          </span>
        </div>

        {/* Tag (Only 2 left / Only 3 left / Hot Deal / Special offer / Best deals) */}
        <div
          className="stock-text text-[12px] font-semibold mb-[4px]"
          style={{ color: productTag.color }}
        >
          {productTag.label}
        </div>

        {/* Delivery Row */}
        <div className="delivery text-[12px] text-[#212121] mt-auto break-words">
          Delivery by <b className="font-semibold">{getDynamicDeliveryDate(id)}</b>
        </div>
      </div>
    </Link>
  );
};




