import { normalizeProductMedia } from './image-url';

export interface StorefrontCatalogResponse {
  products: any[];
  badgesConfig: any;
}

export interface StorefrontProductResponse {
  product: any;
  variants: any[];
  orderedCount?: number;
}

let inflightCatalogPromises = new Map<string, Promise<StorefrontCatalogResponse>>();

/**
 * Fetches live storefront catalog directly (no-store) with in-flight deduplication
 * so admin uploads, edits, and deletions appear immediately on the storefront.
 */
export async function fetchStorefrontCatalog(options?: {
  categoryId?: string | null;
}): Promise<StorefrontCatalogResponse> {
  const categoryId = options?.categoryId?.trim() || '';
  const cacheKey = categoryId || '__all__';
  const existing = inflightCatalogPromises.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    try {
      const url = categoryId
        ? `/api/storefront/catalog?categoryId=${encodeURIComponent(categoryId)}`
        : '/api/storefront/catalog';
      const res = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.error || `Catalog request failed (${res.status})`);
      }
      const data = await res.json();
      const products = Array.isArray(data?.products)
        ? data.products.map((item: any) => normalizeProductMedia(item))
        : [];
      return {
        products,
        badgesConfig: data?.badgesConfig || null,
      };
    } finally {
      inflightCatalogPromises.delete(cacheKey);
    }
  })();

  inflightCatalogPromises.set(cacheKey, promise);
  return promise;
}

/**
 * Fetches a single product, its variants, and live visitor/order count from D1.
 */
export async function fetchStorefrontProduct(
  id: string,
  options?: { trackNewVisitor?: boolean }
): Promise<StorefrontProductResponse> {
  const query = options?.trackNewVisitor ? '?track=1' : '';
  const res = await fetch(`/api/storefront/product/${encodeURIComponent(id)}${query}`, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || `Product request failed (${res.status})`);
  }
  const data = await res.json();
  return {
    product: data?.product ? normalizeProductMedia(data.product) : null,
    variants: Array.isArray(data?.variants) ? data.variants : [],
    orderedCount: typeof data?.orderedCount === 'number' ? data.orderedCount : undefined,
  };
}
