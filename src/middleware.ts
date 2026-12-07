import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { HOME_OFFER_PATH } from './lib/routes';

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = HOME_OFFER_PATH;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/'],
};
