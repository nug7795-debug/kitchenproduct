'use client';

import * as React from 'react';
import Link from 'next/link';
import { useStoreSettings } from '../../lib/use-store-settings';

const FOOTER_LINKS = [
  { label: 'About Us', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Return & Refund', href: '/return-refund' },
  { label: 'Shipping Policy', href: '/shipping' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'DMCA', href: '/dmca' },
  { label: 'Business Compliance', href: '/compliance' },
];

export const Footer = () => {
  const settings = useStoreSettings();

  return (
    <footer className="w-full max-w-[520px] mx-auto bg-white border-t border-slate-200 text-center font-sans mt-auto py-5 px-4">
      <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 mb-3">
        {FOOTER_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="text-[11.5px] font-medium text-[#5f6368] hover:text-[#2874f0] hover:underline transition-colors"
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="text-[11px] text-[#757575] space-y-1">
        <p>
          Support:{' '}
          <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] hover:underline">
            {settings.supportEmail}
          </a>{' '}
          • {settings.supportPhone}
        </p>
        <p className="text-[#878787]">
          © 2026 {settings.storeName} ({settings.websiteDomain}) — All Rights Reserved
        </p>
      </div>
    </footer>
  );
};
