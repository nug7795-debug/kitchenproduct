import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';


export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const featured = searchParams.get('featured');
    const search = searchParams.get('search');

    let query = supabaseAdmin.from('products').select('*, product_images(*)');

    if (category) query = query.eq('category_id', category);
    if (featured) query = query.eq('is_featured', true);
    if (search) query = query.ilike('name', `%${search}%`);

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { data, error } = await supabaseAdmin
      .from('products')
      .insert([body])
      .select();

    if (error) throw error;
    return NextResponse.json(data[0], { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Product id is required' }, { status: 400 });
    }

    // 1. Collect variant IDs so order_items referencing variant_id can be cleared first
    const { data: variants } = await supabaseAdmin
      .from('product_variants')
      .select('id')
      .eq('product_id', id);

    const variantIds = (variants || []).map((v: any) => v.id).filter(Boolean);
    if (variantIds.length > 0) {
      await supabaseAdmin.from('order_items').delete().in('variant_id', variantIds);
    }

    // 2. Clear product-level references
    await supabaseAdmin.from('order_items').delete().eq('product_id', id);
    await supabaseAdmin.from('product_variants').delete().eq('product_id', id);
    await supabaseAdmin.from('product_images').delete().eq('product_id', id);

    // 3. Hard delete product, falling back to soft delete (is_active: false) if another FK exists
    const { error } = await supabaseAdmin.from('products').delete().eq('id', id);
    if (error) {
      const { error: softErr } = await supabaseAdmin
        .from('products')
        .update({ is_active: false })
        .eq('id', id);
      if (softErr) throw softErr;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
