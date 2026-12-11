import { normalizeProductMedia } from './image-url';

export interface StorefrontCatalogResponse {
  products: any[];
  badgesConfig: any;
}

export interface StorefrontProductResponse {
  product: any;
  variants: any[];
}

const CATALOG_TTL_MS = 60_000;
let cachedCatalog: StorefrontCatalogResponse | null = null;
let cachedCatalogAt = 0;
let inflightCatalogPromise: Promise<StorefrontCatalogResponse> | null = null;

/**
 * Fetches the edge-cached storefront catalog with 60s client-side caching
 * and concurrent request deduplication.
 */
export async function fetchStorefrontCatalog(): Promise<StorefrontCatalogResponse> {
  const now = Date.now();
  if (cachedCatalog && now - cachedCatalogAt < CATALOG_TTL_MS) {
    return cachedCatalog;
  }

  if (inflightCatalogPromise) {
    return inflightCatalogPromise;
  }

  inflightCatalogPromise = (async () => {
    try {
      const res = await fetch('/api/storefront/catalog', {
        method: 'GET',
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.error || `Catalog request failed (${res.status})`);
      }
      const data = await res.json();
      const products = Array.isArray(data?.products)
        ? data.products.map((item: any) => normalizeProductMedia(item))
        : [];
      const result: StorefrontCatalogResponse = {
        products,
        badgesConfig: data?.badgesConfig || null,
      };
      cachedCatalog = result;
      cachedCatalogAt = Date.now();
      return result;
    } finally {
      inflightCatalogPromise = null;
    }
  })();

  return inflightCatalogPromise;
}

/**
 * Fetches a single product and its variants from the edge-cached product API.
 */
export async function fetchStorefrontProduct(id: string): Promise<StorefrontProductResponse> {
  const res = await fetch(`/api/storefront/product/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || `Product request failed (${res.status})`);
  }
  const data = await res.json();
  return {
    product: data?.product ? normalizeProductMedia(data.product) : null,
    variants: Array.isArray(data?.variants) ? data.variants : [],
  };
}
