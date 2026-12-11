import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { normalizeProductMedia } from '@/lib/image-url';

export const dynamic = 'force-dynamic';

const PRODUCT_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
  'CDN-Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { error: 'Product id is required' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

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
    const [productRes, variantsRes] = await Promise.all([
      supabaseAdmin
        .from('products')
        .select(`
          *,
          categories (name, slug),
          product_images (image_url, is_featured)
        `)
        .eq('id', id)
        .single(),
      supabaseAdmin
        .from('product_variants')
        .select('*')
        .eq('product_id', id),
    ]);

    if (productRes.error) {
      const isNotFound = productRes.error.code === 'PGRST116';
      return NextResponse.json(
        { error: productRes.error.message || (isNotFound ? 'Product not found' : 'Service unavailable') },
        {
          status: isNotFound ? 404 : 503,
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }

    if (!productRes.data) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const normalizedProduct = normalizeProductMedia(productRes.data);
    const variants = Array.isArray(variantsRes.data) ? variantsRes.data : [];

    const jsonResponse = NextResponse.json(
      { product: normalizedProduct, variants },
      { status: 200, headers: PRODUCT_CACHE_HEADERS }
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
    console.error('Storefront product API error:', err);
    return NextResponse.json(
      { error: err?.message || 'Service unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
