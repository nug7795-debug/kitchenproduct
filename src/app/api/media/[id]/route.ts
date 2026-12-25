import { NextRequest, NextResponse } from 'next/server';
import { cacheEdgeResponse, getD1Database } from '@/lib/d1-engine';

export const dynamic = 'force-dynamic';

const MEDIA_CACHE_VERSION = 'v2';
const ALLOWED_WIDTH_VARIANTS = new Set(['400']);

const IMMUTABLE_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
  'CDN-Cache-Control': 'public, max-age=31536000, immutable',
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return new NextResponse('Media ID is required', {
        status: 400,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const wParam = new URL(req.url).searchParams.get('w');
    const validatedVariant =
      wParam && ALLOWED_WIDTH_VARIANTS.has(wParam) && !id.endsWith('@400')
        ? '400'
        : null;

    const cache = (globalThis as any).caches?.default;
    const variantSuffix = validatedVariant ? `&w=${validatedVariant}` : '';
    const cacheKey = new Request(
      `${new URL(req.url).origin}/api/media/${id}?cv=${MEDIA_CACHE_VERSION}${variantSuffix}`,
      { method: 'GET' }
    );

    // 1. Try the edge cache first - no D1, no decode, no CPU
    if (cache) {
      try {
        const cached = await cache.match(cacheKey);
        if (cached) {
          return cached;
        }
      } catch {
        // Ignore cache read errors outside Workers runtime
      }
    }

    // 2. Cache miss - read D1 (try @400 variant first when requested, fall back to full-size)
    const db = await getD1Database();
    if (!db) {
      return new NextResponse('Database unavailable', {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    let row: { content_type?: string; data_base64?: string } | null = null;
    let servedVariant = 'full';

    if (validatedVariant === '400') {
      row = await db
        .prepare('SELECT content_type, data_base64 FROM media_files WHERE id = ?')
        .bind(`${id}@400`)
        .first();
      if (row && row.data_base64) {
        servedVariant = '400w';
      }
    }

    if (!row || !row.data_base64) {
      row = await db
        .prepare('SELECT content_type, data_base64 FROM media_files WHERE id = ?')
        .bind(id)
        .first();
      if (validatedVariant === '400') {
        servedVariant = 'full-fallback';
      }
    }

    if (!row || !row.data_base64) {
      return new NextResponse('Not found', {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const cleanBase64 = String(row.data_base64).replace(/\s+/g, '');
    const bytes = Uint8Array.from(atob(cleanBase64), (c) => c.charCodeAt(0));

    const response = new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': String(row.content_type || 'application/octet-stream'),
        'X-Media-Variant': servedVariant,
        ...IMMUTABLE_CACHE_HEADERS,
      },
    });

    // 3. Store in the edge cache for every future request
    await cacheEdgeResponse(cacheKey, response.clone());

    return response;
  } catch (err) {
    console.error('Media GET error:', err);
    return new NextResponse('Error serving media', {
      status: 500,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
