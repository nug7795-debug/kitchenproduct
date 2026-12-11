import { NextRequest, NextResponse } from 'next/server';
import { getD1Database } from '@/lib/d1-engine';

export const dynamic = 'force-dynamic';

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

    const db = await getD1Database();
    if (!db) {
      return new NextResponse('Database unavailable', {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const row = await db
      .prepare('SELECT content_type, data_base64 FROM media_files WHERE id = ?')
      .bind(id)
      .first();

    if (!row || !row.data_base64) {
      return new NextResponse('Not found', {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const buffer = Buffer.from(row.data_base64, 'base64');
    const response = new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': row.content_type || 'image/jpeg',
        ...IMMUTABLE_CACHE_HEADERS,
      },
    });

    if (cfCache) {
      try {
        await cfCache.put(cacheKey, response.clone());
      } catch {
        // Non-fatal outside Workers runtime
      }
    }

    return response;
  } catch (err) {
    console.error('Media GET error:', err);
    return new NextResponse('Error serving media', {
      status: 500,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
