import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { normalizeProductMedia } from '@/lib/image-url';
import { trackAndGetProductOrderCount } from '@/lib/d1-engine';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const trackNewVisitor = req.nextUrl.searchParams.get('track') === '1';

  if (!id) {
    return NextResponse.json(
      { error: 'Product id is required' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const [productRes, variantsRes, orderedCount] = await Promise.all([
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
      trackAndGetProductOrderCount(id, trackNewVisitor),
    ]);

    if (productRes.error) {
      const isNotFound = productRes.error.code === 'PGRST116';
      return NextResponse.json(
        { error: productRes.error.message || (isNotFound ? 'Product not found' : 'Service unavailable') },
        {
          status: isNotFound ? 404 : 503,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    if (!productRes.data) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const normalizedProduct = normalizeProductMedia(productRes.data);
    const variants = Array.isArray(variantsRes.data) ? variantsRes.data : [];

    return NextResponse.json(
      { product: normalizedProduct, variants, orderedCount },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    console.error('Storefront product API error:', err);
    return NextResponse.json(
      { error: err?.message || 'Service unavailable' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
