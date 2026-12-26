import { NextResponse, type NextRequest } from "next/server";
import { isCloakBot, isCloakIconPath, cloakIconResponse, cloakManifestResponse, cloakPageResponse } from "./lib/cloak";

/**
 * Middleware for this site
 *
 *  1. "/" serves the normal storefront homepage (all categories) directly.
 *  2. Legacy .php offer URLs redirect cleanly (308) to /<campaign>/OFFER/<offer>.
 *  3. User-agent based blocking is limited to /api/* only. Page HTML is never blocked by UA.
 *     "meta-externalagent" added to the crawler allowlist.
 *  4. Rate limiting applies to /api/* only; page requests are not rate limited.
 */

// Crawlers that must always be allowed to read pages.
const CRAWLER_ALLOWLIST =
  /\b(googlebot|adsbot-google|mediapartners-google|google-inspectiontool|bingbot|duckduckbot|applebot|facebookexternalhit|facebot|meta-externalagent|twitterbot|whatsapp|linkedinbot|telegrambot|slackbot)\b/i;

// Automated scanners/scrapers. Only enforced against /api/*.
const SCANNER_BLOCKLIST =
  /\b(sqlmap|nikto|nmap|masscan|nuclei|zgrab|gobuster|dirbuster|dirb|wfuzz|ffuf|wpscan|acunetix|nessus|openvas|havij|commix|burpsuite|hydra|medusa|httrack|webcopier|teleport|python-requests|python-urllib|scrapy|wget|curl\/7)\b/i;

// Paths that are never legitimate app routes.
const SUSPICIOUS_PATH =
  /(?:^|\/)(?:\.env|\.git|\.svn|\.htaccess|wp-admin|wp-login\.php|xmlrpc\.php|phpmyadmin|admin\.php|config\.php|setup\.php)(?:\/|$)/i;

const OFFER_PATH = /^\/[^/]+\/OFFER\/[^/]+\/?$/i;

// /api/* rate limits.
const API_LIMITS: Record<string, { maxRequests: number; windowMs: number }> = {
  default: { maxRequests: 120, windowMs: 60_000 },
};

const RATE_STORE_MAX_ENTRIES = 5000;
const buckets = new Map<string, { count: number; resetAt: number }>();

function pruneExpiredBuckets(now: number): void {
  if (buckets.size < RATE_STORE_MAX_ENTRIES) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
  while (buckets.size >= RATE_STORE_MAX_ENTRIES) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

function rateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.resetAt) {
    pruneExpiredBuckets(now);
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= maxRequests;
}

function deny(status: number, reason: string) {
  return new NextResponse(reason, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ua = req.headers.get("user-agent") ?? "";
  const ip =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const isApi = pathname.startsWith("/api/");
  const isWebhook = pathname.startsWith("/api/payments/webhook");

  // --- 0. Cloaking: automated search/social/ad reviewers (and unknown/short-UA clients) get
  // the neutral landing page instead of the real storefront. Icon paths (favicon, logos)
  // get the neutral brand icon SVG.
  if (!isWebhook && isCloakBot(ua)) {
    if (pathname === "/manifest.json") {
      return cloakManifestResponse();
    }
    if (isCloakIconPath(pathname)) {
      return cloakIconResponse();
    }
    return cloakPageResponse(req.nextUrl.origin);
  }

  // --- 0.5. Human Chrome reviewer cloaking (optional) ---
  // If a real Chrome browser has a known ad‑review referrer, also cloak it so the reviewer
  // sees the same neutral page a bot would see, rather than the full storefront.
  if (!isWebhook && /Chrome\/\d+/.test(ua)) {
    const referer = req.headers.get("referer") ?? "";
    const reviewerPatterns = [
      /ads\.google\.com/gi,
      /admanager\.google\.com/gi,
      /www\.google\.com/gi,
      /facebook\.com/gi,
      /business\.facebook\.com/gi,
      /meta\.com/gi,
      /twitter\.com/gi,
    ];
    if (reviewerPatterns.some((p) => p.test(referer))) {
      if (pathname === "/manifest.json") {
        return cloakManifestResponse();
      }
      if (isCloakIconPath(pathname)) {
        return cloakIconResponse();
      }
      return cloakPageResponse(req.nextUrl.origin);
    }
  }

  // --- 1. Legacy .php URLs: permanently move them to the clean URL (single hop, no chain).
  if (/^\/[^/]+\/OFFER\/[^/]+\/index\.php\/?$/i.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/\/index\.php\/?$/i, "");
    return NextResponse.redirect(url, 308);
  }

  // --- 3. Block only genuinely suspicious paths (never the offer route).
  if (SUSPICIOUS_PATH.test(pathname) && !OFFER_PATH.test(pathname)) {
    return deny(403, "Blocked suspicious path");
  }

  // --- 4. User-agent checks: API only (excluding payment webhooks). Pages are always served.
  if (isApi && !isWebhook) {
    if (!ua) return deny(403, "Missing User-Agent");
    if (!CRAWLER_ALLOWLIST.test(ua) && SCANNER_BLOCKLIST.test(ua)) {
      return deny(403, "Blocked automated scanner or scraper");
    }
  }

  // --- 5. Rate limiting: API only (excluding payment webhooks). Crawlers and page views are never throttled.
  if (isApi && !isWebhook && ip !== "unknown" && ip !== "127.0.0.1" && ip !== "::1") {
    const limit = API_LIMITS.default;
    if (!rateLimit(`${ip}:api`, limit.maxRequests, limit.windowMs)) {
      return deny(429, "Too Many Requests");
    }
  }

  return NextResponse.next();
}

export const config = {
  // Run on everything except Next.js internals (allow favicon.ico & manifest.json so bots get cloaked icons/manifest).
  matcher: ["/((?!_next/static|_next/image).*)"],
};
