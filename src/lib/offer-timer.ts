'use client';

import * as React from 'react';

export const OFFER_STORAGE_KEY = 'shared_offer_ends_at';
export const OFFER_DURATION_SECONDS = 15 * 60;

/**
 * Returns the persisted offer end timestamp (ms).
 * Initializes or automatically restarts a fresh 15-minute window whenever the previous timer expires,
 * so homepage, product, checkout, and payment pages stay synchronized and never show "Time is up!".
 */
export function getOrInitOfferEndsAt(): number {
  if (typeof window === 'undefined') {
    return Date.now() + OFFER_DURATION_SECONDS * 1000;
  }

  try {
    const now = Date.now();
    const raw = window.localStorage.getItem(OFFER_STORAGE_KEY);
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > now) {
        return parsed;
      }
    }

    const endsAt = now + OFFER_DURATION_SECONDS * 1000;
    window.localStorage.setItem(OFFER_STORAGE_KEY, String(endsAt));
    return endsAt;
  } catch {
    return Date.now() + OFFER_DURATION_SECONDS * 1000;
  }
}

export function getRemainingOfferSeconds(): number {
  const endsAt = getOrInitOfferEndsAt();
  const diffMs = endsAt - Date.now();
  if (diffMs <= 0) return OFFER_DURATION_SECONDS;
  return Math.ceil(diffMs / 1000);
}

/**
 * Formats seconds as M:SS (e.g. 15:00, 4:12, 0:05).
 */
export function formatOfferTimerColon(seconds: number, padMinutes = false): string {
  const safeSeconds = seconds <= 0 ? OFFER_DURATION_SECONDS : seconds;
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  const mStr = padMinutes ? String(mins).padStart(2, '0') : String(mins);
  const sStr = String(secs).padStart(2, '0');
  return `${mStr}:${sStr}`;
}

/**
 * Formats seconds as "MMmin SSsec".
 */
export function formatOfferTimerVerbose(seconds: number): string {
  const safeSeconds = seconds <= 0 ? OFFER_DURATION_SECONDS : seconds;
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}min ${String(secs).padStart(2, '0')}sec`;
}

/**
 * Formats seconds as "14m 5s".
 */
export function formatOfferTimerShort(seconds: number): string {
  const safeSeconds = seconds <= 0 ? OFFER_DURATION_SECONDS : seconds;
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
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
