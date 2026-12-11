import { NextRequest, NextResponse } from 'next/server';
import { getD1Database } from '@/lib/d1-engine';

export const dynamic = 'force-dynamic';

const IMMUTABLE_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
  'CDN-Cache-Control': 'public, max-age=31536000, immutable',
};

const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80', // Kitchen cookware
  'https://images.unsplash.com/photo-1588854337236-6889d631faa8?w=600&auto=format&fit=crop&q=80', // Kitchen utensils
  'https://images.unsplash.com/photo-1578643463396-0997cb5328c1?w=600&auto=format&fit=crop&q=80', // Kitchen scale/cup
  'https://images.unsplash.com/photo-1590794056226-79ef3a814c6e?w=600&auto=format&fit=crop&q=80', // Kitchen appliances
  'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=600&auto=format&fit=crop&q=80', // Kitchen glass jars
  'https://images.unsplash.com/photo-1543083477-4f7f010a6675?w=600&auto=format&fit=crop&q=80', // Kitchen knives
  'https://images.unsplash.com/photo-1595231712426-63d1a4bbd828?w=600&auto=format&fit=crop&q=80', // Kettle/Cooker
];

let supabaseQuotaBlockedUntil = 0;

function getDeterministicFallback(file: string): string {
  let hash = 0;
  for (let i = 0; i < file.length; i++) {
    hash = file.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % FALLBACK_IMAGES.length;
  return FALLBACK_IMAGES[index];
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const file = searchParams.get('file');

  if (!file || file.includes('..') || file.startsWith('/') || file.includes('\\')) {
    return new NextResponse('Valid file parameter is required', {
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

  // 1. Check D1 media_files first (for newly uploaded/migrated files)
  try {
    const db = await getD1Database();
    if (db) {
      const mediaRow = await db
        .prepare('SELECT content_type, data_base64 FROM media_files WHERE path = ? LIMIT 1')
        .bind(file)
        .first();
      if (mediaRow?.data_base64) {
        const buffer = Buffer.from(mediaRow.data_base64, 'base64');
        const d1Response = new NextResponse(buffer, {
          status: 200,
          headers: {
            'Content-Type': mediaRow.content_type || 'image/webp',
            ...IMMUTABLE_CACHE_HEADERS,
          },
        });
        if (cfCache) {
          try {
            await cfCache.put(cacheKey, d1Response.clone());
          } catch {
            // Non-fatal
          }
        }
        return d1Response;
      }
    }
  } catch {
    // Ignore D1 lookup error and continue to upstream/fallback
  }

  // 2. Try legacy Supabase storage if not currently known to be 402-blocked
  let upstreamStatus: number | null = null;
  if (Date.now() >= supabaseQuotaBlockedUntil) {
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://rcsqcbrdfqgxqhnyqtoa.supabase.co';
    const encodedFile = file
      .split('/')
      .filter(Boolean)
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    const publicUrl = `${supabaseUrl}/storage/v1/object/public/products/${encodedFile}`;

    try {
      const res = await fetch(publicUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(2500),
      });
      upstreamStatus = res.status;

      if (res.status === 402) {
        // Avoid spamming 76 blocked requests per page load; retry every 2 minutes
        supabaseQuotaBlockedUntil = Date.now() + 120_000;
      }

      if (res.ok) {
        const body = await res.arrayBuffer();
        const contentType = res.headers.get('content-type') || 'image/webp';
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
      }
    } catch (err) {
      console.error('Error fetching file from legacy storage:', err);
    }
  }

  const fallbackUrl = getDeterministicFallback(file);
  const fallbackCacheControl =
    upstreamStatus === 404 ? 'public, max-age=3600' : 'no-store';

  return NextResponse.redirect(fallbackUrl, {
    status: 302,
    headers: {
      'Cache-Control': fallbackCacheControl,
    },
  });
}
