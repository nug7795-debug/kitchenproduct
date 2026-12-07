export const HOME_OFFER_PATH = '/ZequZCA/OFFER/deal99';

export function isHomeOfferPathname(pathname?: string | null): boolean {
  if (!pathname || pathname === '/') return true;
  return /^\/[^/]+\/OFFER\/[^/]+\/?$/i.test(pathname);
}
