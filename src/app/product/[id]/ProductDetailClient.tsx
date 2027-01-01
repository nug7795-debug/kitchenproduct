'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import NoPrefetchLink from '../../../components/NoPrefetchLink';
import { useRouter, usePathname, useParams } from 'next/navigation';
import { ShoppingCart, Heart, Search, ArrowLeft, Star, ChevronRight, ChevronDown, ChevronUp, MapPin, Tag, ShieldCheck, X, Upload, Share2, Wrench, CircleSlash, Truck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../../../components/ui/button';
import { cn, getDynamicDeliveryDate } from "../../../lib/utils";
import { fetchStorefrontCatalog, fetchStorefrontProduct } from '../../../lib/storefront-client';
import { buildMediaSrcSet, proxyStorageUrl } from '../../../lib/image-url';
import { ProductCard } from '../../../components/product/ProductCard';
import { HOME_OFFER_PATH } from '../../../lib/routes';
import { ProductPreloaderShell } from './loading';
import { getProductReviewsBundle, ProductReviewItem } from '../../../lib/product-reviews';
import { formatOfferTimerShort, useSharedOfferTimer } from '../../../lib/offer-timer';
import { getBaseProductOrderCount } from '../../../lib/order-count';
import { compressImageForUpload, create400wVariant } from '../../../lib/compress-image';

const formatReviewDate = (_dateStr?: string) => {
  return 'Today';
};


const AssuredBadgeBig = () => (
  <img
    src="/fa_62673a.png"
    alt="Assured"
    className="h-[21px] w-auto object-contain shrink-0 select-none align-middle inline-block ml-3"
  />
);

// Slanted WOW! bank offer badge
const WowIcon = () => (
  <svg 
    viewBox="0 0 38 16" 
    className="h-[19px] w-auto shrink-0 select-none align-middle inline-block mr-1.5" 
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

// Delivery truck icon SVG matching Flpkart
const DeliveryTruckIcon = () => (
  <svg 
    viewBox="0 0 16 12" 
    className="h-[12px] w-auto shrink-0 text-slate-800 align-middle inline-block mr-1" 
    xmlns="http://www.w3.org/2000/svg"
  >
    <line x1="1" y1="3" x2="4" y2="3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="0" y1="5.5" x2="3" y2="5.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="1" y1="8" x2="4" y2="8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    <rect x="4.5" y="2" width="7" height="6" rx="0.5" fill="currentColor" />
    <path d="M 11.5 4 L 14 4 L 15 6 L 15 8 L 11.5 8 Z" fill="currentColor" />
    <path d="M 12 4.6 L 13.6 4.6 L 14.2 5.8 L 12 5.8 Z" fill="#FFFFFF" />
    <circle cx="6.5" cy="8.8" r="1.3" fill="currentColor" stroke="#FFFFFF" strokeWidth="0.5" />
    <circle cx="12.5" cy="8.8" r="1.3" fill="currentColor" stroke="#FFFFFF" strokeWidth="0.5" />
  </svg>
);



const SimilarRatingStars = ({ rating, idPrefix }: { rating: number; idPrefix: string }) => {
  const safePrefix = idPrefix.replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <div className="flex items-center gap-[1px] shrink-0" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((starIdx) => {
        const isFull = rating >= starIdx;
        const isHalf = !isFull && rating >= starIdx - 0.7;
        const gradId = `sim-star-${safePrefix}-${starIdx}`;
        return (
          <svg
            key={starIdx}
            viewBox="0 0 24 24"
            className="w-[11px] h-[11px] shrink-0"
            xmlns="http://www.w3.org/2000/svg"
          >
            {isHalf && (
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="50%" stopColor="#26a541" />
                  <stop offset="50%" stopColor="#d4d5d9" />
                </linearGradient>
              </defs>
            )}
            <path
              d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
              fill={isFull ? '#26a541' : isHalf ? `url(#${gradId})` : '#d4d5d9'}
            />
          </svg>
        );
      })}
    </div>
  );
};

interface SimilarProductsProps {
  currentProductId: string;
  categoryId: string;
  categoryName?: string;
  currentProductName?: string;
}

const SimilarProducts = ({ currentProductId, categoryId, categoryName, currentProductName = '' }: SimilarProductsProps) => {
  const [products, setProducts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchSimilarProducts = async () => {
      try {
        setLoading(true);
        const { products: processed } = await fetchStorefrontCatalog();

        if (processed) {
          // Filter out the current product
          const filtered = processed.filter((p: any) => p.id !== currentProductId);
          const formatted = filtered.map((item: any) => ({
            ...item,
            categoryName: item.categories?.name || categoryName || 'Kitchen',
            images: item.product_images?.length > 0 
              ? item.product_images.map((img: any) => proxyStorageUrl(img.image_url))
              : ['https://via.placeholder.com/600']
          }));
          const sameCategory = formatted.filter((p: any) => categoryId && p.category_id === categoryId);
          const otherCategory = formatted.filter((p: any) => !categoryId || p.category_id !== categoryId);
          setProducts([...sameCategory, ...otherCategory].slice(0, 18));
        }
      } catch (err) {
        console.error('Error fetching similar products:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSimilarProducts();
  }, [categoryId, currentProductId, categoryName, currentProductName]);

  const scrollRowRef = React.useRef<HTMLDivElement | null>(null);

  if (loading) {
    return (
      <div className="w-full bg-white pb-3 pt-1">
        <div className="bg-white w-full py-2.5 px-3.5 select-none">
          <h3 className="text-[16px] font-bold text-[#212121]">Similar Products</h3>
        </div>
        <div className="flex flex-row overflow-x-auto gap-2.5 px-3.5 pt-1 pb-2 no-scrollbar">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="w-[160px] min-w-[160px] h-[250px] bg-slate-100 animate-pulse rounded-[10px] shrink-0" />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) return null;

  const getByDateStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  })();

  return (
    <div className="w-full bg-white pb-3 pt-1 select-none">
      <div className="bg-white w-full py-2.5 px-3.5 select-none flex items-center justify-between">
        <h3 className="text-[16px] font-bold text-[#212121]">Similar Products</h3>
        <button
          type="button"
          onClick={() => scrollRowRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
          aria-label="Scroll similar products"
          className="w-8 h-8 rounded-full bg-[#212121] text-white flex items-center justify-center shrink-0 cursor-pointer border-none"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </div>
      <div
        ref={scrollRowRef}
        className="flex flex-row overflow-x-auto gap-2.5 px-3.5 pt-1 pb-2 no-scrollbar"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {products.map((item, idx) => {
          const imageUrl =
            item.product_images?.find((img: any) => img.is_featured)?.image_url ||
            item.product_images?.[0]?.image_url ||
            item.images?.[0] ||
            item.imageUrl ||
            'https://via.placeholder.com/300';
          const displayPrice = Number(item.price || 0);
          const displaySalePrice = Number(item.sale_price || item.salePrice || displayPrice);
          const discount =
            displaySalePrice > 0 && displayPrice > displaySalePrice
              ? Math.round(((displayPrice - displaySalePrice) / displayPrice) * 100)
              : 0;
          const rawRating = Number(item.average_rating ?? item.rating ?? 4.5);
          const ratingValue = Number.isFinite(rawRating) && rawRating > 0 && rawRating <= 5 ? rawRating : 4.5;
          const isEven = idx % 2 === 0;

          return (
            <div key={item.id} className="w-[160px] min-w-[160px] max-w-[160px] shrink-0 flex flex-col">
              <a
                href={`/product/${item.id}`}
                onClick={() => {
                  try {
                    sessionStorage.setItem(
                      `instant_product_${item.id}`,
                      JSON.stringify({
                        ...item,
                        image: imageUrl,
                        images: item.images?.length ? item.images : [imageUrl],
                      })
                    );
                  } catch {}
                }}
                className="flex flex-col w-full h-full text-left bg-white cursor-pointer overflow-hidden select-none no-underline"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="relative w-full h-[156px] rounded-[10px] overflow-hidden bg-[#f4f5f7] border border-[#eef0f4] flex items-center justify-center">
                  <img
                    src={imageUrl}
                    alt={item.name}
                    srcSet={buildMediaSrcSet(imageUrl)}
                    sizes="160px"
                    width={160}
                    height={156}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain bg-white"
                  />
                  <span className="absolute top-1.5 right-1.5 bg-[#f1f3f6] text-[#6b7280] text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] leading-none">
                    AD
                  </span>
                  <div className="absolute bottom-1.5 left-1.5 bg-white/95 rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-bold text-[#212121] flex items-center gap-0.5 shadow-2xs leading-none">
                    <span>{ratingValue.toFixed(1)}</span>
                    <span className="text-[#008c00] text-[10.5px]">★</span>
                  </div>
                </div>
                <div className="text-[12.5px] font-normal text-[#212121] leading-[1.32] line-clamp-2 min-h-[33px] mt-1.5 break-words">
                  {item.name}
                </div>
                {discount > 0 && (
                  <div className="text-[12.5px] font-bold text-[#008c00] mt-1 leading-none">
                    {discount}% OFF
                  </div>
                )}
                <div className="flex items-baseline gap-1.5 mt-1 leading-none">
                  {displayPrice > displaySalePrice && (
                    <span className="text-[12.5px] font-normal text-[#878787] line-through">
                      ₹{Math.round(displayPrice).toLocaleString('en-IN')}
                    </span>
                  )}
                  <span className="text-[13.5px] font-bold text-[#212121]">
                    ₹{Math.round(displaySalePrice).toLocaleString('en-IN')}
                  </span>
                </div>
                <div
                  className={`text-[11.5px] font-semibold mt-1 truncate ${
                    isEven ? 'text-[#008c00]' : 'text-[#2874f0]'
                  }`}
                >
                  {isEven ? 'Lowest price since launch' : 'Big Billion Days Price'}
                </div>
                <div className="text-[11.5px] text-[#757575] mt-0.5 leading-none">
                  Get it by {getByDateStr}
                </div>
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MoreProductsForYou = ({
  currentProductId,
  initialProducts,
}: {
  currentProductId: string;
  initialProducts?: any[];
}) => {
  const formatItems = React.useCallback(
    (items: any[]) =>
      items
        .filter((p: any) => p.id !== currentProductId)
        .map((item: any) => ({
          ...item,
          categoryName: item.categories?.name || 'Kitchen',
          images:
            item.product_images?.length > 0
              ? item.product_images.map((img: any) => proxyStorageUrl(img.image_url))
              : ['https://via.placeholder.com/600'],
        })),
    [currentProductId]
  );

  const [products, setProducts] = React.useState<any[]>(() =>
    initialProducts && initialProducts.length > 0 ? formatItems(initialProducts) : []
  );
  const [loading, setLoading] = React.useState(!(initialProducts && initialProducts.length > 0));

  React.useEffect(() => {
    if (initialProducts && initialProducts.length > 0) {
      setProducts(formatItems(initialProducts));
      setLoading(false);
      return;
    }

    const fetchAll = async () => {
      try {
        setLoading(true);
        const { products: processed } = await fetchStorefrontCatalog();

        if (processed) {
          setProducts(formatItems(processed));
        }
      } catch (err) {
        console.error('Error fetching more products:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [currentProductId, initialProducts, formatItems]);

  if (loading) return null;
  if (products.length === 0) return null;

  return (
    <div id="more-products-section" className="w-full bg-[#f1f3f6] pb-3">
      <div className="bg-white w-full py-3.5 px-4 select-none border-b border-slate-100">
        <h2 className="text-[16px] font-extrabold text-[#111111] tracking-tight">More products for you</h2>
      </div>
      <div className="grid grid-cols-2 gap-[6px] p-[6px] bg-[#f1f3f6]">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
};




const parseDescription = (desc: string) => {
  if (!desc) return { text: '', specs: [] };
  
  const cleanDesc = desc.replace(/\\n/g, '\n').replace(/\\r/g, '\r');
  const lines = cleanDesc.split('\n');
  const specs: { key: string; value: string }[] = [];
  const textLines: string[] = [];
  
  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) return;
    
    const parts = trimmed.split(/\s{2,}|\t/);
    if (parts.length >= 2) {
      specs.push({
        key: parts[0].trim(),
        value: parts[1].trim()
      });
    } else if (trimmed.includes(':') && !trimmed.startsWith('http')) {
      const colonIdx = trimmed.indexOf(':');
      const key = trimmed.substring(0, colonIdx).trim();
      const value = trimmed.substring(colonIdx + 1).trim();
      if (key && value && key.length < 35) {
        specs.push({ key, value });
      } else {
        textLines.push(trimmed);
      }
    } else if (trimmed.toLowerCase() !== 'about this product') {
      textLines.push(trimmed);
    }
  });
  
  return {
    text: textLines.join('\n'),
    specs
  };
};


const isApparelProduct = (prod: any): boolean => {
  if (!prod) return false;
  const name = (prod.name || '').toLowerCase();
  const desc = (prod.description || '').toLowerCase();
  const cat = (prod.categoryName || prod.categories?.name || '').toLowerCase();

  // Exclude non-apparel items
  if (
    name.includes('bottle jacket') || 
    name.includes('thermosteel') || 
    name.includes('cooker') || 
    name.includes('cooktop') ||
    name.includes('stove') || 
    name.includes('mixer') || 
    name.includes('speaker') || 
    name.includes('fan') || 
    name.includes('kettle') ||
    name.includes('swing') ||
    name.includes('watch') ||
    name.includes('power bank') ||
    name.includes('cream') ||
    name.includes('luggage') ||
    name.includes('trolley') ||
    name.includes('chopper') ||
    name.includes('dinner set') ||
    name.includes('casserole') ||
    name.includes('earbuds') ||
    name.includes('trimmer') ||
    name.includes('projector') ||
    name.includes('headphone')
  ) {
    return false;
  }

  const apparelKeywords = [
    'jacket', 'dress', 'shirt', 'tshirt', 't-shirt', 'kurti', 'kurtis',
    'hoodie', 'sweater', 'coat', 'blazer', 'gown', 'jeans',
    'cloth', 'apparel', 'clothing', 'fashion', 'wear', 'saree', 'suit',
    'lehenga', 'pant', 'trouser', 'sherwani', 'dhoti', 'tracksuit'
  ];

  return apparelKeywords.some(k => name.includes(k) || cat.includes(k) || desc.includes(k)) ||
    /\btop\b/i.test(name) || /\btops\b/i.test(name);
};

export default function ProductDetailClient() {
  const router = useRouter();
  const pathname = usePathname();
  const routeParams = useParams();
  const id = React.useMemo(() => {
    if (typeof window !== 'undefined') {
      const m = window.location.pathname.match(/^\/product\/([^/?#]+)/);
      if (m && m[1] && m[1] !== '_') return decodeURIComponent(m[1]);
    }
    if (pathname) {
      const m = pathname.match(/^\/product\/([^/?#]+)/);
      if (m && m[1] && m[1] !== '_') return decodeURIComponent(m[1]);
    }
    const paramId = Array.isArray(routeParams?.id) ? routeParams.id[0] : routeParams?.id;
    return paramId && paramId !== '_' ? String(paramId) : '';
  }, [pathname, routeParams]);
  const [product, setProduct] = React.useState<any>(null);
  const [catalogProducts, setCatalogProducts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedImage, setSelectedImage] = React.useState(0);
  const [isInCart, setIsInCart] = React.useState(false);
  const [cartCount, setCartCount] = React.useState(0);
  const [showFullTitle, setShowFullTitle] = React.useState(false);
  const [orderedCount, setOrderedCount] = React.useState<number>(() => getBaseProductOrderCount(id || 'product'));
  const trackedVisitorIdsRef = React.useRef<Set<string>>(new Set());
  const [selectedSize, setSelectedSize] = React.useState<string>('M');
  const [selectedVariantId, setSelectedVariantId] = React.useState<string | null>(null);
  const [variants, setVariants] = React.useState<any[]>([]);
  const [showSizeChart, setShowSizeChart] = React.useState<boolean>(false);
  const [loaderMounted, setLoaderMounted] = React.useState<boolean>(true);
  const [loaderHidden, setLoaderHidden] = React.useState<boolean>(false);
  const loadStartRef = React.useRef<number>(Date.now());

  React.useEffect(() => {
    loadStartRef.current = Date.now();
    setLoaderMounted(true);
    setLoaderHidden(false);
  }, [id]);

  React.useEffect(() => {
    if (loading) return;
    setLoaderHidden(true);
    setLoaderMounted(false);
  }, [loading, id]);

  // Header visibility scroll states
  const [showHeader, setShowHeader] = React.useState(true);
  const [lastScrollY, setLastScrollY] = React.useState(0);
  
  // Synchronized countdown timer shared across homepage, product, checkout, and payment pages
  const offerSeconds = useSharedOfferTimer();


  const getDeliveryDateStr = () => {
    if (!product) return '';
    return getDynamicDeliveryDate(product.id);
  };

  const getDynamicHighlights = () => {
    if (!product) return [];
    
    // 1. If we have parsed specs, use them as highlights (format as "Key: Value")!
    const { specs } = parseDescription(product.description || '');
    if (specs.length > 0) {
      // Return first 5 specs to avoid cluttering highlights
      return specs.slice(0, 5).map(s => `${s.key}: ${s.value}`);
    }
    
    // 2. Category-based or product name-based default highlights
    const lowerName = (product.name || '').toLowerCase();
    const catName = (product.categoryName || '').toLowerCase();
    
    if (lowerName.includes('luggage') || lowerName.includes('bag') || catName.includes('luggage') || catName.includes('bag')) {
      return [
        "Premium Travel Gear",
        "Smooth 360° Spinner Wheels",
        "Highly Durable Shell",
        "Secure Combination Lock",
        "Spacious Compartments"
      ];
    }
    
    if (lowerName.includes('stove') || lowerName.includes('burner') || catName.includes('stove') || catName.includes('burner') || catName.includes('hob')) {
      return [
        "High Thermal Efficiency",
        "Spill-Proof Glass Top",
        "Heavy Duty Pan Support",
        "Easy to Clean Surface",
        "Sturdy Brass Burners"
      ];
    }
    
    if (lowerName.includes('mixer') || lowerName.includes('grinder') || catName.includes('mixer') || catName.includes('grinder')) {
      return [
        "Powerful High-Speed Motor",
        "Stainless Steel Heavy Jars",
        "Leak-Proof Secure Lids",
        "Ergonomic Easy-Grip Handles",
        "Vibration-Free Suction Feet"
      ];
    }
    
    if (lowerName.includes('cooker') || catName.includes('cooker')) {
      return [
        "Premium Food Grade Metal",
        "Double Safety Valve System",
        "Heavy Induction & Gas Base",
        "Comfortable Cool-Touch Grips",
        "Fast & Efficient Cooking"
      ];
    }
    
    return [
      "Premium Build Quality",
      "Ergonomic Design",
      "Easy to Clean",
      "Modern Aesthetics",
      "1 Year Warranty"
    ];
  };
  
  // Swipe Handlers (Supports both Touch swipe and Mouse drag swipe!)
  const swipeStartX = React.useRef<number | null>(null);
  const isDragging = React.useRef<boolean>(false);

  const handleSwipeStart = (clientX: number) => {
    swipeStartX.current = clientX;
    isDragging.current = true;
  };

  const handleSwipeEnd = (clientX: number) => {
    if (swipeStartX.current === null || !product || !product.images || product.images.length <= 1) return;
    const diffX = swipeStartX.current - clientX; // positive = swiped left, negative = swiped right
    const threshold = 50;

    if (Math.abs(diffX) > threshold) {
      if (diffX > 0) {
        // Swipe left -> Next image
        setSelectedImage((prev) => (prev + 1) % product.images.length);
      } else {
        // Swipe right -> Prev image
        setSelectedImage((prev) => (prev - 1 + product.images.length) % product.images.length);
      }
    }
    swipeStartX.current = null;
    isDragging.current = false;
  };

  // Auto Slider Effect
  React.useEffect(() => {
    if (!product || !product.images || product.images.length <= 1) return;

    const interval = setInterval(() => {
      setSelectedImage((prev) => (prev + 1) % product.images.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [product, selectedImage]);

  // Dynamic Sponsored AD Product (Different product per product page)
  const [detailsOpen, setDetailsOpen] = React.useState(true);
  const [detailsTab, setDetailsTab] = React.useState<'showcase' | 'specifications' | 'description'>('showcase');
  const [showAllShowcaseImages, setShowAllShowcaseImages] = React.useState(false);
  const [ratingsOpen, setRatingsOpen] = React.useState(true);
  const [showAllReviewsModal, setShowAllReviewsModal] = React.useState(false);
  const [reviewAspectFilter, setReviewAspectFilter] = React.useState('Overall');
  const [reviewSortBy, setReviewSortBy] = React.useState<'helpful' | 'latest' | 'positive' | 'negative'>('helpful');
  const [adProduct, setAdProduct] = React.useState<any>(null);
  React.useEffect(() => {
    let active = true;
    const extractAdImg = (p: any): string => {
      if (p?.image_url) return p.image_url;
      if (Array.isArray(p?.product_images) && p.product_images.length > 0) {
        const feat = p.product_images.find((im: any) => im?.is_featured);
        return feat?.image_url || p.product_images[0]?.image_url || '';
      }
      if (Array.isArray(p?.images) && p.images[0]) return p.images[0];
      return '';
    };
    fetch('/api/storefront/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.products)) return;
        const candidates = data.products.filter(
          (p: any) => String(p.id) !== String(id) && p.name && Boolean(extractAdImg(p))
        );
        if (candidates.length === 0) return;
        let hash = 0;
        const idStr = String(id || '');
        for (let i = 0; i < idStr.length; i++) {
          hash = (hash * 31 + idStr.charCodeAt(i)) >>> 0;
        }
        const chosen = candidates[hash % candidates.length];
        setAdProduct({ ...chosen, _adImg: extractAdImg(chosen) });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id]);

  // Share Handler - always share/copy the Home Offer URL
  const handleShare = async () => {
    const homeOfferUrl = `${window.location.origin}${HOME_OFFER_PATH}`;
    const shareData = {
      title: 'Flipkart',
      text: product ? `Flipkart - ${product.name}` : 'Big Discounts & Fast Delivery',
      url: homeOfferUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(homeOfferUrl);
        alert('Offer link copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  // Download Image Handler
  const handleDownloadImage = async () => {
    if (!product || !product.images || product.images.length === 0) return;
    const imageUrl = product.images[selectedImage];
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const filename = `${product.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_image_${selectedImage + 1}.jpg`;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      // Fallback: open image in a new tab if fetch fails due to CORS
      window.open(imageUrl, '_blank');
    }
  };

  // Long-press (click and hold) detection state
  const longPressTimer = React.useRef<any>(null);

  const startLongPress = React.useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
    longPressTimer.current = setTimeout(() => {
      handleDownloadImage();
      if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate(50);
      }
    }, 600);
  }, [product, selectedImage]);

  const cancelLongPress = React.useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);


  
  // Review modals & list state
  const [showRateModal, setShowRateModal] = React.useState(false);
  const [visibleReviewsCount, setVisibleReviewsCount] = React.useState(4);
  const [customReviews, setCustomReviews] = React.useState<ProductReviewItem[]>([]);
  const [previewReviewImage, setPreviewReviewImage] = React.useState<string | null>(null);
  const [reviewForm, setReviewForm] = React.useState({
    rating: 5,
    title: '',
    comment: '',
    reviewerName: '',
    location: '',
    imageUrl: '',
    uploadingImage: false
  });

  const reviewBundle = React.useMemo(
    () =>
      getProductReviewsBundle({
        id,
        name: product?.name,
        categoryName: product?.categoryName,
        image: product?.image,
        images: product?.images
      }),
    [id, product?.name, product?.categoryName, product?.image, product?.images]
  );

  const combinedReviews = React.useMemo(
    () => [...customReviews, ...reviewBundle.reviews],
    [customReviews, reviewBundle.reviews]
  );

  const fetchReviews = async () => {
    try {
      // Load user-submitted reviews saved locally for this product
      try {
        const saved = localStorage.getItem(`custom_product_reviews_${id}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setCustomReviews(parsed.map((item: any) => ({ ...item, dateLabel: 'Today' as const })));
          }
        }
      } catch (storageErr) {
        console.error('Error loading local reviews:', storageErr);
      }
    } catch (err) {
      console.error('Error initializing reviews:', err);
    }
  };

  const handleReviewImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setReviewForm(prev => ({ ...prev, uploadingImage: true }));
    try {
      const file = await compressImageForUpload(files[0]);
      const variant400 = await create400wVariant(file);
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

      const formData = new FormData();
      formData.append('file', file);
      if (variant400) {
        formData.append('variant400', variant400);
      }
      formData.append('filename', fileName);
      formData.append('bucket', 'kitchenproduct');
      formData.append('folder', 'reviews');

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.success) {
        throw new Error(uploadData.error || 'Failed to upload image');
      }

      const publicUrl = uploadData.publicUrl;

      setReviewForm(prev => ({ ...prev, imageUrl: publicUrl }));
    } catch (error: any) {
      console.error('Review image upload error:', error);
      alert('Error uploading image: ' + error.message);
    } finally {
      setReviewForm(prev => ({ ...prev, uploadingImage: false }));
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.reviewerName.trim()) {
      alert('Please enter your name.');
      return;
    }

    const newReview: ProductReviewItem = {
      id: `custom-${id}-${Date.now()}`,
      rating: reviewForm.rating,
      title: reviewForm.title.trim() || 'Excellent product',
      comment: reviewForm.comment.trim() || `Very happy with ${product?.name || 'this product'}. Value for money!`,
      reviewer_name: reviewForm.reviewerName.trim(),
      location: reviewForm.location.trim()
        ? `Certified Buyer, ${reviewForm.location.trim()}`
        : 'Certified Buyer',
      likes: 1,
      dislikes: 0,
      image_url: reviewForm.imageUrl || null,
      dateLabel: 'Today'
    };

    const updatedCustom = [newReview, ...customReviews];
    setCustomReviews(updatedCustom);
    try {
      localStorage.setItem(`custom_product_reviews_${id}`, JSON.stringify(updatedCustom));
    } catch (storageErr) {
      console.error('Error saving custom review:', storageErr);
    }

    setShowRateModal(false);
    setReviewForm({
      rating: 5,
      title: '',
      comment: '',
      reviewerName: '',
      location: '',
      imageUrl: '',
      uploadingImage: false
    });
  };

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const visitKey = `order_count_visited_${id}`;
      let isNewVisitor = false;
      if (id && !trackedVisitorIdsRef.current.has(id)) {
        try {
          isNewVisitor = !localStorage.getItem(visitKey);
        } catch {
          isNewVisitor = true;
        }
        if (isNewVisitor) {
          trackedVisitorIdsRef.current.add(id);
        }
      }

      const [{ product: data, variants: vData, orderedCount: serverOrderedCount }, catalogRes] = await Promise.all([
        fetchStorefrontProduct(id, { trackNewVisitor: isNewVisitor }),
        fetchStorefrontCatalog().catch(() => null),
      ]);

      if (typeof serverOrderedCount === 'number' && serverOrderedCount > 0) {
        setOrderedCount(serverOrderedCount);
        if (isNewVisitor) {
          try {
            localStorage.setItem(visitKey, '1');
          } catch {}
        }
      } else if (id) {
        setOrderedCount(getBaseProductOrderCount(id));
      }

      if (catalogRes?.products) {
        setCatalogProducts(catalogRes.products);
      }

      if (data) {
        const catalogMatch = catalogRes?.products?.find((p: any) => p.id === id);
        const merged = catalogMatch
          ? {
              ...data,
              is_trending: catalogMatch.is_trending,
              is_new_arrival: catalogMatch.is_new_arrival,
              is_best_seller: catalogMatch.is_best_seller,
            }
          : data;

        const rawImage = merged.image || merged.product_images?.[0]?.image_url || '';
        const proxiedImage = rawImage ? proxyStorageUrl(rawImage) : '';
        const proxiedImages =
          merged.product_images?.length > 0
            ? merged.product_images.map((img: any) => proxyStorageUrl(img.image_url))
            : proxiedImage
              ? [proxiedImage]
              : ['https://via.placeholder.com/600'];

        setProduct({
          ...merged,
          categoryName: merged.categories?.name || 'Kitchen',
          image: proxiedImage,
          images: proxiedImages,
        });
      }

      if (vData && vData.length > 0) {
        setVariants(vData);
        const defaultVar = vData.find((v: any) => v.value === 'M') || vData[0];
        if (defaultVar) {
          setSelectedSize(defaultVar.value);
          setSelectedVariantId(defaultVar.id);
        }
      }
    } catch (err) {
      console.error('Error fetching product details:', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    window.scrollTo(0, 0);
    try {
      const instantRaw = sessionStorage.getItem(`instant_product_${id}`);
      if (instantRaw) {
        const instantProd = JSON.parse(instantRaw);
        if (instantProd && instantProd.name) {
          setProduct(instantProd);
          setSelectedImage(0);
          setLoading(false);
          setLoaderHidden(true);
          setLoaderMounted(false);
        }
      }
    } catch {}
    fetchProduct();
    fetchReviews();

    // Check if current item is already in localStorage cart
    const cached = localStorage.getItem('cart_items');
    if (cached) {
      try {
        const cartList = JSON.parse(cached);
        setIsInCart(cartList.some((item: any) => item.id === id));
        setCartCount(cartList.length);
      } catch (e) {
        console.error(e);
      }
    }

    const handleStorageChange = () => {
      const cachedList = localStorage.getItem('cart_items');
      if (cachedList) {
        try {
          const parsed = JSON.parse(cachedList);
          setCartCount(parsed.length);
          setIsInCart(parsed.some((item: any) => item.id === id));
        } catch (e) {
          console.error(e);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [id]);

  React.useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        setShowHeader(false);
      } else {
        setShowHeader(true);
      }
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [lastScrollY]);

  const isApparel = isApparelProduct(product) || (variants && variants.length > 0 && variants.some((v: any) => v.name?.toLowerCase() === 'size'));

  const handleBuyNow = () => {
    try {
      const img = (Array.isArray(product?.images) && (product.images[selectedImage] || product.images[0])) || product?.image || product?.image_url || product?.imageUrl || product?.product_images?.[0]?.image_url || '';
      const chosenSize = isApparel ? (selectedSize || 'M') : undefined;
      const chosenVariantId = isApparel ? (selectedVariantId || variants.find((v: any) => v.value === chosenSize)?.id) : undefined;

      localStorage.setItem('data', JSON.stringify({
        name: product?.name,
        image: img,
        imageUrl: img,
        size: chosenSize
      }));
      if (chosenSize) {
        localStorage.setItem('selected_size', chosenSize);
      }
      if (chosenVariantId) {
        localStorage.setItem('selected_variant_id', chosenVariantId);
      }
      try {
        sessionStorage.setItem('last_checkout_product_id', String(product.id));
      } catch {}

      const sizeParam = chosenSize ? `&size=${encodeURIComponent(chosenSize)}` : '';
      const variantParam = chosenVariantId ? `&variantId=${encodeURIComponent(chosenVariantId)}` : '';
      router.push(`/checkout?productId=${product.id}${sizeParam}${variantParam}`);
    } catch (e) {
      router.push(`/checkout?productId=${product?.id}`);
    }
  };

  const handleAddToCart = () => {
    try {
      const img = (Array.isArray(product?.images) && (product.images[selectedImage] || product.images[0])) || product?.image || product?.image_url || product?.imageUrl || product?.product_images?.[0]?.image_url || '';
      const chosenSize = isApparel ? (selectedSize || 'M') : undefined;
      const chosenVariantId = isApparel ? (selectedVariantId || variants.find((v: any) => v.value === chosenSize)?.id) : undefined;

      localStorage.setItem('data', JSON.stringify({
        name: product?.name,
        image: img,
        imageUrl: img,
        size: chosenSize
      }));
      if (chosenSize) {
        localStorage.setItem('selected_size', chosenSize);
      }
      if (chosenVariantId) {
        localStorage.setItem('selected_variant_id', chosenVariantId);
      }

      // Add to cart_items in localStorage
      const existingCart = localStorage.getItem('cart_items');
      let cart = existingCart ? JSON.parse(existingCart) : [];
      if (!Array.isArray(cart)) cart = [];

      const cartItem = {
        id: product.id,
        productId: product.id,
        name: product.name,
        price: product.price,
        salePrice: product.sale_price || product.price,
        imageUrl: img,
        image: img,
        quantity: 1,
        size: chosenSize,
        variantId: chosenVariantId
      };

      const existingIndex = cart.findIndex((it: any) => it.id === product.id && it.size === chosenSize);
      if (existingIndex > -1) {
        cart[existingIndex].quantity = (cart[existingIndex].quantity || 1) + 1;
      } else {
        cart.push(cartItem);
      }

      localStorage.setItem('cart_items', JSON.stringify(cart));
      setIsInCart(true);
      setCartCount(cart.length);
      try {
        sessionStorage.setItem('last_checkout_product_id', String(product.id));
      } catch {}

      const sizeParam = chosenSize ? `&size=${encodeURIComponent(chosenSize)}` : '';
      const variantParam = chosenVariantId ? `&variantId=${encodeURIComponent(chosenVariantId)}` : '';
      router.push(`/checkout?productId=${product.id}${sizeParam}${variantParam}`);
    } catch (e) {
      router.push(`/checkout?productId=${product?.id}`);
    }
  };

  if (loading) {
    return <ProductPreloaderShell />;
  }

  if (!product) return <div className="p-10 text-center bg-[#f1f3f6] min-h-screen">Product not found</div>;

  const displayPrice = product.price || 0;
  const displaySalePrice = product.sale_price || displayPrice;
  const discount = displaySalePrice < displayPrice ? Math.round(((displayPrice - displaySalePrice) / displayPrice) * 100) : 0;

  return (
    <div className={`flex flex-col bg-[#f1f3f6] min-h-screen ${isApparel ? 'pb-[115px]' : 'pb-[72px]'} items-center`}>
      {loaderMounted ? (
        <div
          id="productLoader"
          className={`product-loader-overlay${loaderHidden ? ' is-hidden' : ''}`}
        >
          <div className="product-loader-ring" />
        </div>
      ) : null}
      <div className="w-full max-w-[460px] bg-white min-h-screen flex flex-col shadow-md relative">
        {/* Top Header matching Flipkart Lite blue bar */}
        <div className={`sticky top-0 z-50 flex items-center justify-between px-3.5 py-2 bg-[#2874f0] text-white shadow-sm select-none h-[52px] w-full transition-transform duration-300 ${showHeader ? 'translate-y-0' : '-translate-y-full'}`}>
           <div className="flex items-center gap-3">
             <button 
                onClick={() => {
                  if (window.history.length > 1) {
                    router.back();
                  } else {
                    router.push(HOME_OFFER_PATH);
                  }
                }}
                aria-label="Go back"
                className="flex items-center justify-center p-1 cursor-pointer active:scale-95 transition-all rounded-full hover:bg-white/10"
              >
                <svg width="20" height="17" viewBox="0 0 19 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.556 7.847H1M7.45 1L1 7.877l6.45 6.817" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"></path>
                </svg>
              </button>
             <Link href={HOME_OFFER_PATH} className="flex flex-col leading-none no-underline">
               <div className="flex items-start gap-1">
                 <span className="text-[18px] font-extrabold italic tracking-tight text-white">Flipkart</span>
                 <span className="text-[10px] font-medium text-white/90 mt-0.5">Lite</span>
               </div>
               <div className="flex items-center gap-0.5 text-[10px] italic font-medium text-white/95 -mt-0.5">
                 <span>Explore</span>
                 <span className="text-[#ffe500] font-bold">Plus</span>
                 <svg width="10" height="10" viewBox="0 0 24 24" fill="#ffe500" aria-hidden="true">
                   <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" />
                 </svg>
               </div>
             </Link>
           </div>
           
           <div className="flex items-center">
              <NoPrefetchLink
                href="/cart"
                className="relative flex items-center justify-center h-8 w-8 text-white no-underline"
                aria-label="Cart"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="white" aria-hidden="true">
                  <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
                </svg>
              </NoPrefetchLink>
           </div>
        </div>

        <div className="w-full flex flex-col">
          {/* Sponsored AD Strip (Different product per product page) */}
          {adProduct && (() => {
            const adImg = adProduct._adImg || adProduct.image_url || (Array.isArray(adProduct.images) ? adProduct.images[0] : '') || '';
            const adMrp = Number(adProduct.price || 0);
            const adSale = Number(adProduct.sale_price || adProduct.price || 0);
            const adDisc = adMrp > adSale ? Math.round(((adMrp - adSale) / adMrp) * 100) : 0;
            return (
              <a
                href={`/product/${adProduct.id}`}
                className="w-full bg-[#f8f9fa] border-b border-[#ebedf0] px-3 py-2 flex items-center gap-2.5 no-underline select-none"
              >
                <div className="w-[38px] h-[38px] rounded-[6px] bg-white border border-[#e4e7ed] p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                  {adImg && (
                    <img
                      src={adImg}
                      alt={adProduct.name}
                      width={38}
                      height={38}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12.5px] font-medium text-[#212121] truncate leading-tight">
                    {adProduct.name}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 leading-none">
                    {adDisc > 0 && (
                      <span className="text-[12px] font-semibold text-[#008c00]">↓ {adDisc}%</span>
                    )}
                    {adMrp > adSale && (
                      <span className="text-[12px] text-[#878787] line-through">₹{Math.round(adMrp).toLocaleString('en-IN')}</span>
                    )}
                    <span className="text-[13px] font-bold text-[#212121]">₹{Math.round(adSale).toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <span className="bg-[#e4e6eb] text-[#6b7280] text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] shrink-0">
                  AD
                </span>
              </a>
            );
          })()}

           {/* Image Section */}
           <div className="relative bg-white pt-2 pb-4 flex flex-col items-center border-b border-slate-100 w-full">
            {/* Wishlist Button (Top-Right) */}
            <button className="absolute top-4 right-4 z-10 h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-md active:scale-90 transition-transform border border-slate-100">
              <Heart className="h-5 w-5 text-slate-400" />
            </button>

            {/* Share Button (Top-Right stacked vertically, just like the Flpkart app layout!) */}
            <button 
              onClick={handleShare}
              aria-label="Share product"
              className="absolute top-16 right-4 z-10 h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-md active:scale-90 transition-transform hover:bg-slate-50 border border-slate-100"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-slate-500 fill-current">
                <path d="M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11.1z" />
              </svg>
            </button>

            {/* Swipable Carousel container with click-and-hold (long press) auto download */}
            <div 
              onTouchStart={(e) => {
                handleSwipeStart(e.touches[0].clientX);
                startLongPress();
              }}
              onTouchMove={() => {
                cancelLongPress();
              }}
              onTouchEnd={(e) => {
                handleSwipeEnd(e.changedTouches[0].clientX);
                cancelLongPress();
              }}
              onMouseDown={(e) => {
                handleSwipeStart(e.clientX);
                startLongPress();
              }}
              onMouseMove={() => {
                cancelLongPress();
              }}
              onMouseUp={(e) => {
                handleSwipeEnd(e.clientX);
                cancelLongPress();
              }}
              onMouseLeave={(e) => {
                cancelLongPress();
                if (isDragging.current) {
                  handleSwipeEnd(e.clientX);
                }
              }}
              className="relative aspect-square w-full max-w-[400px] overflow-hidden cursor-grab active:cursor-grabbing select-none flex items-center justify-center"
              title="Click and hold to download image"
            >
              <AnimatePresence initial={false} mode="wait">
                <motion.div
                  key={selectedImage}
                  initial={{ opacity: 0.8, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0.8, x: -50 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="relative w-full h-full"
                >
                  <img
                    src={product.images[selectedImage]}
                    alt={product.name}
                    srcSet={buildMediaSrcSet(product.images[selectedImage])}
                    sizes="(max-width: 460px) 100vw, 400px"
                    width={400}
                    height={400}
                    loading={selectedImage === 0 ? 'eager' : 'lazy'}
                    fetchPriority={selectedImage === 0 ? 'high' : 'auto'}
                    decoding="async"
                    className="w-full h-full object-contain p-4 pointer-events-none"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
            {/* Pagination Dots */}
            {product.images.length > 1 && (
              <div className="flex items-center gap-2 mt-4">
                 {product.images.map((_: any, i: number) => (
                   <div key={i} className={cn("rounded-full", selectedImage === i ? "w-2 h-2 bg-[#2874f0]" : "w-1.5 h-1.5 bg-slate-300")} />
                 ))}
              </div>
            )}
           </div>

            {/* Product Info Section */}
            <div className="bg-white flex flex-col">
            {/* product-data1 block */}
            <div className="product-data1 bg-white pt-1 !mt-0">

              <div className="product-title text-[#212121]">
                {product.name.length > 55 && !showFullTitle ? (
                  <>
                    {product.name.substring(0, 52)}...
                    <button 
                      onClick={() => setShowFullTitle(true)}
                      className="text-[#2874f0] font-black text-[12px] cursor-pointer ml-1 select-none hover:underline focus:outline-none"
                    >
                      More
                    </button>
                  </>
                ) : (
                  <>
                    {product.name}
                    {product.name.length > 55 && showFullTitle && (
                      <button 
                        onClick={() => setShowFullTitle(false)}
                        className="text-[#2874f0] font-black text-[12px] cursor-pointer ml-1 select-none hover:underline focus:outline-none block mt-1"
                      >
                        Less
                      </button>
                    )}
                  </>
                )}
              </div>
              
              {/* Ratings Badge Pill + Reviews Count + Assured Row */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  const el = document.getElementById('ratings-reviews');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const el = document.getElementById('ratings-reviews');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="flex items-center gap-2 my-[6px] select-none cursor-pointer w-full"
              >
                <span className="bg-[#388e3c] text-white text-[12px] font-bold px-[7px] py-[2px] rounded-[4px] inline-flex items-center gap-[3px] shrink-0 leading-tight">
                  <span>{product.rating ? Number(product.rating).toFixed(1) : '4.5'}</span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="11"
                    height="11"
                    fill="#ffffff"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  >
                    <path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z" />
                  </svg>
                </span>
                <span className="text-[13px] font-medium text-[#878787] whitespace-nowrap">
                  {(product.reviews_count && Number(product.reviews_count) > 0
                    ? Number(product.reviews_count)
                    : reviewBundle.totalRatings) || 500}{' '}
                  Ratings &amp; Reviews
                </span>
                <img
                  src="/fa_62673a.png"
                  alt="Assured"
                  width={109}
                  height={32}
                  loading="lazy"
                  decoding="async"
                  className="h-[19px] w-auto object-contain select-none ml-auto shrink-0"
                />
              </div>

              <div className="p-pricedet">
                {discount > 0 && <span className="discount">{discount}% off</span>}
                {discount > 0 && <span className="mrp">₹{Math.round(displayPrice).toLocaleString('en-IN')}</span>}
                <span className="price">₹{Math.round(displaySalePrice).toLocaleString('en-IN')}</span>
              </div>

              {/* Packaging & Free delivery subtext */}
              <div className="mt-2 text-[13.5px] text-slate-800 leading-normal font-medium select-none">
                <div>+ <del className="text-slate-400">₹99</del> Secured Packaging Free</div>
                <div className="mt-1 font-normal text-[#212121]">
                  Free delivery by <strong className="font-bold text-[#212121]">2 Days</strong>
                </div>
              </div>
            </div>

            {/* WOW! DEAL + Exchange + Instant Loan Offers (Matches Flipkart mobile screenshot) */}
            <div className="mx-2.5 mt-2.5 rounded-[14px] bg-[#e9f2ff] p-3 select-none">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/images/fk_offers/wow-deal.png"
                    alt="WOW! DEAL"
                    width={88}
                    height={48}
                    loading="lazy"
                    decoding="async"
                    className="h-[34px] w-auto object-contain shrink-0"
                  />
                  <span className="text-[17px] font-bold text-[#212121]">
                    Buy at ₹{Math.round(displaySalePrice).toLocaleString('en-IN')}
                  </span>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4a4a4a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </div>

              {/* Instant Loan Offers Card */}
              <div className="bg-white rounded-[10px] p-3 mt-2.5">
                <div className="text-[12px] font-medium text-[#555555] mb-2">Instant loan offers</div>
                <div className="rounded-[10px] border border-[#e4e7ed] overflow-hidden bg-white">
                  <div className="bg-[#eadca6] text-[#4a3b10] text-[11px] font-semibold px-2.5 py-0.5 rounded-br-[8px] inline-block">
                    Best value for you
                  </div>
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src="/images/fk_offers/pay-later.png"
                        alt="Pay Later"
                        width={38}
                        height={38}
                        loading="lazy"
                        decoding="async"
                        className="w-[34px] h-[34px] rounded-[6px] object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold text-[#212121] leading-tight">₹100 off</div>
                        <div className="text-[12px] text-[#555555] leading-tight mt-0.5">Flipkart Finance</div>
                      </div>
                    </div>
                    <span className="text-[13.5px] font-semibold text-[#2874f0] shrink-0">Apply</span>
                  </div>
                  <div className="bg-[#fafafa] border-t border-[#f0f0f0] px-3 py-2 flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#212121]">Flipkart Pay Later</span>
                    <span className="text-[#555555]">Know more &rsaquo;</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Apply for Card, EMI and Pay Later */}
            <div className="mx-2.5 mt-2.5 rounded-[14px] bg-[#f4f5f7] p-3 select-none">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[14px] font-bold text-[#212121]">Apply for Card, EMI and Pay Later</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4a4a4a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </div>
              <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar">
                <div className="min-w-[258px] bg-white rounded-[10px] p-3 border border-[#e4e7ed] flex items-center gap-3 shrink-0">
                  <img
                    src="/images/fk_offers/axis-card.png"
                    alt="Flipkart Axis Bank Credit Card"
                    width={56}
                    height={42}
                    loading="lazy"
                    decoding="async"
                    className="w-[48px] h-[34px] rounded-[4px] object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#212121] truncate">5% Cashback | ₹1,500...</div>
                    <div className="text-[11.5px] text-[#555555] truncate mt-0.5">Flipkart Axis Bank Credit...</div>
                    <div className="text-[12.5px] font-semibold text-[#2874f0] mt-1">Apply Now</div>
                  </div>
                </div>

                <div className="min-w-[210px] bg-white rounded-[10px] p-3 border border-[#e4e7ed] flex items-center gap-3 shrink-0">
                  <img
                    src="/images/fk_offers/fk-emi.png"
                    alt="Flipkart EMI"
                    width={48}
                    height={56}
                    loading="lazy"
                    decoding="async"
                    className="w-[38px] h-[44px] object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#212121] truncate">Activate EMI</div>
                    <div className="text-[11.5px] text-[#555555] truncate mt-0.5">₹1,000 Instant Limit</div>
                    <div className="text-[12.5px] font-semibold text-[#2874f0] mt-1">Check Now</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional benefits on this purchase */}
            <div className="mx-2.5 mt-2.5 mb-2 rounded-[14px] bg-[#f4f5f7] p-3 select-none">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[14px] font-bold text-[#212121]">Additional benefits on this purchase</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4a4a4a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </div>
              <div className="bg-white rounded-[10px] px-3 py-2.5 border border-[#e4e7ed] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center justify-center w-6 h-4 rounded-[3px] bg-[#e91e8c] text-white text-[10px] font-black shrink-0">
                    %
                  </span>
                  <span className="text-[13px] font-medium text-[#212121] truncate">
                    Unlock special coupon • 10% off
                  </span>
                </div>
                <span className="text-[#555555] text-[15px] leading-none shrink-0">&rsaquo;</span>
              </div>
            </div>

            {/* Size Selector for Clothing / Dress / Jackets */}
            {isApparel && (
              <div id="size-selector-section" className="w-full bg-white mt-2 p-3.5 border border-slate-200 rounded-[6px] shadow-xs select-none">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-bold text-[#212121]">Select Size</span>
                    {selectedSize && (
                      <span className="text-[11.5px] font-black text-[#2874f0] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                        Size: {selectedSize}
                      </span>
                    )}
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setShowSizeChart(true)}
                    className="text-[12px] font-bold text-[#2874f0] flex items-center gap-1 cursor-pointer hover:underline bg-transparent border-none p-0"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12h20M7 12v-3M12 12v-5M17 12v-3M2 7h20v10H2z"/></svg>
                    Size Chart
                  </button>
                </div>
                
                <div className="flex items-center gap-2 flex-wrap">
                  {['S', 'M', 'L', 'XL', 'XXL', 'XXXL'].map((sz) => {
                    const isSelected = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setSelectedSize(sz);
                          const variant = variants.find(v => v.value === sz);
                          if (variant) {
                            setSelectedVariantId(variant.id);
                          }
                        }}
                        className={cn(
                          "min-w-[48px] h-11 px-3.5 rounded-[4px] font-extrabold text-[13px] flex items-center justify-center transition-all cursor-pointer active:scale-95",
                          isSelected
                            ? "bg-[#2874f0] text-white border-2 border-[#2874f0] shadow-sm ring-2 ring-blue-200"
                            : "bg-white text-slate-800 border border-slate-300 hover:border-slate-500 hover:bg-slate-50"
                        )}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. Trust Badges */}
            <div className="w-full bg-[#f1f2f4] mt-3 select-none">
              <div className="w-full bg-white px-[6px] py-[12px] flex flex-row items-center justify-evenly border-t border-slate-200/70">
                {/* 7 days Replacement */}
                <div className="w-1/3 flex flex-col items-center px-[3px]">
                  <img
                    src="/uploads/ref_replacement.webp"
                    alt="7 days Replacement"
                    width={30}
                    height={30}
                    loading="lazy"
                    decoding="async"
                    className="w-[30px] h-[30px] object-contain mb-[12px]"
                  />
                  <span className="text-[12px] font-normal leading-[16px] tracking-[0.3px] text-[#111112] text-center">
                    7 days Replacement
                  </span>
                </div>

                {/* No Cash On Delivery */}
                <div className="w-1/3 flex flex-col items-center px-[3px]">
                  <img
                    src="/uploads/ref_non_cod.webp"
                    alt="No Cash On Delivery"
                    width={30}
                    height={30}
                    loading="lazy"
                    decoding="async"
                    className="w-[30px] h-[30px] object-contain mb-[12px]"
                  />
                  <span className="text-[12px] font-normal leading-[16px] tracking-[0.3px] text-[#111112] text-center">
                    No Cash On Delivery
                  </span>
                </div>

                {/* F-Assured */}
                <div className="w-1/3 flex flex-col items-center px-[3px]">
                  <img
                    src="/uploads/ref_assured.png"
                    alt="F-Assured"
                    width={80}
                    height={21}
                    loading="lazy"
                    decoding="async"
                    className="w-[80px] h-auto object-contain mt-[6px] mb-[12px]"
                  />
                  <span className="text-[12px] font-normal leading-[16px] tracking-[0.3px] text-[#111112] text-center">
                    F-Assured
                  </span>
                </div>
              </div>
            </div>

            {/* Gray divider section block (gap) */}
            <div className="w-full h-2 bg-[#f1f3f6]" />

            {/* Highlights Section */}
            {product.highlights && product.highlights.trim() && (
              <>
                <div id="highlights-section" className="w-full bg-white px-4 pt-4 pb-3 select-none">
                  <h3 className="text-[15px] font-extrabold text-slate-900 mb-2">Highlights</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-[13px] text-slate-700">
                    {product.highlights.split('\n').map((line: string) => line.trim()).filter(Boolean).map((item: string, idx: number) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="w-full h-2 bg-[#f1f3f6]" />
              </>
            )}

            {/* Similar Products Section (Moved above Product details in 1 horizontal sliding line) */}
            <SimilarProducts 
              currentProductId={product.id} 
              categoryId={product.category_id} 
              categoryName={product.categoryName} 
              currentProductName={product.name}
            />

            <div className="w-full h-2 bg-[#f1f3f6]" />

            {/* All details Section (Showcase / Specifications / Description + Show more images) */}
            <div id="product-details-section" className="w-full bg-white px-4 py-4 select-none">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[16px] font-bold text-[#212121]">All details</h3>
                <button
                  type="button"
                  onClick={() => setDetailsOpen((prev) => !prev)}
                  aria-label="Toggle All details"
                  className="w-7 h-7 rounded-[6px] bg-[#f4f5f7] border border-[#e4e7ed] flex items-center justify-center cursor-pointer"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#212121"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-transform ${detailsOpen ? '' : 'rotate-180'}`}
                  >
                    <polyline points="18 15 12 9 6 15" />
                  </svg>
                </button>
              </div>

              {detailsOpen && (
                <>
                  {/* 3 Pill Tabs */}
                  <div className="flex items-center gap-2 mb-3.5 overflow-x-auto no-scrollbar">
                    {(
                      [
                        { id: 'showcase', label: 'Showcase' },
                        { id: 'specifications', label: 'Specifications' },
                        { id: 'description', label: 'Description' },
                      ] as const
                    ).map((tab) => {
                      const active = detailsTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setDetailsTab(tab.id)}
                          className={`px-4 py-1.5 rounded-full text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#212121] text-white font-semibold border border-[#212121]'
                              : 'bg-white text-[#212121] font-medium border border-[#d4d7de]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Tab 1: Showcase (1 image initially + Show more (X images) button) */}
                  {detailsTab === 'showcase' && product.images && product.images.length > 0 && (
                    <div>
                      <div className="flex flex-col gap-2.5 w-full bg-white">
                        {(showAllShowcaseImages ? product.images : product.images.slice(0, 1)).map(
                          (imgUrl: string, idx: number) => (
                            <div
                              key={idx}
                              className="w-full rounded-[8px] overflow-hidden bg-[#f8f9fa] border border-[#f0f0f0]"
                            >
                              <img
                                src={imgUrl}
                                alt={`Product image ${idx + 1}`}
                                srcSet={buildMediaSrcSet(imgUrl)}
                                sizes="(max-width: 460px) 100vw, 460px"
                                width={460}
                                height={460}
                                className="w-full h-auto object-contain block"
                                loading="lazy"
                                decoding="async"
                              />
                            </div>
                          )
                        )}
                      </div>

                      {product.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setShowAllShowcaseImages((prev) => !prev)}
                          className="w-full mt-3 py-2.5 rounded-[8px] border border-[#d4d7de] bg-white text-[#2874f0] text-[13.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>
                            {showAllShowcaseImages
                              ? 'Show less'
                              : `Show more (${product.images.length - 1} ${
                                  product.images.length - 1 === 1 ? 'image' : 'images'
                                })`}
                          </span>
                          <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#2874f0"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={`transition-transform ${showAllShowcaseImages ? 'rotate-180' : ''}`}
                          >
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Tab 2: Specifications */}
                  {detailsTab === 'specifications' && (
                    <div className="rounded-[8px] border border-[#e4e7ed] bg-[#fafafa] p-3.5 space-y-2 text-[13px] text-[#212121]">
                      {getDynamicHighlights().map((line: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-2 border-b last:border-b-0 border-[#eceff4] pb-2 last:pb-0">
                          <span className="text-[#2874f0] font-bold">•</span>
                          <span>{line}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tab 3: Description */}
                  {detailsTab === 'description' && (
                    <div className="rounded-[8px] border border-[#e4e7ed] bg-[#fafafa] p-3.5 text-[13px] text-[#374151] leading-relaxed whitespace-pre-line">
                      {product.description?.trim() ||
                        getDynamicHighlights().join('\n')}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="w-full h-2 bg-[#f1f3f6]" />

            {/* Ratings and reviews Section (Exact match to reference screenshot) */}
            <section id="ratings-reviews" className="w-full bg-white px-4 py-4 select-none">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-[16px] font-bold text-[#212121]">Ratings and reviews</h3>
                <button
                  type="button"
                  onClick={() => setRatingsOpen((prev) => !prev)}
                  aria-label="Toggle Ratings and reviews"
                  className="w-7 h-7 rounded-[6px] bg-[#f4f5f7] border border-[#e4e7ed] flex items-center justify-center cursor-pointer"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#212121"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-transform ${ratingsOpen ? '' : 'rotate-180'}`}
                  >
                    <polyline points="18 15 12 9 6 15" />
                  </svg>
                </button>
              </div>

              {ratingsOpen &&
                (() => {
                  const totalR = Number(product.reviews_count || reviewBundle.totalRatings || 500);
                  const avgR = Number(product.rating || reviewBundle.averageRating || 4.5);
                  const ratingLabel = avgR >= 4.0 ? 'Very Good' : 'Good';
                  const collageImages = [
                    ...combinedReviews.map((r) => r.image_url).filter((u): u is string => Boolean(u)),
                    ...(Array.isArray(product.images) ? product.images : []),
                  ].slice(0, 6);
                  const extraPhotosCount = Math.max(1, (product.images?.length || 5) - 4);
                  const featurePills = [
                    { label: 'Colour', score: '4.6' },
                    { label: 'Quality', score: '4.4' },
                    { label: 'Design', score: '4.1' },
                  ];

                  return (
                    <>
                      {/* 4.5 ★ Very Good */}
                      <div className="flex items-center gap-2 mb-1">
                        <div className="flex items-center gap-1">
                          <span className="text-[22px] font-bold text-[#212121] leading-none">
                            {avgR.toFixed(1)}
                          </span>
                          <span className="text-[#008c00] text-[17px] leading-none">★</span>
                        </div>
                        <span className="bg-[#dcfce7] text-[#15803d] text-[12px] font-semibold px-2 py-0.5 rounded-[4px]">
                          {ratingLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-[12.5px] text-[#555555] mb-3.5">
                        <span>based on</span>
                        <strong className="font-bold text-[#212121]">{totalR.toLocaleString()}</strong>
                        <span>ratings by</span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#555555" strokeWidth="1.8" className="inline-block shrink-0" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" />
                          <path d="M8.5 12.5l2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>Verified Buyers</span>
                      </div>

                      {/* Photo Collage Grid (1 large left + 2x2 right with +1 overlay) */}
                      {collageImages.length > 0 && (
                        <div className="flex gap-1.5 h-[220px] mb-3.5">
                          <button
                            type="button"
                            onClick={() => setPreviewReviewImage(collageImages[0])}
                            className="w-[56%] h-full rounded-[8px] overflow-hidden bg-[#f8f9fa] border border-[#eef0f4] p-0 cursor-pointer shrink-0"
                          >
                            <img
                              src={collageImages[0]}
                              alt="Customer review photo"
                              width={240}
                              height={220}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-1.5 h-full">
                            {[1, 2, 3, 4].map((slotIdx) => {
                              const imgSrc = collageImages[slotIdx] || collageImages[0];
                              const isLast = slotIdx === 4;
                              return (
                                <button
                                  key={slotIdx}
                                  type="button"
                                  onClick={() => setPreviewReviewImage(imgSrc)}
                                  className="relative w-full h-full rounded-[6px] overflow-hidden bg-[#f8f9fa] border border-[#eef0f4] p-0 cursor-pointer"
                                >
                                  <img
                                    src={imgSrc}
                                    alt={`Customer photo ${slotIdx + 1}`}
                                    width={100}
                                    height={108}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                  />
                                  {isLast && (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-[16px] font-bold">
                                      +{extraPhotosCount}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 3 Feature Pill Badges */}
                      <div className="flex flex-wrap gap-2 mb-4">
                        {featurePills.map((fp) => (
                          <div
                            key={fp.label}
                            className="inline-flex items-center gap-1.5 bg-[#f0f4fa] border border-[#e4e7ed] rounded-[8px] px-3 py-1.5 text-[12.5px] font-medium text-[#212121]"
                          >
                            <span>{fp.label}</span>
                            <span className="font-bold">{fp.score}</span>
                            <span className="text-[#008c00] text-[11px]">★</span>
                          </div>
                        ))}
                      </div>

                      {/* Horizontal Scrollable Review Cards */}
                      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                        {combinedReviews.slice(0, 6).map((rev, rIdx) => {
                          const thumbImg = rev.image_url || collageImages[rIdx % Math.max(1, collageImages.length)];
                          const timeLabels = ['Last week', '5 days ago', '1 week ago', '2 weeks ago', '1 month ago', 'Today'];
                          return (
                            <div
                              key={rev.id}
                              className="w-[84%] max-w-[320px] rounded-[10px] bg-[#f8f8f8] p-3.5 flex flex-col justify-between shrink-0"
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div className="flex items-start gap-2 min-w-0">
                                    <span className="inline-flex items-center gap-0.5 text-[14px] font-bold text-[#212121] shrink-0">
                                      {rev.rating} <span className="text-[#26a541] text-[13px]">★</span>
                                    </span>
                                    <span className="text-[14px] font-bold text-[#212121] leading-snug line-clamp-2">
                                      {rev.title}
                                    </span>
                                  </div>
                                  <span className="text-[11.5px] text-[#878787] whitespace-nowrap shrink-0">
                                    {timeLabels[rIdx] || 'Recently'}
                                  </span>
                                </div>

                                <p className="text-[13.5px] text-[#212121] leading-[1.45] line-clamp-3 mb-3">
                                  {rev.comment}
                                </p>

                                {thumbImg && (
                                  <button
                                    type="button"
                                    onClick={() => setPreviewReviewImage(thumbImg)}
                                    className="w-[52px] h-[52px] rounded-[6px] overflow-hidden border border-[#e4e7ed] bg-white mb-2.5 p-0 cursor-pointer block"
                                  >
                                    <img
                                      src={thumbImg}
                                      alt="Review photo"
                                      width={52}
                                      height={52}
                                      loading="lazy"
                                      decoding="async"
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                )}
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-[12px] text-[#212121] min-w-0">
                                  <span className="font-medium truncate">Flipkart Customer</span>
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#878787" strokeWidth="1.8" className="shrink-0" aria-hidden="true">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M8.5 12.5l2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  <span className="text-[11px] text-[#878787] shrink-0">Verified Buyer</span>
                                </div>
                                <div className="flex items-center gap-3 text-[12px] text-[#878787] shrink-0">
                                  <span>👍 {rev.likes ?? 24 - rIdx}</span>
                                  <span>👎 {rev.dislikes ?? 0}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Show all reviews > Button */}
                      <button
                        type="button"
                        onClick={() => setShowAllReviewsModal(true)}
                        className="w-full mt-3.5 py-3 rounded-[10px] border border-[#e0e0e0] bg-white text-[14px] font-bold text-[#212121] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Show all reviews</span>
                        <ChevronRight className="w-4 h-4 text-[#212121]" />
                      </button>
                    </>
                  );
                })()}
            </section>

            {/* Full-Screen All Reviews Overlay (Exact match to reference site) */}
            {showAllReviewsModal && (() => {
              const totalR = Number(product.reviews_count || reviewBundle.totalRatings || 500);
              const avgR = Number(product.rating || reviewBundle.averageRating || 4.5);
              const dist = reviewBundle.starDistribution;
              const maxDist = Math.max(dist['5'], dist['4'], dist['3'], dist['2'], dist['1'], 1);
              const aspectTabs = ['Overall', 'Quality', 'Value', 'Performance', 'Design', 'Durability'];
              const sortedReviews = [...combinedReviews].sort((a, b) => {
                if (reviewSortBy === 'positive') return b.rating - a.rating;
                if (reviewSortBy === 'negative') return a.rating - b.rating;
                if (reviewSortBy === 'latest') return String(b.id).localeCompare(String(a.id));
                return (b.likes || 0) - (a.likes || 0);
              });

              return (
                <div className="fixed inset-0 z-[9999] bg-white overflow-y-auto overflow-x-hidden">
                  <div className="max-w-[480px] mx-auto min-h-screen bg-white pb-10">
                    {/* Header */}
                    <div className="sticky top-0 z-20 flex items-center gap-3 px-3 py-3 bg-white border-b border-[#f0f0f0]">
                      <button
                        type="button"
                        onClick={() => setShowAllReviewsModal(false)}
                        aria-label="Back"
                        className="p-1 bg-transparent border-none cursor-pointer flex items-center"
                      >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                      </button>
                      <h1 className="text-[18px] font-bold text-[#212121] m-0">All Reviews</h1>
                    </div>

                    {/* Top Aspect Filter Pills */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-3 pt-2.5 pb-3.5 bg-white border-b-[6px] border-[#f1f3f6]">
                      {aspectTabs.map((tab) => {
                        const active = reviewAspectFilter === tab;
                        return (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setReviewAspectFilter(tab)}
                            className={`px-4 py-2 rounded-full text-[13.5px] whitespace-nowrap cursor-pointer border ${
                              active
                                ? 'bg-[#f0f7ff] border-[#2874f0] text-[#2874f0] font-semibold'
                                : 'bg-white border-[#d4d4d4] text-[#212121] font-medium'
                            }`}
                          >
                            {tab}
                          </button>
                        );
                      })}
                    </div>

                    {/* 2-Column Rating Summary */}
                    <div className="px-3 py-4 border-b-[6px] border-[#f1f3f6] flex items-center gap-3.5">
                      <div className="w-[42%] pr-3 border-r border-[#e0e0e0] flex flex-col items-center justify-center text-center">
                        <div className="flex items-center gap-1 mb-1.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <span
                              key={s}
                              className={`text-[18px] leading-none ${
                                avgR >= s - 0.2 ? 'text-[#26a541]' : 'text-[#d4d4d4]'
                              }`}
                            >
                              ★
                            </span>
                          ))}
                        </div>
                        <div className="text-[12.5px] text-[#878787] leading-snug">
                          <strong className="text-[#212121] font-semibold">{totalR.toLocaleString()}</strong> ratings and{' '}
                          <strong className="text-[#212121] font-semibold">{combinedReviews.length}</strong> reviews
                        </div>
                      </div>

                      <div className="flex-1 space-y-1.5">
                        {(['5', '4', '3', '2', '1'] as const).map((starKey) => {
                          const cnt = dist[starKey] || 0;
                          const pct = Math.round((cnt / maxDist) * 100);
                          return (
                            <div key={starKey} className="flex items-center gap-2 text-[12px]">
                              <span className="w-3 font-semibold text-[#212121]">{starKey}</span>
                              <span className="text-[11px] text-[#212121]">★</span>
                              <div className="flex-1 h-[7px] bg-[#e0e0e0] rounded-[4px] overflow-hidden">
                                <div className="h-full bg-[#388e3c] rounded-[4px]" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="w-8 text-right text-[#878787] tabular-nums">{cnt}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Sort Section */}
                    <div className="px-3 pt-3.5 pb-2 border-b border-[#f0f0f0]">
                      <div className="text-[15px] font-bold text-[#212121] mb-2.5">User reviews sorted by</div>
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5">
                        {(
                          [
                            { id: 'helpful', label: 'Most Helpful' },
                            { id: 'latest', label: 'Latest' },
                            { id: 'positive', label: 'Positive' },
                            { id: 'negative', label: 'Negative' },
                          ] as const
                        ).map((s) => {
                          const active = reviewSortBy === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setReviewSortBy(s.id)}
                              className={`px-4 py-2 rounded-full text-[13.5px] whitespace-nowrap cursor-pointer border ${
                                active
                                  ? 'bg-[#f0f7ff] border-[#2874f0] text-[#2874f0] font-semibold'
                                  : 'bg-white border-[#d4d4d4] text-[#212121] font-medium'
                              }`}
                            >
                              {s.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* All Reviews Vertical List */}
                    <div className="divide-y divide-[#e8e8e8]">
                      {sortedReviews.map((rev, rIdx) => {
                        const thumbImg =
                          rev.image_url ||
                          (Array.isArray(product.images) ? product.images[rIdx % Math.max(1, product.images.length)] : null);
                        const timeLabels = ['1 day ago', '5 weeks ago', '3 days ago', '2 days ago', '1 week ago', '6 days ago'];
                        return (
                          <div key={rev.id} className="p-4 relative">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <span
                                    key={s}
                                    className={`text-[14px] leading-none ${
                                      rev.rating >= s ? 'text-[#26a541]' : 'text-[#d4d4d4]'
                                    }`}
                                  >
                                    ★
                                  </span>
                                ))}
                              </div>
                              <span className="text-[15px] font-bold text-[#212121]">{Number(rev.rating).toFixed(1)}</span>
                              <span className="text-[#878787]">·</span>
                              <span className="text-[15px] font-bold text-[#212121] truncate">{rev.title}</span>
                            </div>

                            <p className="text-[14.5px] text-[#212121] leading-[1.45] mb-3">{rev.comment}</p>

                            {thumbImg && (
                              <button
                                type="button"
                                onClick={() => setPreviewReviewImage(thumbImg)}
                                className="w-16 h-16 rounded-[6px] overflow-hidden border border-[#e4e7ed] bg-[#f8f9fa] mb-3 p-0 cursor-pointer block"
                              >
                                <img src={thumbImg} alt="Customer review photo" className="w-full h-full object-cover" />
                              </button>
                            )}

                            <div className="text-[14px] text-[#212121] mb-2.5">
                              Flipkart Customer ({rev.reviewer_name})
                            </div>

                            <div className="flex items-center gap-2.5 mb-2.5">
                              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#d4d4d4] bg-white text-[13px] font-medium text-[#212121]">
                                👍 Helpful for {rev.likes ?? 24 - rIdx}
                              </span>
                              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#d4d4d4] bg-white text-[13px] font-medium text-[#212121]">
                                👎 {rev.dislikes ?? 0}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 text-[12px] text-[#878787]">
                              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                                <circle cx="12" cy="12" r="11" fill="#212121" />
                                <path d="M8 12l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                              </svg>
                              <span>Verified Purchase · {timeLabels[rIdx % timeLabels.length]}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

          </div>
        </div>
      </div>


      {/* Sticky Bottom Bar (Flpkart style matching user screenshots) */}
      {isApparel && (
        <div className="fixed bottom-[70px] left-0 right-0 z-[99] bg-[#f0f5ff] border-t border-[#d0e0ff] py-1.5 px-3 flex items-center justify-between text-xs max-w-[460px] mx-auto select-none shadow-xs">
          <span className="font-bold text-slate-700 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#388e3c]"></span>
            Selected Size: <span className="text-[#2874f0] font-black text-sm">{selectedSize}</span>
          </span>
          <button 
            type="button"
            onClick={() => {
              const el = document.getElementById('size-selector-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
              else setShowSizeChart(true);
            }}
            className="text-[#2874f0] font-bold text-[11px] underline cursor-pointer bg-transparent border-none p-0"
          >
            Change Size
          </button>
        </div>
      )}

      <div className="footer-btn z-[100]">
         <button 
            type="button"
            onClick={handleAddToCart}
            className="b-btn bg-white font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-98 transition-transform"
            style={{ color: '#2874f0', borderColor: '#2874f0', borderWidth: '1.2px' }}
         >
            <svg width="18" height="18" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M24 23H8.56185C8.32766 23 8.1009 22.9178 7.9211 22.7678C7.7413 22.6177 7.61987 22.4093 7.57797 22.1789L4.2402 3.82112C4.19831 3.5907 4.07688 3.3823 3.89708 3.23225C3.71728 3.08219 3.49052 3 3.25633 3H1" stroke="#2874f0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"></path>
              <path d="M9 28C10.3807 28 11.5 26.8807 11.5 25.5C11.5 24.1193 10.3807 23 9 23C7.61929 23 6.5 24.1193 6.5 25.5C6.5 26.8807 7.61929 28 9 28Z" stroke="#2874f0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"></path>
              <path d="M24 28C25.3807 28 26.5 26.8807 26.5 25.5C26.5 24.1193 25.3807 23 24 23C22.6193 23 21.5 24.1193 21.5 25.5C21.5 26.8807 22.6193 28 24 28Z" stroke="#2874f0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"></path>
              <path d="M5 8H26.8018C26.9483 8 27.0929 8.03218 27.2256 8.09425C27.3583 8.15633 27.4757 8.2468 27.5695 8.35925C27.6634 8.4717 27.7314 8.6034 27.7687 8.74504C27.8061 8.88667 27.8119 9.03478 27.7857 9.17889L26.1493 18.1789C26.1074 18.4093 25.986 18.6177 25.8062 18.7678C25.6264 18.9178 25.3996 19 25.1654 19H7" stroke="#2874f0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"></path>
            </svg>
            Add to Cart
         </button>
         <button 
            type="button"
            onClick={handleBuyNow}
            className="b-btn text-black font-bold cursor-pointer active:scale-98 transition-transform flex items-center justify-center"
            style={{ backgroundColor: '#ffc200', border: 'none' }}
         >
            Buy Now
         </button>
      </div>


      {/* Review Image Zoom Lightbox */}
      {previewReviewImage && (
        <div
          className="fixed inset-0 z-[210] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewReviewImage(null)}
        >
          <div className="relative max-w-[420px] w-full bg-white rounded-xl p-2 shadow-2xl" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewReviewImage(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-slate-700 shadow-md flex items-center justify-center border border-slate-200 cursor-pointer"
              aria-label="Close photo"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewReviewImage}
              alt="Customer review photo preview"
              className="w-full max-h-[75vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}

      {/* Rate Product Modal */}
      {showRateModal && (
        <div className="fixed inset-0 z-[205] bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-[420px] w-full p-5 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowRateModal(false)}
              className="absolute top-3 right-3 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer bg-transparent border-none"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-[16px] font-black text-slate-900 mb-1">Rate this Product</h3>
            <p className="text-[12px] text-slate-500 mb-4 line-clamp-1">{product?.name}</p>

            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div>
                <label className="block text-[12px] font-bold text-slate-700 mb-1">Your Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setReviewForm(prev => ({ ...prev, rating: starVal }))}
                      className="p-1 bg-transparent border-none cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          starVal <= reviewForm.rating
                            ? 'fill-[#ffb400] text-[#ffb400]'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-slate-700 mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={reviewForm.reviewerName}
                  onChange={e => setReviewForm(prev => ({ ...prev, reviewerName: e.target.value }))}
                  placeholder="Enter your name"
                  className="w-full px-3 py-2 text-[13px] border border-slate-300 rounded-lg focus:outline-hidden focus:border-[#2874f0]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={reviewForm.location}
                  onChange={e => setReviewForm(prev => ({ ...prev, location: e.target.value }))}
                  placeholder="e.g. Mumbai, Delhi"
                  className="w-full px-3 py-2 text-[13px] border border-slate-300 rounded-lg focus:outline-hidden focus:border-[#2874f0]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-slate-700 mb-1">Review Title</label>
                <input
                  type="text"
                  value={reviewForm.title}
                  onChange={e => setReviewForm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Value for money, Super quality"
                  className="w-full px-3 py-2 text-[13px] border border-slate-300 rounded-lg focus:outline-hidden focus:border-[#2874f0]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-slate-700 mb-1">Review Comment</label>
                <textarea
                  rows={3}
                  value={reviewForm.comment}
                  onChange={e => setReviewForm(prev => ({ ...prev, comment: e.target.value }))}
                  placeholder="Share your experience with this product..."
                  className="w-full px-3 py-2 text-[13px] border border-slate-300 rounded-lg focus:outline-hidden focus:border-[#2874f0]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-slate-700 mb-1">Add Photo (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleReviewImageUpload}
                  className="text-[12px] text-slate-600"
                />
                {reviewForm.uploadingImage && (
                  <p className="text-[11px] text-[#2874f0] mt-1">Uploading photo...</p>
                )}
                {reviewForm.imageUrl && (
                  <img src={reviewForm.imageUrl} alt="Uploaded preview" className="w-14 h-14 object-cover rounded mt-1.5 border border-slate-200" />
                )}
              </div>

              <button
                type="submit"
                disabled={reviewForm.uploadingImage}
                className="w-full py-2.5 bg-[#fb641b] text-white rounded-lg font-bold text-[14px] hover:bg-[#e55915] cursor-pointer border-none"
              >
                Submit Review
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Size Chart Modal */}
      {showSizeChart && (
        <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-[420px] w-full p-5 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button 
              type="button"
              onClick={() => setShowSizeChart(false)}
              className="absolute top-3 right-3 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer bg-transparent border-none"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-8 h-8 rounded-full bg-blue-50 text-[#2874f0] flex items-center justify-center font-bold">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12h20M7 12v-3M12 12v-5M17 12v-3M2 7h20v10H2z"/></svg>
              </span>
              <div>
                <h3 className="text-[16px] font-bold text-slate-900">Standard Size Guide</h3>
                <p className="text-[11px] text-slate-500 font-medium">Garment measurements in inches & cm</p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden mb-4">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-[#f1f3f6] text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 px-3">Chest (in)</th>
                    <th className="py-2.5 px-3">Length (in)</th>
                    <th className="py-2.5 px-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {[
                    { sz: 'S', chest: '38 in / 96 cm', len: '26 in' },
                    { sz: 'M', chest: '40 in / 102 cm', len: '27 in' },
                    { sz: 'L', chest: '42 in / 107 cm', len: '28 in' },
                    { sz: 'XL', chest: '44 in / 112 cm', len: '29 in' },
                    { sz: 'XXL', chest: '46 in / 117 cm', len: '30 in' },
                    { sz: 'XXXL', chest: '48 in / 122 cm', len: '31 in' },
                  ].map(row => (
                    <tr key={row.sz} className={selectedSize === row.sz ? 'bg-blue-50/60 font-bold' : ''}>
                      <td className="py-2 px-3 text-[#2874f0] font-black">{row.sz}</td>
                      <td className="py-2 px-3">{row.chest}</td>
                      <td className="py-2 px-3">{row.len}</td>
                      <td className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSize(row.sz);
                            const variant = variants.find(v => v.value === row.sz);
                            if (variant) setSelectedVariantId(variant.id);
                            setShowSizeChart(false);
                          }}
                          className={`text-[11px] px-2.5 py-1 rounded font-bold cursor-pointer border-none ${
                            selectedSize === row.sz 
                              ? 'bg-[#2874f0] text-white' 
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {selectedSize === row.sz ? 'Selected' : 'Select'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => setShowSizeChart(false)}
              className="w-full py-2.5 bg-[#2874f0] text-white rounded-lg font-bold text-sm hover:bg-blue-600 cursor-pointer border-none"
            >
              Done (Size {selectedSize})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
