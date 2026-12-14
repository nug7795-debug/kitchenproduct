'use client';

import * as React from 'react';
import { HeroHeader } from '../components/home/HeroHeader';
import { ProductCard } from '../components/product/ProductCard';
import { Footer } from '../components/layout/Footer';
import { ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { fetchStorefrontCatalog } from '../lib/storefront-client';
import { normalizeProductMedia } from '../lib/image-url';

const LiveSaleTimer = () => {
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
  const secondsStr = seconds < 10 ? `0${seconds}` : `${seconds}`;
  const minutesStr = minutes < 10 ? `0${minutes}` : `${minutes}`;

  return (
    <span className="deal-timer text-[#5f6368] font-normal">
      Ends in <b className="font-extrabold text-[#e65100] tabular-nums">{minutesStr}:{secondsStr}</b>
    </span>
  );
};

export default function Home() {
  const [products, setProducts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    try {
      localStorage.removeItem('fast_cached_homepage_products');
      const cached = localStorage.getItem('fast_cached_homepage_products_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validCached = parsed
            .filter(
              (item: any) =>
                item &&
                item.is_active !== false &&
                ((Array.isArray(item.product_images) && item.product_images.length > 0) || item.imageUrl)
            )
            .map((item: any) => normalizeProductMedia(item));
          if (validCached.length > 0) {
            setProducts(validCached);
            setLoading(false);
          }
        }
      }
    } catch {
      // Ignore cache errors
    }
  }, []);

  React.useEffect(() => {
    const migrateMockDbToSupabase = async () => {
      try {
        const localProductsRaw = localStorage.getItem('mock_db_products');
        const localCategoriesRaw = localStorage.getItem('mock_db_categories');
        const localImagesRaw = localStorage.getItem('mock_db_product_images');
        const localVariantsRaw = localStorage.getItem('mock_db_product_variants');
        const localSettingsRaw = localStorage.getItem('mock_db_settings');

        if (!localProductsRaw && !localCategoriesRaw) {
          return;
        }

        if (localCategoriesRaw) {
          const categories = JSON.parse(localCategoriesRaw);
          if (categories.length > 0) {
            const cleanCategories = categories.map(({ products: _, ...c }: any) => c);
            await supabase.from('categories').upsert(cleanCategories, { onConflict: 'id' });
          }
        }

        if (localProductsRaw) {
          const productsData = JSON.parse(localProductsRaw);
          if (productsData.length > 0) {
            const cleanProducts = productsData.map(({ categories: _, product_images: _1, product_variants: _2, ...p }: any) => p);
            await supabase.from('products').upsert(cleanProducts, { onConflict: 'id' });
          }
        }

        if (localImagesRaw) {
          const images = JSON.parse(localImagesRaw);
          if (images.length > 0) {
            await supabase.from('product_images').upsert(images, { onConflict: 'id' });
          }
        }

        if (localVariantsRaw) {
          const variants = JSON.parse(localVariantsRaw);
          if (variants.length > 0) {
            await supabase.from('product_variants').upsert(variants, { onConflict: 'id' });
          }
        }

        if (localSettingsRaw) {
          const settings = JSON.parse(localSettingsRaw);
          if (settings.length > 0) {
            await supabase.from('settings').upsert(settings, { onConflict: 'key' });
          }
        }

        localStorage.removeItem('mock_db_products');
        localStorage.removeItem('mock_db_categories');
        localStorage.removeItem('mock_db_product_images');
        localStorage.removeItem('mock_db_product_variants');
        localStorage.removeItem('mock_db_settings');

        window.location.reload();
      } catch (err) {
        console.error('Error during Supabase migration:', err);
      }
    };

    migrateMockDbToSupabase();
  }, []);

  React.useEffect(() => {
    let active = true;

    const fetchData = async () => {
      try {
        const { products: processed } = await fetchStorefrontCatalog();
        if (active && processed) {
          setProducts(processed);
          try {
            localStorage.setItem('fast_cached_homepage_products_v2', JSON.stringify(processed));
          } catch {
            // Ignore storage quota
          }
        }
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col bg-[#f1f3f6] min-h-screen">
      {/* Top Header, Banner & Deal Bar on White Surface */}
      <div className="w-full max-w-[520px] mx-auto bg-white">
        <HeroHeader />

        {/* Deal Bar */}
        <div
          className="deal-bar w-full mt-[4px] py-[9px] px-[14px] bg-white border-b border-[#f1f3f6] flex items-center justify-between gap-3 text-[13px] select-none"
          id="dealBar"
        >
          <div className="deal-left flex items-center gap-[8px] whitespace-nowrap min-w-0">
            <span className="deal-dot w-[7px] h-[7px] rounded-full bg-[#00c853] shrink-0" />
            <span className="deal-title font-bold text-[#1f3fb8]">SALE LIVE</span>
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
      </div>

      {/* Product Grid */}
      <div className="bg-[#f1f3f6] pb-2" id="products-section">
        {loading ? (
          <div id="scrollLoader" className="premium-loader">
            <div className="dots">
              <span />
              <span />
              <span />
            </div>
          </div>
        ) : (
          <>
            <div className="list grid grid-cols-2 gap-[6px] p-[6px] max-w-[520px] mx-auto w-full" id="homeList">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <div className="h-[20px]" />
          </>
        )}
      </div>

      {/* Compliance & Store Footer */}
      <Footer />
    </div>
  );
}
