'use client';

import * as React from 'react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function DisclaimerPage() {
  const settings = useStoreSettings();

  return (
    <PolicyPageLayout title="Disclaimer" subtitle="Legal Notice">
      <p>
        The product listings, specifications, and general information published on{' '}
        <strong className="text-[#2874f0]">{settings.storeName}</strong> ({settings.websiteDomain}) are provided in good faith for informational and shopping purposes.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        1. Product Information &amp; Visuals
      </h2>
      <p>
        While we aim to keep product descriptions, dimensions, compatibility notes, and images accurate, minor variations in packaging, color rendering across screens, or manufacturer specifications may occur. Please review product specifications carefully before placing an order.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        2. Product Safety &amp; Usage
      </h2>
      <p>
        Kitchen appliances, electrical/audio equipment, sharp utensils, and household tools sold through {settings.storeName} should be installed and operated strictly in accordance with the manufacturer&apos;s user manual and safety precautions. Keep sharp or electrical products away from children where appropriate.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        3. Independent Storefront Notice
      </h2>
      <p>
        {settings.storeName} ({settings.websiteDomain}) operates as an independent online retailer. Any third-party brand names, model numbers, or product trademarks mentioned in catalog listings belong to their respective owners and are used solely to identify the corresponding products.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        4. External Links
      </h2>
      <p>
        Our website may link to third-party payment or courier tracking portals. We do not control the content or privacy practices of external websites and encourage you to review their respective policies.
      </p>

      <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-600">
        For questions regarding this Disclaimer, email{' '}
        <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] hover:underline font-bold">
          {settings.supportEmail}
        </a>
        .
      </div>
    </PolicyPageLayout>
  );
}
