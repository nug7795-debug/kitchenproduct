'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SquarePlay, LayoutGrid, User, ShoppingCart } from 'lucide-react';
import { cn } from '../../lib/utils';

const HomeNavIcon = ({ isActive, className }: { isActive: boolean; className?: string }) => {
  if (isActive) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M11.1 2.75a1.5 1.5 0 0 1 1.8 0l7.5 5.625A1.5 1.5 0 0 1 21 9.575V19.5A2.5 2.5 0 0 1 18.5 22h-3.75a.75.75 0 0 1-.75-.75V15.5a2 2 0 1 0-4 0v5.75a.75.75 0 0 1-.75.75H5.5A2.5 2.5 0 0 1 3 19.5V9.575a1.5 1.5 0 0 1 .6-1.2l7.5-5.625Z"
          fill="#2874f0"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 10.25 12 3l9 7.25V19.5A2.5 2.5 0 0 1 18.5 22h-13A2.5 2.5 0 0 1 3 19.5v-9.25Z" />
      <path d="M9.5 22v-6.5a2.5 2.5 0 0 1 5 0V22" />
    </svg>
  );
};

interface NavItem {
  name: string;
  icon: React.ComponentType<any>;
  href: string;
  activePath: string;
  badge?: number | string;
}

const navItems: NavItem[] = [
  { name: 'Home', icon: HomeNavIcon, href: '/', activePath: '/' },
  { name: 'Play', icon: SquarePlay, href: '/', activePath: '/offers' },
  { name: 'Categories', icon: LayoutGrid, href: '/', activePath: '/categories' },
  { name: 'Account', icon: User, href: '/', activePath: '/settings' },
  { name: 'Cart', icon: ShoppingCart, href: '/cart', activePath: '/cart' },
];

export const BottomNav = () => {
  const pathname = usePathname();
  const [cartCount, setCartCount] = React.useState(0);

  React.useEffect(() => {
    const updateCount = () => {
      try {
        const cached = localStorage.getItem('cart_items');
        if (cached) {
          const items = JSON.parse(cached);
          setCartCount(Array.isArray(items) ? items.length : 0);
        } else {
          setCartCount(0);
        }
      } catch {
        setCartCount(0);
      }
    };
    updateCount();
    window.addEventListener('storage', updateCount);
    window.addEventListener('cart-updated', updateCount);
    return () => {
      window.removeEventListener('storage', updateCount);
      window.removeEventListener('cart-updated', updateCount);
    };
  }, []);

  const itemsWithBadge = navItems.map((item) =>
    item.name === 'Cart' && cartCount > 0 ? { ...item, badge: cartCount } : item
  );

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[520px] bg-white border-t border-slate-200 flex items-center justify-around h-[60px] z-[60] shadow-[0_-1px_4px_rgba(0,0,0,0.06)]">
      {itemsWithBadge.map((item) => {
        const isActive =
          pathname === item.activePath ||
          (item.activePath !== '/' && pathname?.startsWith(item.activePath)) ||
          (item.activePath === '/' && pathname === '/');
        const Icon = item.icon;

        return (
          <Link
            key={item.name}
            href={item.href}
            onClick={(e) => {
              if (pathname === '/' && item.href === '/') {
                if (item.name === 'Home' || item.name === 'Account') {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (item.name === 'Play' || item.name === 'Categories') {
                  const el = document.getElementById('products-section');
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: 'smooth' });
                  }
                }
              }
            }}
            className="flex flex-col items-center justify-center h-full min-w-[64px] relative select-none cursor-pointer"
            style={{ textDecoration: 'none' }}
          >
            <div className="relative flex items-center justify-center">
              {item.name === 'Home' ? (
                <HomeNavIcon isActive={isActive} className="h-[22px] w-[22px]" />
              ) : (
                <Icon
                  strokeWidth={1.8}
                  className={cn(
                    'h-[22px] w-[22px] transition-colors duration-150',
                    isActive ? 'text-[#2874f0]' : 'text-[#4b5563]'
                  )}
                />
              )}
              {item.badge && (
                <span className="absolute -top-1.5 -right-2 flex h-[16px] min-w-[16px] px-1 items-center justify-center rounded-full bg-[#ff4343] text-[9px] font-black text-white border-[1.5px] border-white shadow-xs">
                  {item.badge}
                </span>
              )}
            </div>
            <span
              className={cn(
                'text-[11px] mt-0.5 transition-colors duration-150 leading-tight',
                isActive ? 'text-[#2874f0] font-semibold' : 'text-[#4b5563] font-medium'
              )}
            >
              {item.name}
            </span>
          </Link>
        );
      })}
    </nav>
  );
};
