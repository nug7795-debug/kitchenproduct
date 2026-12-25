import { supabaseAdmin } from './supabase-admin';
import { applyDynamicBadges } from './badge-helper';
import { normalizeProductMedia } from './image-url';
import { OFFER_CATEGORY_MAP } from './routes';

export interface StorefrontCategory {
  id: string;
  name: string;
  slug: string;
  image_url?: string | null;
}

export interface StorefrontCatalogResult {
  products: any[];
  categories: StorefrontCategory[];
  badgesConfig: any;
}

const DEFAULT_BADGES_CONFIG = {
  enableDynamicBadges: true,
  trendingCount: 15,
  newArrivalCount: 5,
  bestSellerCount: 5,
};

const FALLBACK_CATEGORY_META: Record<string, { name: string; slug: string }> = {
  'cat-travel-001': { name: 'Travel', slug: 'travel' },
  'cat-kitchen-001': { name: 'Kitchen', slug: 'kitchen' },
};

function safeDecodeParam(value?: string): string {
  if (!value) return '';
  try {
    return decodeURIComponent(value).trim();
  } catch {
    return value.trim();
  }
}

/**
 * Loads active categories from D1.
 */
export async function getActiveCategoriesFromD1(): Promise<StorefrontCategory[]> {
  const { data, error } = await supabaseAdmin
    .from('categories')
    .select('id, name, slug, image_url')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to load categories');
  }

  return Array.isArray(data) ? data : [];
}

/**
 * Resolves an offer slug (and optional campaign slug) to a D1 category.
 */
export async function resolveOfferCategory(
  offer: string,
  campaign?: string
): Promise<StorefrontCategory | null> {
  const offerKey = safeDecodeParam(offer).toLowerCase();
  const campaignKey = safeDecodeParam(campaign).toLowerCase();
  if (!offerKey) return null;

  const categories = await getActiveCategoriesFromD1();
  const mappedCategoryId = OFFER_CATEGORY_MAP[offerKey];

  if (mappedCategoryId) {
    const matched = categories.find((c) => c.id === mappedCategoryId);
    if (matched) return matched;
    const fallback = FALLBACK_CATEGORY_META[mappedCategoryId];
    return {
      id: mappedCategoryId,
      name: fallback?.name || offer,
      slug: fallback?.slug || offerKey,
    };
  }

  const byOffer = categories.find(
    (c) =>
      c.slug?.toLowerCase() === offerKey ||
      c.id?.toLowerCase() === offerKey ||
      c.name?.toLowerCase() === offerKey
  );
  if (byOffer) return byOffer;

  if (campaignKey) {
    const byCampaign = categories.find((c) => c.slug?.toLowerCase() === campaignKey);
    if (byCampaign) return byCampaign;
  }

  return null;
}

/**
 * Loads the live storefront catalog from D1, optionally filtered by categoryId.
 */
export async function getStorefrontCatalogFromD1(options?: {
  categoryId?: string | null;
}): Promise<StorefrontCatalogResult> {
  const settingsRes = await supabaseAdmin
    .from('settings')
    .select('value')
    .eq('key', 'global_settings')
    .maybeSingle();

  if (settingsRes.error) {
    throw new Error(settingsRes.error.message || 'Database service unavailable');
  }

  const badgesConfig = settingsRes.data?.value?.badges || DEFAULT_BADGES_CONFIG;

  const categories = await getActiveCategoriesFromD1().catch(() => [] as StorefrontCategory[]);

  let query = supabaseAdmin
    .from('products')
    .select(`
      id,
      name,
      slug,
      price,
      sale_price,
      category_id,
      is_active,
      is_featured,
      is_new_arrival,
      is_best_seller,
      is_limited_time_deal,
      is_trending,
      created_at,
      categories (name, slug),
      product_images (image_url, is_featured)
    `)
    .eq('is_active', true);

  if (options?.categoryId) {
    query = query.eq('category_id', options.categoryId);
  }

  let response = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: true });

  let data: any[] | null = response.data;
  let error = response.error;

  if (
    error &&
    (error.message?.includes('is_limited_time_deal') ||
      error.message?.includes('is_trending') ||
      error.message?.includes('column'))
  ) {
    let fallbackQuery = supabaseAdmin
      .from('products')
      .select(`
        id,
        name,
        slug,
        price,
        sale_price,
        category_id,
        is_active,
        is_featured,
        is_new_arrival,
        is_best_seller,
        created_at,
        categories (name, slug),
        product_images (image_url, is_featured)
      `)
      .eq('is_active', true);

    if (options?.categoryId) {
      fallbackQuery = fallbackQuery.eq('category_id', options.categoryId);
    }

    const fallbackResponse = await fallbackQuery
      .order('created_at', { ascending: false })
      .order('id', { ascending: true });

    data = (fallbackResponse.data || []).map((item: any) => ({
      ...item,
      is_limited_time_deal: false,
      is_trending: false,
    }));
    error = fallbackResponse.error;
  }

  if (error) {
    throw new Error(error.message || 'Failed to load products');
  }

  const cleanData = (data || []).filter(
    (item: any) =>
      item &&
      item.is_active !== false &&
      ((Array.isArray(item.product_images) && item.product_images.length > 0) || item.imageUrl)
  );

  const processed = applyDynamicBadges(cleanData, badgesConfig);
  const normalized = processed.map((item: any) => normalizeProductMedia(item));

  // Shuffle products on each dynamic request so every open/refresh shows a fresh order
  for (let i = normalized.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [normalized[i], normalized[j]] = [normalized[j], normalized[i]];
  }

  return {
    products: normalized,
    categories,
    badgesConfig,
  };
}
