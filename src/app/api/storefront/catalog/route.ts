import { NextRequest, NextResponse } from 'next/server';
import { cacheEdgeResponse } from '@/lib/d1-engine';
import { getStorefrontCatalogFromD1 } from '@/lib/storefront-server';

export const dynamic = 'force-dynamic';

const CATALOG_CACHE_VERSION = 'v1';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

const EDGE_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=60, s-maxage=60',
  'CDN-Cache-Control': 'public, max-age=60',
};

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const categoryId = url.searchParams.get('categoryId')?.trim() || null;
    const referer = request.headers.get('referer') || '';
    const bypassCache = url.searchParams.get('fresh') === '1' || referer.includes('/admin');

    const cache = (globalThis as any).caches?.default;
    const categoryQuery = categoryId ? `&categoryId=${encodeURIComponent(categoryId)}` : '';
    const cacheKey = new Request(
      `${url.origin}/api/storefront/catalog?cv=${CATALOG_CACHE_VERSION}${categoryQuery}`,
      { method: 'GET' }
    );

    if (!bypassCache && cache) {
      try {
        const cached = await cache.match(cacheKey);
        if (cached) {
          return cached;
        }
      } catch {
        // Ignore cache read errors outside Workers runtime
      }
    }

    const { products, categories, badgesConfig } = await getStorefrontCatalogFromD1({
      categoryId,
    });

    if (bypassCache) {
      return NextResponse.json(
        { products, categories, badgesConfig },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const response = NextResponse.json(
      { products, categories, badgesConfig },
      { status: 200, headers: EDGE_CACHE_HEADERS }
    );
    await cacheEdgeResponse(cacheKey, response.clone());
    return response;
  } catch (err: any) {
    console.error('Storefront catalog API error:', err);
    return NextResponse.json(
      { error: err?.message || 'Internal error' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
