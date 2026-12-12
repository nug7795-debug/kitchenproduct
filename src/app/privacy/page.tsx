'use client';

import * as React from 'react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function PrivacyPage() {
  const settings = useStoreSettings();

  return (
    <PolicyPageLayout title="Privacy Policy" subtitle="Data & Privacy">
      <p>
        At <strong className="text-[#2874f0]">{settings.storeName}</strong> ({settings.websiteDomain}), we value your privacy and are committed to protecting your personal information in accordance with applicable Indian data protection and e-commerce guidelines.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        1. Information We Collect
      </h2>
      <p>When you browse or place an order on our store, we may collect:</p>
      <ul className="list-disc pl-5 space-y-1 text-slate-600">
        <li>
          <strong>Contact &amp; Delivery Details:</strong> Your name, mobile number, email address, delivery address, city, state, and PIN code required to process and ship orders.
        </li>
        <li>
          <strong>Order &amp; Payment References:</strong> Order items, transaction IDs, and payment status. We do not collect or store your UPI PIN, bank login credentials, or full card numbers.
        </li>
        <li>
          <strong>Technical &amp; Usage Data:</strong> Browser type, device information, IP address, pages visited, and cart interactions for site functionality and fraud prevention.
        </li>
      </ul>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        2. How We Use Your Information
      </h2>
      <ul className="list-disc pl-5 space-y-1 text-slate-600">
        <li>Processing, confirming, dispatching, and delivering your orders.</li>
        <li>Sending order updates, AWB tracking links, and customer support responses.</li>
        <li>Handling returns, replacements, refunds, and dispute resolution.</li>
        <li>Improving storefront performance, preventing unauthorized activity, and measuring marketing effectiveness.</li>
      </ul>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        3. Cookies, Analytics &amp; Advertising Pixels
      </h2>
      <p>
        We use cookies, local storage, and measurement tools (such as the Meta Pixel) to keep your shopping cart active, understand storefront performance, and measure the effectiveness of our advertisements. You can manage or disable cookies through your browser settings or adjust ad preferences directly within your Meta/Facebook account settings.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        4. Sharing of Information
      </h2>
      <p>
        We do not sell your personal data. We share necessary order and delivery information only with trusted third-party service providers such as courier/logistics partners, payment gateway/UPI processors, and SMS/notification providers strictly to fulfill your order or comply with legal obligations.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        5. Data Security &amp; Retention
      </h2>
      <p>
        We use reasonable technical and administrative safeguards to protect customer records. Order and transaction records are retained only as long as necessary to provide customer service, process returns/warranties, and fulfill tax or legal compliance requirements.
      </p>

      <h2 className="text-sm font-black uppercase text-slate-900 tracking-wide pt-1">
        6. Your Rights &amp; Grievance Contact
      </h2>
      <p>
        You may request access to, correction of, or deletion of your personal contact details (subject to legal record-keeping obligations) by contacting our Grievance &amp; Support team:
      </p>
      <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 text-[11px] text-slate-700 space-y-1">
        <p>
          <strong>Email:</strong>{' '}
          <a href={`mailto:${settings.supportEmail}`} className="text-[#2874f0] hover:underline">
            {settings.supportEmail}
          </a>
        </p>
        <p>
          <strong>Phone:</strong>{' '}
          <a href={`tel:${settings.supportPhone.replace(/\s+/g, '')}`} className="text-[#2874f0] hover:underline">
            {settings.supportPhone}
          </a>{' '}
          ({settings.supportHours})
        </p>
        <p>
          <strong>Address:</strong> {settings.businessAddress}
        </p>
      </div>
    </PolicyPageLayout>
  );
}
