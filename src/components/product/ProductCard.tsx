'use client';

import * as React from 'react';
import NoPrefetchLink from '../NoPrefetchLink';
import { buildMediaSrcSet, proxyStorageUrl } from '../../lib/image-url';
import { useSharedOfferTimer } from '../../lib/offer-timer';

interface ProductCardProps {
  product: any;
}

const PRODUCT_TAGS = [
  { label: 'Only 8 left', color: '#b90000' },
  { label: 'Best deals', color: '#008c00' },
  { label: 'Super deals', color: '#008c00' },
  { label: 'Only 2 left', color: '#b90000' },
  { label: 'Hot deal', color: '#008c00' },
  { label: 'Only 3 left', color: '#b90000' },
  { label: 'Only 9 left', color: '#b90000' },
] as const;

const getProductTag = (productId?: string | number) => {
  let hash = 0;
  const idStr = String(productId || '1');
  for (let i = 0; i < idStr.length; i++) {
    hash = idStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PRODUCT_TAGS[Math.abs(hash) % PRODUCT_TAGS.length];
};

const STAR_COUNTS = [4, 5, 3, 4, 5, 4, 3] as const;

const getProductStarCount = (productId?: string | number) => {
  let hash = 0;
  const idStr = String(productId || '1');
  for (let i = 0; i < idStr.length; i++) {
    hash = idStr.charCodeAt(i) * 31 + ((hash << 5) - hash);
  }
  return STAR_COUNTS[Math.abs(hash) % STAR_COUNTS.length];
};

const PROMO_COUNTDOWN_KEYWORDS = [
  'speaker',
  'loudspeaker',
  'soundbar',
  'partybox',
  'partypal',
  'sound feast',
  'sound box',
  'soundbox',
  'home theater',
  'home theatre',
  'boombox',
];

const PROMO_COUNTDOWN_EXCLUDES = [
  'earbud',
  'tws',
  'neckband',
  'smart google tv',
  'led smart',
  'trolley',
  'luggage',
  'suitcase',
];

export const hasTopCountdownBadge = (prod: any): boolean => {
  const text = `${prod?.name || ''} ${prod?.slug || ''}`.toLowerCase();
  if (!text.trim()) return false;
  if (PROMO_COUNTDOWN_EXCLUDES.some((ex) => text.includes(ex))) return false;
  if (text.includes('hisense tv')) return false;
  return PROMO_COUNTDOWN_KEYWORDS.some((kw) => text.includes(kw));
};

const formatOfferTimerHMS = (seconds: number): string => {
  const safeSeconds = seconds <= 0 ? 15 * 60 : seconds;
  const hrs = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const ProductCountdownBadge = () => {
  const timeLeft = useSharedOfferTimer();
  const display = timeLeft === null ? '--:--:--' : formatOfferTimerHMS(timeLeft);

  return (
    <div className="w-full flex justify-center pt-[6px] px-[6px] pb-[2px]">
      <div
        className="inline-flex items-center justify-center py-[3px] px-2.5 rounded-full border border-[#ffddbe] select-none text-[10.5px] font-bold shadow-2xs"
        style={{ backgroundColor: '#FFF1E3' }}
      >
        <span className="font-extrabold text-[#e65100] tabular-nums leading-none whitespace-nowrap">
          Offer ends in {display}
        </span>
      </div>
    </div>
  );
};

const FilledStar = () => (
  <svg viewBox="0 0 16 16" className="w-[11px] h-[11px] fill-[#26a541] shrink-0" aria-hidden="true">
    <path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z" />
  </svg>
);

const OutlineStar = () => (
  <svg viewBox="0 0 16 16" className="w-[11px] h-[11px] fill-[#26a541] shrink-0" aria-hidden="true">
    <path d="M2.866 14.85c-.078.444.36.791.746.593l4.39-2.256 4.389 2.256c.386.198.824-.149.746-.592l-.83-4.73 3.522-3.356c.33-.314.16-.888-.282-.95l-4.898-.696L8.465.792a.513.513 0 0 0-.927 0L5.354 5.12l-4.898.696c-.441.062-.612.636-.283.95l3.523 3.356-.83 4.73zm4.905-2.767-3.686 1.894.694-3.957a.56.56 0 0 0-.163-.505L1.71 6.745l4.052-.576a.53.53 0 0 0 .393-.288L8 2.223l1.847 3.658a.53.53 0 0 0 .393.288l4.052.575-2.906 2.77a.56.56 0 0 0-.163.506l.694 3.957-3.686-1.894a.5.5 0 0 0-.461 0z" />
  </svg>
);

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

  const discount =
    displaySalePrice && displayPrice && displayPrice > displaySalePrice
      ? Math.round(((displayPrice - displaySalePrice) / displayPrice) * 100)
      : 99;

  const offerPrice = displaySalePrice;
  const productTag = getProductTag(id);
  const starCount = getProductStarCount(id);
  const showTopCountdown = hasTopCountdownBadge(product);

  return (
    <NoPrefetchLink
      href={`/product/${id}`}
      className="item flex flex-col w-full h-full text-left bg-white p-0 rounded-none cursor-pointer overflow-hidden select-none min-w-0"
      style={{ textDecoration: 'none', color: 'inherit' }}
    >
      {showTopCountdown && <ProductCountdownBadge />}

      {/* Product Image Wrapper */}
      <div className={`img-wrap w-full ${showTopCountdown ? 'h-[130px]' : 'h-[155px]'} flex items-center justify-center mb-0 overflow-hidden bg-white`}>
        <img
          src={imageUrl}
          alt={name}
          srcSet={buildMediaSrcSet(imageUrl)}
          sizes="(max-width: 520px) 50vw, 260px"
          width={260}
          height={260}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="w-full h-full object-contain"
        />
      </div>

      {/* Product Details */}
      <div className="details flex flex-col flex-1 w-full min-w-0 px-[8px] pt-[4px] pb-[8px]">
        {/* Title */}
        <div className="title text-[12px] font-medium text-[#212121] leading-[1.35] line-clamp-2 mb-[4px] break-words">
          {name}
        </div>

        {/* Price Row (Discount % + Strikethrough MRP + Sale Price) */}
        <div className="price-row flex items-center gap-[6px] mb-[2px] min-w-0 flex-wrap">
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

        {/* WOW! Offer Row */}
        <div className="wow flex items-center gap-[5px] mb-[4px] min-w-0 flex-wrap">
          <img
            src="/wow_ref_badge.png"
            alt="WOW"
            width={88}
            height={39}
            loading="lazy"
            decoding="async"
            className="h-[15px] w-auto shrink-0 object-contain inline-block"
          />
          <span className="wow-price text-[14px] font-bold text-[#1a4fb8]">
            ₹{offerPrice.toLocaleString('en-IN')}
          </span>
          <span className="wow-text text-[12px] text-[#1a4fb8]">
            with offer
          </span>
        </div>

        {/* Stock / Deal Tag */}
        <div
          className="stock-text text-[12px] font-semibold mb-[2px]"
          style={{ color: productTag.color }}
        >
          {productTag.label}
        </div>
      </div>

      {/* Rating & Assured Row at Bottom */}
      <div className="rating-row flex items-center justify-between gap-[4px] mt-auto pt-[2px] px-[8px] pb-[8px] min-w-0 w-full">
        <span className="stars flex items-center gap-[1px] shrink-0" aria-label={`${starCount} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((star) =>
            star <= starCount ? <FilledStar key={star} /> : <OutlineStar key={star} />
          )}
        </span>
        <img
          src="/fa_62673a.png"
          alt="Assured"
          width={109}
          height={32}
          loading="lazy"
          decoding="async"
          className="assured h-[15px] ml-auto max-w-[60px] w-auto object-contain inline-block shrink-0"
        />
      </div>
    </NoPrefetchLink>
  );
};
