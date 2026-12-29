'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNav } from './BottomNav';
import { isHomeOfferPathname } from '../../lib/routes';
import { getOrInitOfferEndsAt } from '../../lib/offer-timer';

let hasShownInitialHomeSplash = false;

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHomePage = isHomeOfferPathname(pathname);

  const shouldStartWithSplash = !hasShownInitialHomeSplash && isHomePage;
  const [splashMounted, setSplashMounted] = React.useState<boolean>(shouldStartWithSplash);
  const [splashHidden, setSplashHidden] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (!splashMounted) return;
    if (typeof navigator !== 'undefined' && navigator.webdriver) {
      hasShownInitialHomeSplash = true;
      setSplashMounted(false);
      return;
    }
    hasShownInitialHomeSplash = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const hideTimer = window.setTimeout(() => {
      setSplashHidden(true);
      document.body.style.overflow = prevOverflow;
    }, 650);

    const removeTimer = window.setTimeout(() => {
      setSplashMounted(false);
    }, 950);

    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(removeTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [splashMounted]);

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
    <>
      {splashMounted ? (
        <div
          id="fkLoader"
          className={`fk-loader-screen${splashHidden ? ' is-hidden' : ''}`}
          aria-live="polite"
        >
          <img
            src="/uploads/fk_splash_logo.png"
            className="loader-logo"
            alt="Loading"
          />
          <div className="loader-text">Loading Flipkart...</div>
        </div>
      ) : null}
      <div className="flex flex-col min-h-screen items-center overflow-x-clip bg-slate-100">
        <div className="w-full bg-white shadow-2xl relative flex flex-col min-h-screen max-w-[520px] pb-[60px]">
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
          <BottomNav />
        </div>
      </div>
    </>
  );
}
