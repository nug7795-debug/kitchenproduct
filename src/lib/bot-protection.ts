import type { NextRequest } from 'next/server';
import { isHomeOfferPathname } from './routes';

export interface BotCheckResult {
  allowed: boolean;
  status?: 403 | 429;
  reason?: string;
  retryAfterSeconds?: number;
  limit?: number;
  remaining?: number;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const RATE_STORE_MAX_ENTRIES = 5000;
const rateStore = new Map<string, RateBucket>();

// Legitimate search, social, and platform preview crawlers are always allowed
// from UA-based scraper checks (they still pass path exploit checks).
const ALLOWED_CRAWLER_RE =
  /\b(googlebot|adsbot-google|mediapartners-google|google-inspectiontool|bingbot|duckduckbot|applebot|facebookexternalhit|facebot|twitterbot|whatsapp|linkedinbot|telegrambot|slackbot)\b/i;

// Known vulnerability scanners, exploit tools, and aggressive site-mirroring scrapers.
const MALICIOUS_UA_RE =
  /\b(sqlmap|nikto|nmap|masscan|nuclei|zgrab|gobuster|dirbuster|dirb|wfuzz|ffuf|wpscan|acunetix|nessus|openvas|havij|commix|burpsuite|hydra|medusa|httrack|webcopier|teleport|offline explorer|sitesucker|scrapy|python-requests|aiohttp|libwww-perl)\b/i;

// Common exploit / scanner probe paths that do not exist in this Next.js app.
const BLOCKED_PATH_PATTERNS: RegExp[] = [
  /\/\.(?:env|git|svn|hg|bzr|htaccess|htpasswd|ds_store)(?:\/|$)/i,
  /\/(?:wp-login\.php|wp-admin|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|pma|myadmin|cgi-bin|server-status|actuator)\b/i,
  /(?:\.\.|%2e%2e|%252e%252e)/i,
];

const BLOCKED_SCRIPT_EXTENSION_RE = /\.(?:php|asp|aspx|jsp|cgi|pl|sql|sqlite)$/i;

interface RateRule {
  id: string;
  maxRequests: number;
  windowMs: number;
}

const SENSITIVE_POST_RULES: Array<{ prefix: string; rule: RateRule }> = [
  { prefix: '/api/send-otp', rule: { id: 'otp', maxRequests: 5, windowMs: 60_000 } },
  { prefix: '/api/orders', rule: { id: 'orders', maxRequests: 25, windowMs: 60_000 } },
  { prefix: '/api/initiate-payment', rule: { id: 'init-pay', maxRequests: 25, windowMs: 60_000 } },
  { prefix: '/api/payments/intent', rule: { id: 'pay-intent', maxRequests: 25, windowMs: 60_000 } },
  { prefix: '/api/payments/open-upi', rule: { id: 'open-upi', maxRequests: 30, windowMs: 60_000 } },
  { prefix: '/api/upload', rule: { id: 'upload', maxRequests: 20, windowMs: 60_000 } },
];

const GENERAL_API_RULE: RateRule = {
  id: 'api',
  maxRequests: 120,
  windowMs: 60_000,
};

const GENERAL_PAGE_RULE: RateRule = {
  id: 'page',
  maxRequests: 240,
  windowMs: 60_000,
};

// Paths exempted from strict rate-limiting (media streaming & external payment webhooks).
const RATE_LIMIT_EXEMPT_PREFIXES = [
  '/api/payments/webhook',
  '/api/media/',
  '/api/storage/',
  '/api/products/image',
];

export function getClientIp(request: NextRequest): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  return 'unknown';
}

function pruneExpiredBuckets(now: number): void {
  if (rateStore.size < RATE_STORE_MAX_ENTRIES) return;
  for (const [key, bucket] of rateStore) {
    if (bucket.resetAt <= now) {
      rateStore.delete(key);
    }
  }
  // If still full, evict oldest inserted entries.
  while (rateStore.size >= RATE_STORE_MAX_ENTRIES) {
    const oldestKey = rateStore.keys().next().value;
    if (!oldestKey) break;
    rateStore.delete(oldestKey);
  }
}

function consumeRateLimit(key: string, rule: RateRule, now: number): {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const existing = rateStore.get(key);
  if (!existing || existing.resetAt <= now) {
    pruneExpiredBuckets(now);
    rateStore.set(key, { count: 1, resetAt: now + rule.windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, rule.maxRequests - 1),
      retryAfterSeconds: 0,
    };
  }

  existing.count += 1;
  if (existing.count > rule.maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, rule.maxRequests - existing.count),
    retryAfterSeconds: 0,
  };
}

function resolveRateRule(pathname: string, method: string): RateRule | null {
  if (RATE_LIMIT_EXEMPT_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  if (method === 'POST') {
    for (const entry of SENSITIVE_POST_RULES) {
      if (pathname.startsWith(entry.prefix)) {
        return entry.rule;
      }
    }
  }

  if (pathname.startsWith('/api/')) {
    return GENERAL_API_RULE;
  }

  return GENERAL_PAGE_RULE;
}

export function evaluateRequestProtection(request: NextRequest): BotCheckResult {
  const pathname = request.nextUrl.pathname;
  const userAgent = (request.headers.get('user-agent') || '').trim();
  const isWebhook = pathname.startsWith('/api/payments/webhook');

  // 1. Block automated vulnerability scanner / exploit probe paths.
  for (const pattern of BLOCKED_PATH_PATTERNS) {
    if (pattern.test(pathname)) {
      return { allowed: false, status: 403, reason: 'Blocked suspicious path' };
    }
  }

  if (BLOCKED_SCRIPT_EXTENSION_RE.test(pathname) && !isHomeOfferPathname(pathname)) {
    return { allowed: false, status: 403, reason: 'Blocked suspicious path' };
  }

  // 2. Block known attack scanners and bulk scrapers (unless an explicitly allowed crawler).
  if (!isWebhook && userAgent && !ALLOWED_CRAWLER_RE.test(userAgent)) {
    if (MALICIOUS_UA_RE.test(userAgent)) {
      return { allowed: false, status: 403, reason: 'Blocked automated scanner or scraper' };
    }
  }

  // 3. Reject empty User-Agent on sensitive state-changing API POSTs (except webhooks).
  if (
    !isWebhook &&
    request.method === 'POST' &&
    !userAgent &&
    SENSITIVE_POST_RULES.some((entry) => pathname.startsWith(entry.prefix))
  ) {
    return { allowed: false, status: 403, reason: 'Missing User-Agent' };
  }

  // 4. Apply per-IP rate limiting (skip local loopback and missing proxy IP headers).
  const ip = getClientIp(request);
  if (ip === 'unknown' || ip === '127.0.0.1' || ip === '::1') {
    return { allowed: true };
  }

  const rule = resolveRateRule(pathname, request.method);
  if (!rule) {
    return { allowed: true };
  }

  const now = Date.now();
  const bucketKey = `${rule.id}:${ip}`;
  const result = consumeRateLimit(bucketKey, rule, now);

  if (!result.allowed) {
    return {
      allowed: false,
      status: 429,
      reason: 'Rate limit exceeded',
      retryAfterSeconds: result.retryAfterSeconds,
      limit: rule.maxRequests,
      remaining: 0,
    };
  }

  return {
    allowed: true,
    limit: rule.maxRequests,
    remaining: result.remaining,
  };
}
