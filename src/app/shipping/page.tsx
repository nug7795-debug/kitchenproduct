'use client';

import * as React from 'react';
import { Truck, Clock, Mail } from 'lucide-react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function ShippingPolicyPage() {
  const settings = useStoreSettings();

  return (
    <PolicyPageLayout
      title="Shipping & Delivery Policy"
      subtitle="Delivery & Logistics"
      icon={<Truck className="h-4 w-4" />}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-slate-50 border border-slate-100 p-3 rounded-lg text-center">
          <Clock className="h-5 w-5 text-orange-500 mx-auto mb-1" />
          <p className="text-[11px] font-black text-slate-800">24–48 Hours</p>
          <p className="text-[10px] text-slate-500 font-medium">Order Dispatch Time</p>
        </div>
        <div className="bg-slate-50 border border-slate-100 p-3 rounded-lg text-center">
          <Truck className="h-5 w-5 text-[#388e3c] mx-auto mb-1" />
          <p className="text-[11px] font-black text-slate-800">3–6 Business Days</p>
          <p className="text-[10px] text-slate-500 font-medium">All-India Delivery</p>
        </div>
      </div>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
          1. Shipping Coverage &amp; Courier Partners
        </h2>
        <p className="text-slate-600">
          {settings.storeName} delivers to serviceable PIN codes across India through established logistics partners including BlueDart, Delhivery, Xpressbees, Shadowfax, and India Post.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
          2. Processing &amp; Estimated Delivery Timelines
        </h2>
        <ul className="list-disc pl-5 space-y-1 text-slate-600">
          <li>
            Confirmed orders are typically packed and dispatched within <strong>24 to 48 hours</strong> (excluding Sundays and public holidays).
          </li>
          <li>
            <strong>Metro &amp; Tier-1 Cities:</strong> Estimated delivery in <strong>2 to 4 business days</strong>.
          </li>
          <li>
            <strong>Rest of India:</strong> Estimated delivery in <strong>3 to 6 business days</strong>.
          </li>
        </ul>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
          3. Shipping Charges
        </h2>
        <p className="text-slate-600">
          Applicable shipping charges (or free promotional shipping) are clearly displayed on the checkout summary before you complete payment. No hidden fees are added after order confirmation.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
          4. Order Tracking &amp; Damaged Packages
        </h2>
        <p className="text-slate-600">
          Once dispatched, tracking details are shared via SMS or email. If the outer package appears tampered with or visibly damaged at delivery, please report it to our support team within 24 hours so we can arrange a prompt replacement under our 7-Day Return Policy.
        </p>
      </section>

      <div className="bg-[#2874f0]/5 border border-[#2874f0]/20 rounded-xl p-4 space-y-1.5">
        <p className="text-xs font-black text-[#2874f0] uppercase tracking-wide flex items-center gap-1.5">
          <Mail className="h-4 w-4" /> Shipping Assistance
        </p>
        <div className="text-[11px] font-medium text-slate-700 space-y-0.5">
          <p>
            <strong>Email:</strong>{' '}
            <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] underline">
              {settings.supportEmail}
            </a>
          </p>
          <p>
            <strong>Helpline:</strong>{' '}
            <a href={`tel:${settings.supportPhone.replace(/\s+/g, '')}`} className="text-[#2874f0] underline">
              {settings.supportPhone}
            </a>{' '}
            ({settings.supportHours})
          </p>
          <p>
            <strong>Operating Address:</strong> {settings.businessAddress}
          </p>
        </div>
      </div>
    </PolicyPageLayout>
  );
}
