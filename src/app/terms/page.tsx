'use client';

import * as React from 'react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function TermsPage() {
  const settings = useStoreSettings();

  return (
    <PolicyPageLayout title="Terms & Conditions" subtitle="Store Terms">
      <p>
        Welcome to <strong className="text-[#2874f0]">{settings.storeName}</strong> ({settings.websiteDomain}). By accessing our website or placing an order, you agree to comply with and be bound by the following Terms &amp; Conditions.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        1. Eligibility &amp; Store Use
      </h2>
      <p>
        You confirm that you are at least 18 years of age (or using the site under parental/guardian supervision) and that all contact, shipping, and billing information provided during checkout is accurate and complete.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        2. Product Information, Pricing &amp; Orders
      </h2>
      <p>
        We strive to display product descriptions, specifications, images, availability, and prices (including applicable taxes in INR) accurately. In the event of a typographical pricing error, stock unavailability, or suspected fraudulent activity, we reserve the right to cancel or refuse an order and initiate a full refund for any prepaid amount.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        3. Payments &amp; Billing
      </h2>
      <p>
        Supported payment options (such as UPI or Cash on Delivery where available) are displayed transparently at checkout prior to order confirmation. No hidden charges are added after order placement.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        4. Shipping, Returns &amp; Refunds
      </h2>
      <p>
        Order dispatch, delivery timelines, and return/refund eligibility are governed by our published Shipping Policy and Return &amp; Refund Policy.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        5. Intellectual Property
      </h2>
      <p>
        All website design, layout, and original content on {settings.websiteDomain} belong to {settings.storeName} or their respective rights holders. Third-party product names and brands, where referenced, remain the property of their respective owners. You may not copy, scrape, or republish site material for commercial use without prior written permission.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        6. Limitation of Liability &amp; Governing Law
      </h2>
      <p>
        To the maximum extent permitted under applicable Indian law, {settings.storeName} shall not be liable for indirect or consequential damages arising from website use or courier delays beyond our reasonable control. These terms are governed by the laws of India.
      </p>

      <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-600">
        For questions regarding these Terms, contact{' '}
        <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] hover:underline font-bold">
          {settings.supportEmail}
        </a>{' '}
        or call {settings.supportPhone}.
      </div>
    </PolicyPageLayout>
  );
}
