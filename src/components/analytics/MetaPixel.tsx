'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

export function MetaPixel() {
  const pathname = usePathname();
  const [pixelId, setPixelId] = React.useState<string>('');

  React.useEffect(() => {
    const loadPixel = async () => {
      try {
        const res = await fetch('/api/upichange');
        if (res.ok) {
          const data = await res.json();
          const fbPixel = data.pixelId?.FacebookPixel || data.FacebookPixel || '';
          if (fbPixel) {
            setPixelId(fbPixel.toString().trim());
          }
        }
      } catch (e) {
        console.warn('Failed to load pixel settings:', e);
      }
    };
    loadPixel();
  }, []);

  React.useEffect(() => {
    if (!pixelId) return;

    if (!(window as any).fbq) {
      /* eslint-disable */
      (function(f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
        if (f.fbq) return;
        n = f.fbq = function() {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = !0;
        n.version = '2.0';
        n.queue = [];
        t = b.createElement(e);
        t.async = !0;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t, s);
      })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */

      (window as any).fbq('init', pixelId);
    }

    (window as any).fbq('track', 'PageView');
  }, [pixelId]);

  React.useEffect(() => {
    if (pixelId && (window as any).fbq) {
      (window as any).fbq('track', 'PageView');
    }
  }, [pathname, pixelId]);

  return null;
}
