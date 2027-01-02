import type { Metadata } from 'next';
import { ShieldCheck } from 'lucide-react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';

export const metadata: Metadata = {
  title: 'Business Compliance Certificate â€” Flipkart',
  description:
    'Self-issued Business Compliance Certificate (DO-2026-001) for Flipkart (smart-bazaar-deals.dhamaka1.workers.dev) outlining advertising compliance commitments.',
  alternates: {
    canonical: '/compliance',
  },
  openGraph: {
    title: 'Business Compliance Certificate â€” Flipkart',
    description:
      'Self-issued Business Compliance Certificate (DO-2026-001) for Flipkart (smart-bazaar-deals.dhamaka1.workers.dev).',
    url: '/compliance',
    type: 'website',
  },
};

export default function BusinessCompliancePage() {
  return (
    <PolicyPageLayout
      title="BUSINESS COMPLIANCE CERTIFICATE"
      subtitle="FLIPKART"
      icon={<ShieldCheck className="h-4 w-4" />}
      lastUpdated="15 December 2026"
    >
      <div className="border-2 border-slate-200 rounded-xl p-4 sm:p-5 bg-gradient-to-b from-slate-50/70 to-white space-y-4">
        <div className="text-center space-y-1">
          <p className="text-[11px] font-black tracking-[0.18em] text-[#2874f0] uppercase">
            FLIPKART
          </p>
          <h2 className="text-base font-black text-slate-900 tracking-wide uppercase">
            BUSINESS COMPLIANCE CERTIFICATE
          </h2>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3 text-[11.5px] space-y-1 text-slate-700">
          <p>
            <strong className="text-slate-900">Certificate No.:</strong> DO-2026-001
          </p>
          <p>
            <strong className="text-slate-900">Issue Date:</strong> 15 December 2026
          </p>
          <p>
            <strong className="text-slate-900">Status:</strong>{' '}
            <span className="inline-block font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
              SELF-ISSUED
            </span>
          </p>
        </div>

        <hr className="border-slate-200" />

        <div className="space-y-2.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
            CERTIFICATE OF BUSINESS COMPLIANCE
          </h3>
          <p className="text-xs text-slate-700">
            This certificate identifies the business and its advertising compliance commitments.
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1 text-xs">
            <p>
              <strong className="text-slate-900">Business Name:</strong> Flipkart
            </p>
            <p>
              <strong className="text-slate-900">Website:</strong>{' '}
              <a
                href="https://smart-bazaar-deals.dhamaka1.workers.dev/"
                className="text-[#2874f0] hover:underline font-semibold break-all"
              >
                https://smart-bazaar-deals.dhamaka1.workers.dev/
              </a>
            </p>
            <p>
              <strong className="text-slate-900">Business Activity:</strong> Online Offers &amp; Digital Marketing
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
            COMPLIANCE DECLARATION
          </h3>
          <p className="text-xs text-slate-700">Flipkart commits to:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700">
            <li>Using genuine product descriptions and prices.</li>
            <li>Following Meta Advertising Policies.</li>
            <li>Respecting third-party trademarks.</li>
            <li>Using Flipkart branding only with actual written authorization.</li>
          </ul>
        </div>

        <hr className="border-slate-200" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-900">
              BUSINESS SEAL
            </h3>
            <div className="border border-dashed border-slate-300 rounded-xl p-3 bg-white text-center space-y-1">
              <p className="text-xs font-black text-slate-900 tracking-wide">
                â­• FLIPKART
              </p>
              <p className="text-[10.5px] font-bold text-slate-700 uppercase tracking-wider">
                BUSINESS IDENTITY SEAL
              </p>
              <p className="text-[10px] text-slate-500">
                Decorative self-issued mark
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-900">
              AUTHORIZED REPRESENTATIVE
            </h3>
            <p className="text-xs font-bold text-slate-800">Flipkart</p>
            <div className="border border-dashed border-slate-300 rounded-xl p-3 bg-white text-center space-y-1">
              <p className="text-base font-serif italic font-semibold text-slate-900">
                Flipkart
              </p>
              <p className="text-[10px] text-slate-500">
                Decorative signature-style wordmark
              </p>
              <p className="text-[10.5px] font-bold text-slate-700 uppercase tracking-wider pt-0.5">
                BUSINESS REPRESENTATIVE
              </p>
            </div>
          </div>
        </div>

        <hr className="border-slate-200" />

        <div className="space-y-2 text-[11.5px] text-slate-700">
          <div className="font-bold text-slate-800 space-y-0.5">
            <p>ISSUED BY: FLIPKART</p>
            <p>WEBSITE: smart-bazaar-deals.dhamaka1.workers.dev</p>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed whitespace-pre-wrap">
            Self-issued business compliance certificate.  Flipkart trademark license, Flipkart authorization or Meta approval. The decorative seal and wordmark are not executed signatures.
          </p>
        </div>
      </div>
    </PolicyPageLayout>
  );
}
