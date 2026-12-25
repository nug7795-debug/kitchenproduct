'use client';

import * as React from 'react';

export const OFFER_STORAGE_KEY = 'shared_offer_ends_at';
export const OFFER_DURATION_SECONDS = 15 * 60;

/**
 * Returns the persisted offer end timestamp (ms).
 * Initializes it once for a first-time visitor and never resets an expired timestamp,
 * so homepage, product, checkout, and payment pages start and expire together.
 */
export function getOrInitOfferEndsAt(): number {
  if (typeof window === 'undefined') {
    return Date.now() + OFFER_DURATION_SECONDS * 1000;
  }

  try {
    const raw = window.localStorage.getItem(OFFER_STORAGE_KEY);
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }

    const endsAt = Date.now() + OFFER_DURATION_SECONDS * 1000;
    window.localStorage.setItem(OFFER_STORAGE_KEY, String(endsAt));
    return endsAt;
  } catch {
    return Date.now() + OFFER_DURATION_SECONDS * 1000;
  }
}

export function getRemainingOfferSeconds(): number {
  const endsAt = getOrInitOfferEndsAt();
  const diffMs = endsAt - Date.now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / 1000);
}

/**
 * Formats seconds as M:SS (e.g. 15:00, 4:12, 0:05) or "Time is up!" when 0.
 */
export function formatOfferTimerColon(seconds: number, padMinutes = false): string {
  if (seconds <= 0) return 'Time is up!';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const mStr = padMinutes ? String(mins).padStart(2, '0') : String(mins);
  const sStr = String(secs).padStart(2, '0');
  return `${mStr}:${sStr}`;
}

/**
 * Formats seconds as "MMmin SSsec" or "Time is up!" when 0.
 */
export function formatOfferTimerVerbose(seconds: number): string {
  if (seconds <= 0) return 'Time is up!';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}min ${String(secs).padStart(2, '0')}sec`;
}

/**
 * Formats seconds as "14m 5s" or "Time is up!" when 0.
 */
export function formatOfferTimerShort(seconds: number): string {
  if (seconds <= 0) return 'Time is up!';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

/**
 * Shared synchronized countdown hook across homepage, product, checkout, and payment pages.
 * Returns null before client hydration so SSR never flashes stale time.
 */
export function useSharedOfferTimer(): number | null {
  const [remaining, setRemaining] = React.useState<number | null>(null);

  React.useEffect(() => {
    const sync = () => {
      setRemaining(getRemainingOfferSeconds());
    };

    sync();
    const intervalId = window.setInterval(sync, 500);
    window.addEventListener('storage', sync);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return remaining;
}
