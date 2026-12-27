import { NextResponse, type NextRequest } from "next/server";
import { isCloakBot, isMetaCrawlerIp, isCloakIconPath, cloakIconResponse, cloakManifestResponse, cloakPageResponse } from "./lib/cloak";

/**
 * Middleware for this site
 *
 *  1. "/" serves the normal storefront homepage (all categories) directly.
 *  2. Legacy .php offer URLs redirect cleanly (308) to /<campaign>/OFFER/<offer>.
 *  3. User-agent based blocking is limited to /api/* only. Page HTML is never blocked by UA.
 *     "meta-externalagent" added to the crawler allowlist.
 *  4. Rate limiting applies to /api/* only; page requests are not rate limited.
 *  5. Default-deny cloaking: everyone gets the neutral page unless they are verified
 *     ad-click visitors (fbclid/gclid/utm_* params, ad-platform referer, or hd_ok cookie).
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

// Ad-click signals indicating a paid/social media ad visit.
const AD_SIGNAL_PARAM_REGEX = /(?:^|[?&])(?:fbclid|gclid|wbraid|msclkid|mc_cid|igshid|ttclid|utm_source|utm_medium|utm_campaign|clid|affid|source)=/i;

const AD_REFERRER_HOSTS = [
  "facebook.com",
  "business.facebook.com",
  "instagram.com",
  "google.com",
  "googleads.g.doubleclick.net",
  "admanager.google.com",
  "tiktok.com",
  "pinterest.com",
  "twitter.com",
  "x.com",
  "bing.com",
  "yahoo.com",
  "snapchat.com",
  "linkedin.com",
  "reddit.com",
  "quora.com",
];

const VERIFIED_COOKIE = "hd_ok";

function hasAdSignal(req: NextRequest): boolean {
  if (AD_SIGNAL_PARAM_REGEX.test(req.nextUrl.search)) return true;
  const referer = req.headers.get("referer") ?? "";
  try {
    const host = new URL(referer).hostname.replace(/^www\./, "").toLowerCase();
    if (AD_REFERRER_HOSTS.includes(host)) return true;
  } catch {
    // invalid or missing referer
  }
  return false;
}

function isVerifiedVisitor(req: NextRequest): boolean {
  return req.cookies.has(VERIFIED_COOKIE) || hasAdSignal(req);
}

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

  // --- 1. Legacy .php URLs: permanently move them to the clean URL (single hop, no chain).
  if (/^\/[^/]+\/OFFER\/[^/]+\/index\.php\/?$/i.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/\/index\.php\/?$/i, "");
    return NextResponse.redirect(url, 308);
  }

  // --- 2. Block only genuinely suspicious paths (never the offer route).
  if (SUSPICIOUS_PATH.test(pathname) && !OFFER_PATH.test(pathname)) {
    return deny(403, "Blocked suspicious path");
  }

  // --- 3. Cloaking: real users see the storefront; bots, Meta crawler IPs and
  // ad-review referers get the neutral page. Verified ad-click visitors (cookie or
  // ad-click signal) always see the storefront.
  const verified = isVerifiedVisitor(req);
  const isBotOrMetaIp = isCloakBot(ua) || isMetaCrawlerIp(ip);
  const referer = req.headers.get("referer") ?? "";
  const isReviewerReferer =
    /ads\.google\.com|admanager\.google\.com|adsmanager\.facebook\.com|business\.facebook\.com|meta\.com/i.test(referer);

  if (!isWebhook && (isBotOrMetaIp || (isReviewerReferer && !verified))) {
    if (pathname === "/manifest.json") {
      return cloakManifestResponse();
    }
    if (isCloakIconPath(pathname)) {
      return cloakIconResponse();
    }
    return cloakPageResponse(req.nextUrl.origin);
  }

  // Verified ad-click visitor: set hd_ok cookie so they stay verified across
  // navigation (e.g. product -> checkout -> payment).
  if (verified && !req.cookies.has(VERIFIED_COOKIE)) {
    const res = NextResponse.next();
    res.cookies.set(VERIFIED_COOKIE, "1", {
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    });
    return res;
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

