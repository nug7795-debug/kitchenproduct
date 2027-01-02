'use client';

import * as React from 'react';
import { supabase } from './supabase';

export interface StoreSettings {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  businessAddress: string;
  supportHours: string;
  websiteDomain: string;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Flipkart',
  supportEmail: 'support@smart-bazaar-deals.dhamaka1.workers.dev',
  supportPhone: '+91 8946084219',
  businessAddress: 'Embassy Tech Village, Outer Ring Road, Bengaluru 560103, Karnataka, India',
  supportHours: 'Monâ€“Sat, 9:00 AM â€“ 7:00 PM IST',
  websiteDomain: 'smart-bazaar-deals.dhamaka1.workers.dev',
};

export const POLICY_LAST_UPDATED = 'December 12, 2026';

function pickCleanStoreValue(value: unknown, fallback: string, blockedPattern?: RegExp): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (blockedPattern && blockedPattern.test(trimmed)) return fallback;
  return trimmed;
}

/**
 * Loads store settings read-only from the settings API (with Supabase fallback)
 * without modifying any persisted configuration.
 */
export function useStoreSettings(): StoreSettings {
  const [settings, setSettings] = React.useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  React.useEffect(() => {
    let active = true;
    const hostname =
      typeof window !== 'undefined' && window.location.hostname && window.location.hostname !== 'localhost'
        ? window.location.hostname.replace(/^www\./, '')
        : DEFAULT_STORE_SETTINGS.websiteDomain;

    const applyGlobalSettings = (dataVal: Record<string, any> | null | undefined) => {
      if (!active) return;
      const blockedBrand = /flpkart/i;
      setSettings({
        storeName: pickCleanStoreValue(dataVal?.storeName, DEFAULT_STORE_SETTINGS.storeName, blockedBrand),
        supportEmail: pickCleanStoreValue(dataVal?.supportEmail, DEFAULT_STORE_SETTINGS.supportEmail, blockedBrand),
        supportPhone: pickCleanStoreValue(dataVal?.supportPhone, DEFAULT_STORE_SETTINGS.supportPhone),
        businessAddress: pickCleanStoreValue(
          dataVal?.businessAddress,
          DEFAULT_STORE_SETTINGS.businessAddress,
          blockedBrand
        ),
        supportHours: pickCleanStoreValue(dataVal?.supportHours, DEFAULT_STORE_SETTINGS.supportHours),
        websiteDomain: hostname,
      });
    };

    async function loadSettings() {
      try {
        const res = await fetch('/api/settings', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json?.success && json.global_settings) {
            applyGlobalSettings(json.global_settings);
            return;
          }
        }
      } catch {
        // Fall back to direct Supabase read below
      }

      try {
        const { data } = await supabase
          .from('settings')
          .select('value')
          .eq('key', 'global_settings')
          .maybeSingle();
        applyGlobalSettings(data?.value);
      } catch (err) {
        console.error('Error loading store settings:', err);
        applyGlobalSettings(null);
      }
    }

    loadSettings();

    return () => {
      active = false;
    };
  }, []);

  return settings;
}
