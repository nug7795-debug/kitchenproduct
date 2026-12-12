'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { POLICY_LAST_UPDATED } from '../../lib/use-store-settings';

interface PolicyPageLayoutProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  lastUpdated?: string;
  children: React.ReactNode;
}

export function PolicyPageLayout({
  title,
  subtitle,
  icon,
  lastUpdated = POLICY_LAST_UPDATED,
  children,
}: PolicyPageLayoutProps) {
  return (
    <div className="bg-[#f1f3f6] min-h-screen py-4 px-2.5 sm:px-4">
      <div className="bg-white max-w-[520px] mx-auto rounded-xl shadow-sm p-5 space-y-5">
        <div className="border-b border-slate-100 pb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#2874f0] hover:underline mb-3"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Store</span>
          </Link>

          {subtitle && (
            <div className="flex items-center gap-2 text-[#2874f0] font-black text-xs uppercase tracking-wider mb-1">
              {icon}
              <span>{subtitle}</span>
            </div>
          )}

          <h1 className="text-xl font-black text-slate-900 tracking-tight">{title}</h1>

          <p className="text-[11px] text-slate-500 font-semibold mt-1">
            Last Updated: {lastUpdated}
          </p>
        </div>

        <div className="text-slate-700 text-xs leading-relaxed space-y-4 font-medium">
          {children}
        </div>
      </div>
    </div>
  );
}
