'use client';

import * as React from 'react';
import { PackageCheck, ShieldCheck, Headphones } from 'lucide-react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function AboutPage() {
  const settings = useStoreSettings();

  return (
    <PolicyPageLayout title="About Us" subtitle="Store Information">
      <p>
        Welcome to <strong className="text-[#2874f0]">{settings.storeName}</strong> ({settings.websiteDomain}), an online shopping destination offering home &amp; kitchen essentials, travel gear &amp; luggage, consumer electronics, and everyday lifestyle products across India.
      </p>

      <p>
        Our goal is to provide clear product specifications, transparent pricing, nationwide delivery, and responsive customer support so every order is straightforward from checkout to doorstep delivery.
      </p>

      <div className="grid grid-cols-1 gap-3 pt-2">
        <div className="flex gap-3 items-start bg-slate-50 p-3.5 rounded-xl border border-slate-100">
          <PackageCheck className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xs font-black uppercase text-slate-800 tracking-wide">Quality &amp; Inspection</h2>
            <p className="text-xs text-slate-600 mt-1">
              Every order is verified prior to dispatch and packaged securely for transit through established courier partners across India.
            </p>
          </div>
        </div>

        <div className="flex gap-3 items-start bg-slate-50 p-3.5 rounded-xl border border-slate-100">
          <ShieldCheck className="h-5 w-5 text-[#388e3c] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xs font-black uppercase text-slate-800 tracking-wide">Transparent Policies</h2>
            <p className="text-xs text-slate-600 mt-1">
              All purchases are backed by our clear 7-day return &amp; replacement policy and published shipping timelines with no hidden surcharges.
            </p>
          </div>
        </div>

        <div className="flex gap-3 items-start bg-slate-50 p-3.5 rounded-xl border border-slate-100">
          <Headphones className="h-5 w-5 text-[#2874f0] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xs font-black uppercase text-slate-800 tracking-wide">Customer Support</h2>
            <p className="text-xs text-slate-600 mt-1">
              Our support team is available {settings.supportHours} via email and phone for order tracking, returns, and product assistance.
            </p>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
        <p>
          <strong>Operating Address:</strong> {settings.businessAddress}
        </p>
        <p>
          <strong>Email:</strong>{' '}
          <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] hover:underline">
            {settings.supportEmail}
          </a>{' '}
          | <strong>Phone:</strong>{' '}
          <a href={`tel:${settings.supportPhone.replace(/\s+/g, '')}`} className="text-[#2874f0] hover:underline">
            {settings.supportPhone}
          </a>
        </p>
      </div>
    </PolicyPageLayout>
  );
}
