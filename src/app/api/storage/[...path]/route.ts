import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const IMMUTABLE_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
  'CDN-Cache-Control': 'public, max-age=31536000, immutable',
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params;

    if (!Array.isArray(path) || path.length === 0) {
      return new NextResponse('Invalid storage path', {
        status: 400,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    for (const seg of path) {
      if (!seg || seg.includes('..') || seg.includes('\\')) {
        return new NextResponse('Invalid storage path', {
          status: 400,
          headers: { 'Cache-Control': 'no-store' },
        });
      }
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

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://rcsqcbrdfqgxqhnyqtoa.supabase.co';
    const encodedPath = path.map((segment) => encodeURIComponent(segment)).join('/');
    const upstreamUrl = `${supabaseUrl}/storage/v1/object/public/${encodedPath}`;

    const res = await fetch(upstreamUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      // Never cache error responses (e.g., 402 quota lock, 404, 5xx)
      return new NextResponse(null, {
        status: res.status,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const body = await res.arrayBuffer();
    const contentType = res.headers.get('content-type') || 'application/octet-stream';

    const response = new NextResponse(body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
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
    console.error('Storage proxy error:', err);
    return new NextResponse(null, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
