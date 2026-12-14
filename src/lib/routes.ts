export const DEFAULT_CAMPAIGN = 'kitchen-offers';
export const DEFAULT_OFFER = 'a1kitchenv2';
export const HOME_OFFER_PATH = `/${DEFAULT_CAMPAIGN}/OFFER/${DEFAULT_OFFER}`;

export function isHomeOfferPathname(pathname?: string | null): boolean {
  if (!pathname || pathname === '/') return true;
  return /^\/[^/]+\/OFFER\/[^/]+(?:\/index\.php)?\/?$/i.test(pathname);
}
