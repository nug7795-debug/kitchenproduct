const DEFAULT_SUPABASE_HOST = 'rcsqcbrdfqgxqhnyqtoa.supabase.co';

function getAllowedSupabaseHosts(): string[] {
  const hosts = [DEFAULT_SUPABASE_HOST];
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.hostname && !hosts.includes(parsed.hostname)) {
        hosts.push(parsed.hostname);
      }
    } catch {
      // Ignore invalid env URL
    }
  }
  return hosts;
}

/**
 * Rewrites direct Supabase public storage URLs to our Cloudflare-cached proxy `/api/storage/...`.
 * Leaves `/api/products/image?file=...`, local `/...` paths, and non-Supabase URLs untouched.
 */
export function proxyStorageUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Already proxied or local relative asset
  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const allowedHosts = getAllowedSupabaseHosts();
    const prefix = '/storage/v1/object/public/';
    if (allowedHosts.includes(parsed.hostname) && parsed.pathname.startsWith(prefix)) {
      const rest = parsed.pathname.slice(prefix.length).replace(/^\/+/, '');
      if (rest) {
        return `/api/storage/${rest}${parsed.search}`;
      }
    }
  } catch {
    // Not an absolute URL; return as-is
  }

  return trimmed;
}

export function buildMediaSrcSet(url?: string | null): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed.startsWith('/api/media/') || trimmed.includes('?')) {
    return undefined;
  }
  return `${trimmed}?w=400 400w, ${trimmed}?w=900 900w`;
}

/**
 * Returns a shallow copy of a product with its media fields rewritten through `proxyStorageUrl`.
 */
export function normalizeProductMedia<T extends Record<string, any>>(product: T): T {
  if (!product || typeof product !== 'object') return product;

  const normalized: Record<string, any> = { ...product };

  if (typeof normalized.image === 'string') {
    normalized.image = proxyStorageUrl(normalized.image);
  }
  if (typeof normalized.imageUrl === 'string') {
    normalized.imageUrl = proxyStorageUrl(normalized.imageUrl);
  }
  if (Array.isArray(normalized.product_images)) {
    normalized.product_images = normalized.product_images.map((img: any) =>
      img && typeof img === 'object'
        ? { ...img, image_url: proxyStorageUrl(img.image_url) }
        : img
    );
  }
  if (Array.isArray(normalized.images)) {
    normalized.images = normalized.images.map((img: any) =>
      typeof img === 'string' ? proxyStorageUrl(img) : img
    );
  }

  return normalized as T;
}
