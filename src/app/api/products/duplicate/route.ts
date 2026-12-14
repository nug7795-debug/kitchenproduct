import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

function buildUniqueSlug(sourceSlug: string | null | undefined, sourceName: string | null | undefined, suffix: string): string {
  const base = (sourceSlug || sourceName || 'product')
    .toString()
    .toLowerCase()
    .replace(/-copy-[a-z0-9-]+$/i, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'product';
  return `${base}-copy-${suffix}`;
}

function buildCopyName(sourceName: string | null | undefined): string {
  const clean = (sourceName || 'Unnamed Product').trim();
  return clean.endsWith('(Copy)') ? `${clean} 2` : `${clean} (Copy)`;
}

/**
 * Duplicates a product along with its images and variants into D1 as an active product
 * so it is immediately available on the live storefront.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const sourceId = typeof body?.id === 'string' ? body.id.trim() : '';

    if (!sourceId) {
      return NextResponse.json(
        { success: false, error: 'Product id is required' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { data: source, error: sourceError } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', sourceId)
      .single();

    if (sourceError || !source) {
      const notFound = sourceError?.code === 'PGRST116' || !source;
      return NextResponse.json(
        { success: false, error: notFound ? 'Product not found' : sourceError?.message || 'Failed to load product' },
        { status: notFound ? 404 : 500, headers: NO_STORE_HEADERS }
      );
    }

    const newProductId = crypto.randomUUID();
    const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();

    const productPayload: Record<string, any> = {
      id: newProductId,
      name: buildCopyName(source.name),
      slug: buildUniqueSlug(source.slug, source.name, suffix),
      description: source.description ?? '',
      short_description: source.short_description ?? '',
      highlights: source.highlights ?? null,
      sku: source.sku ? `${source.sku}-COPY-${suffix}` : null,
      brand: source.brand ?? '',
      price: source.price ?? 0,
      sale_price: source.sale_price ?? null,
      stock_quantity: source.stock_quantity ?? 99,
      category_id: source.category_id ?? null,
      is_featured: Boolean(source.is_featured),
      is_new_arrival: Boolean(source.is_new_arrival),
      is_best_seller: Boolean(source.is_best_seller),
      is_limited_time_deal: Boolean(source.is_limited_time_deal),
      is_trending: Boolean(source.is_trending),
      is_active: true,
      upi_eligible: source.upi_eligible !== false,
      weight: source.weight ?? null,
      dimensions: source.dimensions ?? null,
      average_rating: source.average_rating ?? null,
      total_ratings: source.total_ratings ?? null,
      total_reviews: source.total_reviews ?? null,
      star_distribution: source.star_distribution ?? null,
      created_at: nowIso,
    };

    let insertRes = await supabaseAdmin
      .from('products')
      .insert(productPayload)
      .select()
      .single();

    if (
      insertRes.error &&
      (insertRes.error.message?.includes('is_limited_time_deal') ||
        insertRes.error.message?.includes('is_trending') ||
        insertRes.error.message?.includes('column'))
    ) {
      const fallbackPayload = { ...productPayload };
      delete fallbackPayload.is_limited_time_deal;
      delete fallbackPayload.is_trending;
      insertRes = await supabaseAdmin
        .from('products')
        .insert(fallbackPayload)
        .select()
        .single();
    }

    if (insertRes.error || !insertRes.data) {
      throw new Error(insertRes.error?.message || 'Failed to insert duplicated product');
    }

    const [{ data: sourceImages }, { data: sourceVariants }] = await Promise.all([
      supabaseAdmin
        .from('product_images')
        .select('*')
        .eq('product_id', sourceId)
        .order('order_index', { ascending: true }),
      supabaseAdmin
        .from('product_variants')
        .select('*')
        .eq('product_id', sourceId),
    ]);

    if (Array.isArray(sourceImages) && sourceImages.length > 0) {
      const imageInserts = sourceImages
        .filter((img: any) => Boolean(img?.image_url))
        .map((img: any, index: number) => ({
          id: crypto.randomUUID(),
          product_id: newProductId,
          image_url: img.image_url,
          is_featured: Boolean(img.is_featured ?? index === 0),
          order_index: typeof img.order_index === 'number' ? img.order_index : index,
        }));

      if (imageInserts.length > 0) {
        const { error: imgErr } = await supabaseAdmin
          .from('product_images')
          .insert(imageInserts);
        if (imgErr) throw imgErr;
      }
    }

    if (Array.isArray(sourceVariants) && sourceVariants.length > 0) {
      const variantInserts = sourceVariants.map((variant: any, index: number) => ({
        id: crypto.randomUUID(),
        product_id: newProductId,
        name: variant.name || 'Option',
        value: variant.value || '',
        price: variant.price ?? null,
        sku: variant.sku ? `${variant.sku}-COPY-${suffix}-${index}` : null,
        stock_quantity: variant.stock_quantity ?? 0,
      }));

      const { error: varErr } = await supabaseAdmin
        .from('product_variants')
        .insert(variantInserts);
      if (varErr) throw varErr;
    }

    const { data: hydratedProduct } = await supabaseAdmin
      .from('products')
      .select(`
        *,
        categories (name),
        product_images (image_url, is_featured)
      `)
      .eq('id', newProductId)
      .single();

    return NextResponse.json(
      { success: true, product: hydratedProduct || insertRes.data },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('Error duplicating product:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to duplicate product' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
