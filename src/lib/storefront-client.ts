import { normalizeProductMedia } from './image-url';

export interface StorefrontCatalogResponse {
  products: any[];
  badgesConfig: any;
}

export interface StorefrontProductResponse {
  product: any;
  variants: any[];
}

let inflightCatalogPromise: Promise<StorefrontCatalogResponse> | null = null;

/**
 * Fetches live storefront catalog directly (no-store) with in-flight deduplication
 * so admin uploads, edits, and deletions appear immediately on the storefront.
 */
export async function fetchStorefrontCatalog(): Promise<StorefrontCatalogResponse> {
  if (inflightCatalogPromise) {
    return inflightCatalogPromise;
  }

  inflightCatalogPromise = (async () => {
    try {
      const res = await fetch('/api/storefront/catalog', {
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
      inflightCatalogPromise = null;
    }
  })();

  return inflightCatalogPromise;
}

/**
 * Fetches a single product and its variants live (no-store) from D1.
 */
export async function fetchStorefrontProduct(id: string): Promise<StorefrontProductResponse> {
  const res = await fetch(`/api/storefront/product/${encodeURIComponent(id)}`, {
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
  };
}
