import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { applyDynamicBadges } from '@/lib/badge-helper';
import { normalizeProductMedia } from '@/lib/image-url';

export const dynamic = 'force-dynamic';

const CATALOG_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
  'CDN-Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
};

const DEFAULT_BADGES_CONFIG = {
  enableDynamicBadges: true,
  trendingCount: 15,
  newArrivalCount: 5,
  bestSellerCount: 5,
};

export async function GET(req: NextRequest) {
  const cfCache = (globalThis as any).caches?.default;
  const cacheKey = new Request(req.url, { method: 'GET' });

  if (cfCache) {
    try {
      const cached = await cfCache.match(cacheKey);
      if (cached && cached.status === 200) {
        return cached;
      }
    } catch {
      // Ignore cache read errors outside Workers runtime
    }
  }

  try {
    const settingsRes = await supabaseAdmin
      .from('settings')
      .select('value')
      .eq('key', 'global_settings')
      .maybeSingle();

    if (settingsRes.error) {
      return NextResponse.json(
        { error: settingsRes.error.message || 'Database service unavailable' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const badgesConfig = settingsRes.data?.value?.badges || DEFAULT_BADGES_CONFIG;

    let response = await supabaseAdmin
      .from('products')
      .select(`
        id,
        name,
        slug,
        price,
        sale_price,
        category_id,
        is_active,
        is_featured,
        is_new_arrival,
        is_best_seller,
        is_limited_time_deal,
        is_trending,
        created_at,
        categories (name, slug),
        product_images (image_url, is_featured)
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true });

    let data: any[] | null = response.data;
    let error = response.error;

    if (
      error &&
      (error.message?.includes('is_limited_time_deal') ||
        error.message?.includes('is_trending') ||
        error.message?.includes('column'))
    ) {
      const fallbackResponse = await supabaseAdmin
        .from('products')
        .select(`
          id,
          name,
          slug,
          price,
          sale_price,
          category_id,
          is_active,
          is_featured,
          is_new_arrival,
          is_best_seller,
          created_at,
          categories (name, slug),
          product_images (image_url, is_featured)
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .order('id', { ascending: true });

      data = (fallbackResponse.data || []).map((item: any) => ({
        ...item,
        is_limited_time_deal: false,
        is_trending: false,
      }));
      error = fallbackResponse.error;
    }

    if (error) {
      return NextResponse.json(
        { error: error.message || 'Failed to load products' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const cleanData = (data || []).filter(
      (item: any) =>
        item &&
        item.is_active !== false &&
        ((Array.isArray(item.product_images) && item.product_images.length > 0) || item.imageUrl)
    );

    const processed = applyDynamicBadges(cleanData, badgesConfig);
    const normalized = processed.map((item: any) => normalizeProductMedia(item));

    const jsonResponse = NextResponse.json(
      { products: normalized, badgesConfig },
      { status: 200, headers: CATALOG_CACHE_HEADERS }
    );

    if (cfCache) {
      try {
        await cfCache.put(cacheKey, jsonResponse.clone());
      } catch {
        // Non-fatal outside Workers runtime
      }
    }

    return jsonResponse;
  } catch (err: any) {
    console.error('Storefront catalog API error:', err);
    return NextResponse.json(
      { error: err?.message || 'Internal error' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
