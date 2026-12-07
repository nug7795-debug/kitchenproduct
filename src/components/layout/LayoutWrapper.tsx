'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Footer } from './Footer';

let hasShownInitialHomeSplash = false;

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const shouldStartWithSplash = !hasShownInitialHomeSplash && pathname === '/';
  const [splashMounted, setSplashMounted] = React.useState<boolean>(shouldStartWithSplash);
  const [splashHidden, setSplashHidden] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (!splashMounted) return;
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
    // Initialize shared offer ends time to 15 minutes from now on fresh load/refresh if not exists
    const stored = localStorage.getItem('shared_offer_ends_at');
    if (stored) {
      const endsAt = parseInt(stored, 10);
      if (endsAt > Date.now()) {
        return; // Valid timer exists
      }
    }
    const endsAt = Date.now() + 15 * 60 * 1000;
    localStorage.setItem('shared_offer_ends_at', endsAt.toString());
  }, [pathname]);

  // Keep browser address bar on the root Home Offer URL across all storefront pages
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    if (pathname?.startsWith('/admin')) return;

    const timer = window.setTimeout(() => {
      if (window.location.pathname !== '/' || window.location.search || window.location.hash) {
        try {
          History.prototype.replaceState.call(window.history, window.history.state, '', '/');
        } catch {
          // Ignore replaceState errors
        }
      }
    }, 150);

    return () => window.clearTimeout(timer);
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
                       pathname === '/contact';

  if (shouldHide) {
    return <>{children}</>;
  }

  const hasHeader = pathname !== '/' && pathname !== '/cart' && pathname !== '/settings' && !isFooterPage;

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
            {pathname !== '/' && pathname !== '/cart' && pathname !== '/settings' && <Footer />}
          </main>
        </div>
      </div>
    </>
  );
}
