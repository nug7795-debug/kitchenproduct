'use client';

import * as React from 'react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function AffiliateDisclosurePage() {
  const settings = useStoreSettings();

  return (
    <PolicyPageLayout title="Affiliate & Commercial Disclosure" subtitle="Transparency">
      <p>
        <strong className="text-[#2874f0]">{settings.storeName}</strong> ({settings.websiteDomain}) believes in clear, transparent disclosure about how products and promotions are presented on our website.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        1. Direct Orders &amp; Partner Links
      </h2>
      <p>
        Products listed on {settings.websiteDomain} are offered directly through our online storefront checkout. Where any external partner or referral links appear on our website, we may earn a small referral commission if you complete a purchase through those links.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        2. No Extra Cost to Customers
      </h2>
      <p>
        Any referral or partner commission never increases the price you pay. Total item pricing, discounts, and applicable shipping charges are displayed clearly before checkout confirmation.
      </p>

      <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-600">
        For questions about this disclosure, contact{' '}
        <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] hover:underline font-bold">
          {settings.supportEmail}
        </a>
        .
      </div>
    </PolicyPageLayout>
  );
}
