'use client';

import * as React from 'react';
import { Mail, MapPin, Phone, Send, CheckCircle, Clock, Building2 } from 'lucide-react';
import { PolicyPageLayout } from '../../components/layout/PolicyPageLayout';
import { useStoreSettings } from '../../lib/use-store-settings';

export default function ContactPage() {
  const settings = useStoreSettings();
  const [form, setForm] = React.useState({ name: '', email: '', orderId: '', message: '' });
  const [submittedMailto, setSubmittedMailto] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;

    const subject = encodeURIComponent(
      form.orderId.trim()
        ? `Support Request - Order ${form.orderId.trim()} (${form.name.trim()})`
        : `Customer Inquiry from ${form.name.trim()}`
    );
    const body = encodeURIComponent(
      `Name: ${form.name.trim()}\nEmail: ${form.email.trim()}${
        form.orderId.trim() ? `\nOrder ID: ${form.orderId.trim()}` : ''
      }\n\nMessage:\n${form.message.trim()}`
    );
    const mailtoHref = `mailto:${settings.supportEmail}?subject=${subject}&body=${body}`;
    setSubmittedMailto(mailtoHref);
    if (typeof window !== 'undefined') {
      window.location.href = mailtoHref;
    }
  };

  return (
    <PolicyPageLayout title="Contact Us" subtitle="Customer Support">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-slate-700">
          <div className="h-9 w-9 bg-indigo-500/10 rounded-lg flex items-center justify-center text-indigo-600 shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Business Name</p>
            <p className="text-sm font-bold text-slate-800">
              {settings.storeName} ({settings.websiteDomain})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-slate-700">
          <div className="h-9 w-9 bg-[#2874f0]/10 rounded-lg flex items-center justify-center text-[#2874f0] shrink-0">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Email Support</p>
            <a href={`mailto:${settings.supportEmail}`} className="text-sm font-bold text-[#2874f0] hover:underline">
              {settings.supportEmail}
            </a>
          </div>
        </div>

        <div className="flex items-center gap-3 text-slate-700">
          <div className="h-9 w-9 bg-orange-500/10 rounded-lg flex items-center justify-center text-orange-500 shrink-0">
            <Phone className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Phone Support</p>
            <a
              href={`tel:${settings.supportPhone.replace(/\s+/g, '')}`}
              className="text-sm font-bold text-slate-800 hover:underline"
            >
              {settings.supportPhone}
            </a>
          </div>
        </div>

        <div className="flex items-center gap-3 text-slate-700">
          <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-600 shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Support Hours</p>
            <p className="text-sm font-bold text-slate-800">{settings.supportHours}</p>
          </div>
        </div>

        <div className="flex items-start gap-3 text-slate-700">
          <div className="h-9 w-9 bg-[#388e3c]/10 rounded-lg flex items-center justify-center text-[#388e3c] shrink-0">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Operating Address</p>
            <p className="text-xs font-bold leading-snug text-slate-800">
              {settings.storeName}, {settings.businessAddress}
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-5">
        <h2 className="text-sm font-black uppercase text-slate-800 tracking-wide mb-3">
          Send an Inquiry
        </h2>

        {submittedMailto ? (
          <div className="bg-green-50 border border-green-200 text-green-900 rounded-xl p-4 space-y-2.5">
            <div className="flex gap-2.5 items-start">
              <CheckCircle className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-black">Inquiry Prepared</p>
                <p className="text-xs text-green-800 mt-1">
                  If your email app did not open automatically, click below to send your message directly to{' '}
                  <strong>{settings.supportEmail}</strong>.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={submittedMailto}
                className="inline-flex items-center gap-1.5 bg-[#2874f0] text-white text-xs font-bold px-3.5 py-2 rounded-lg hover:bg-[#1e60d5]"
              >
                <Mail className="h-3.5 w-3.5" />
                Open Email App
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmittedMailto(null);
                  setForm({ name: '', email: '', orderId: '', message: '' });
                }}
                className="text-xs font-bold text-slate-600 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
              >
                Write Another Message
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                Your Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Full Name"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm font-semibold text-slate-800 focus:bg-white focus:border-[#2874f0] outline-none transition-all"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                Your Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm font-semibold text-slate-800 focus:bg-white focus:border-[#2874f0] outline-none transition-all"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                Order ID (Optional)
              </label>
              <input
                type="text"
                value={form.orderId}
                onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                placeholder="e.g. ORD-12345"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm font-semibold text-slate-800 focus:bg-white focus:border-[#2874f0] outline-none transition-all"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                Message
              </label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="How can we help you today?"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm font-semibold text-slate-800 focus:bg-white focus:border-[#2874f0] outline-none transition-all resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#2874f0] hover:bg-[#1e60d5] text-white font-bold text-sm py-3 rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Send Message</span>
              <Send className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </PolicyPageLayout>
  );
}
