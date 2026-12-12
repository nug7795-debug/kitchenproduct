'use client';

import * as React from 'react';
import { Mail, Phone } from 'lucide-react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function ReturnRefundPage() {
  const settings = useStoreSettings();

  return (
    <PolicyPageLayout title="Return & Refund Policy" subtitle="Returns & Refunds">
      <p>
        At <strong className="text-[#2874f0]">{settings.storeName}</strong> ({settings.websiteDomain}), we maintain a transparent return, replacement, and refund process for all eligible orders.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        1. 7-Day Return &amp; Replacement Window
      </h2>
      <p>
        We offer a <strong>7-Day Return and Replacement Policy</strong> from the date of delivery. If you receive an item that is physically damaged, defective, missing parts, or different from what you ordered, you can request a replacement or full refund within 7 days of delivery.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        2. Eligibility Requirements
      </h2>
      <ul className="list-disc pl-5 space-y-1 text-slate-600">
        <li>The return/replacement request is submitted within 7 days of delivery.</li>
        <li>The product is unused and in its original condition (unless received damaged/defective).</li>
        <li>Original packaging, tags, manuals, warranty cards, and included accessories are intact.</li>
      </ul>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        3. Non-Returnable Items
      </h2>
      <ul className="list-disc pl-5 space-y-1 text-slate-600">
        <li>Items showing customer-caused physical damage or misuse after delivery.</li>
        <li>Personal care or consumable items once opened or unsealed (unless defective on arrival).</li>
        <li>Items missing original serial numbers, barcodes, or major accessories.</li>
      </ul>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        4. How to Initiate a Return
      </h2>
      <p>
        Reach out to our support team with your <strong>Order ID</strong>, a brief description of the issue, and clear photos or an unboxing video showing the defect or mismatch:
      </p>
      <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1.5 text-[11px]">
        <p className="flex items-center gap-2 font-bold text-slate-800">
          <Mail className="h-4 w-4 text-[#2874f0] shrink-0" />
          <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] hover:underline">
            {settings.supportEmail}
          </a>
        </p>
        <p className="flex items-center gap-2 font-bold text-slate-800">
          <Phone className="h-4 w-4 text-orange-500 shrink-0" />
          <a href={`tel:${settings.supportPhone.replace(/\s+/g, '')}`} className="text-[#2874f0] hover:underline">
            {settings.supportPhone}
          </a>{' '}
          <span className="font-normal text-slate-500">({settings.supportHours})</span>
        </p>
      </div>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        5. Refund Processing Timelines
      </h2>
      <ul className="list-disc pl-5 space-y-1 text-slate-600">
        <li>
          <strong>Prepaid / UPI Orders:</strong> Once the returned item is picked up and verified, refunds are credited back to the original payment source within <strong>3–5 business days</strong>.
        </li>
        <li>
          <strong>Cash on Delivery (COD) Orders:</strong> After return verification, refunds are transferred via UPI or bank transfer within <strong>48 hours</strong> upon confirmation of your payout details.
        </li>
        <li>
          <strong>Order Cancellations:</strong> Orders cancelled before dispatch are refunded in full within 2–3 business days.
        </li>
      </ul>
    </PolicyPageLayout>
  );
}
