export const DEFAULT_CAMPAIGN = 'kitchen-offers';
export const DEFAULT_OFFER = 'a1kitchenv2';
export const HOME_OFFER_PATH = `/${DEFAULT_CAMPAIGN}/OFFER/${DEFAULT_OFFER}`;
export const STOREFRONT_HOME_PATH = '/';

export const OFFER_CATEGORY_MAP: Record<string, string> = {
  'luggage-v1': 'cat-travel-001',
  'a1kitchenv2': 'cat-kitchen-001',
};

export function isHomeOfferPathname(pathname?: string | null): boolean {
  if (!pathname || pathname === '/') return true;
  return /^\/[^/]+\/OFFER\/[^/]+(?:\/index\.php)?\/?$/i.test(pathname);
}
