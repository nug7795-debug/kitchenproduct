'use client';

import * as React from 'react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function DmcaPage() {
  const settings = useStoreSettings();

  return (
    <PolicyPageLayout title="DMCA & IP Policy" subtitle="Intellectual Property">
      <p>
        <strong className="text-[#2874f0]">{settings.storeName}</strong> ({settings.websiteDomain}) respects the intellectual property rights of creators, brands, and rights holders. We respond promptly to valid notices of alleged copyright or trademark infringement.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        1. Submitting an Infringement Notice
      </h2>
      <p>
        If you are an intellectual property owner or an authorized representative and believe that any listing, image, or content on {settings.websiteDomain} infringes your rights, please send a written takedown notice containing:
      </p>
      <ul className="list-disc pl-5 space-y-1 text-slate-600">
        <li>Identification of the copyrighted work or trademark claimed to be infringed.</li>
        <li>Exact URL(s) on our website where the material appears.</li>
        <li>Your full name, organization, email address, and phone number.</li>
        <li>A good-faith statement and proof of authorization to act on behalf of the rights holder.</li>
      </ul>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        2. Designated Contact for Notices
      </h2>
      <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl text-[11px] space-y-1">
        <p>
          <strong>Email:</strong>{' '}
          <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] hover:underline font-bold">
            {settings.supportEmail}
          </a>
        </p>
        <p>
          <strong>Address:</strong> {settings.businessAddress}
        </p>
      </div>

      <p className="text-[11px] text-slate-500">
        Valid notices are typically reviewed within 2–3 business days, and verified infringing content is removed or restricted promptly.
      </p>
    </PolicyPageLayout>
  );
}
