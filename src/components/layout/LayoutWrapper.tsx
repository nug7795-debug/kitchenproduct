'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Footer } from './Footer';
import { isHomeOfferPathname } from '../../lib/routes';
import { getOrInitOfferEndsAt } from '../../lib/offer-timer';

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHomePage = isHomeOfferPathname(pathname);

  React.useEffect(() => {
    // Initialize shared offer ends time once for first-time visitors without resetting expired timers
    getOrInitOfferEndsAt();
  }, [pathname]);

  // Hide layout elements on specialized pages
  const isCheckout = pathname?.startsWith('/checkout');
  const isPayment = pathname?.toLowerCase()?.startsWith('/payment') || 
                    pathname?.toLowerCase()?.startsWith('/paymentconfirmation') || 
                    pathname?.toLowerCase()?.startsWith('/paymentfailed');
  const isAdmin = pathname?.startsWith('/admin');
  const isSearch = pathname?.startsWith('/search');
  const isProduct = pathname?.startsWith('/product');
  const shouldHide = isCheckout || isPayment || isAdmin || isSearch || isProduct;

  const isFooterPage = pathname === '/about' ||
                       pathname === '/privacy' ||
                       pathname === '/terms' ||
                       pathname === '/disclaimer' ||
                       pathname === '/dmca' ||
                       pathname === '/return-refund' ||
                       pathname === '/shipping' ||
                       pathname === '/affiliate-disclosure' ||
                       pathname === '/compliance' ||
                       pathname === '/contact';

  if (shouldHide) {
    return <>{children}</>;
  }

  const hasHeader = !isHomePage && pathname !== '/cart' && pathname !== '/settings' && !isFooterPage;

  return (
    <div className="flex flex-col min-h-screen items-center overflow-x-clip bg-slate-100">
      <div className="w-full bg-white shadow-2xl relative flex flex-col min-h-screen max-w-[520px]">
        {hasHeader && (
          <div className="w-full max-w-[520px] shrink-0">
            <Header />
          </div>
        )}
        <main className="flex-grow flex flex-col justify-between pb-0">
          <div>
            {children}
          </div>
          {!isHomePage && pathname !== '/cart' && pathname !== '/settings' && <Footer />}
        </main>
      </div>
    </div>
  );
}
