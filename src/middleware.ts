import { NextResponse, type NextRequest } from "next/server";
import { isCloakBot, isMetaCrawlerIp, isCloakIconPath, cloakIconResponse, cloakManifestResponse, cloakPageResponse, computeCloakToken } from "./lib/cloak";

/**
 * Middleware for this site
 *
 *  1. "/" serves the normal storefront homepage (all categories) directly.
 *  2. Legacy .php offer URLs redirect cleanly (308) to /<campaign>/OFFER/<offer>.
 *  3. User-agent based blocking is limited to /api/* only. Page HTML is never blocked by UA.
 *     "meta-externalagent" added to the crawler allowlist.
 *  4. Rate limiting applies to /api/* only; page requests are not rate limited.
 *  5. Default-deny cloaking on ALL page routes. The storefront is served only when the
 *     visitor is human-like, not a review crawler/bot/Meta network, not an ad-review
 *     referer, is browsing from India on a MOBILE device, AND holds a valid hd_ok cookie
 *     whose value is a SHA-256 token bound to the browser User-Agent. A genuine mobile
 *     India ad click (fbclid/gclid/utm_* param or ad/social/search referer) gets the
 *     storefront directly and the cookie is issued automatically. Everyone else gets
 *     the neutral page, which is a dead end (no links or buttons lead to the store).
 *     Desktop browsers always get the neutral page (Meta's reviewers are desktop-based).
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

// Ad-review consoles / platform review tools. Traffic referred from these hosts
// is always cloaked, even if a valid hd_ok cookie is present.
const REVIEWER_REFERER_REGEX =
  /ads\.google\.com|admanager\.google\.com|adsmanager\.facebook\.com|business\.facebook\.com|meta\.com/i;

// Countries allowed to see the real storefront. Ad-review teams usually browse
// from outside India, so any other country always gets the neutral page.
const ALLOWED_COUNTRIES = ["IN"];

// Only mobile devices get the storefront. Real ad-click buyers are almost always
// on phones; Meta's ad reviewers typically review on desktop browsers.
const MOBILE_UA_REGEX = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i;

// Ad-click signals: query params appended by ad platforms, or a referer from an
// ad platform / search engine. Combined with the mobile-only + India checks, a
// genuine ad click enters the storefront directly (no gate page), while an
// ad-review click (desktop or outside India) still gets the neutral page.
const AD_SIGNAL_PARAM_REGEX =
  /[?&](?:fbclid|gclid|gbraid|wbraid|msclkid|ttclid|igshid|yclid|mc_cid|utm_source|utm_medium|utm_campaign|utm_content|utm_term|clid|affid)=/i;
const AD_REFERRER_REGEX =
  /(?:^|\.)(?:facebook\.com|fb\.me|instagram\.com|google\.com|googleadservices\.com|googlesyndication\.com|tiktok\.com|pinterest\.com|bing\.com|snapchat\.com|x\.com|twitter\.com|linkedin\.com)$/i;

function hasAdClickSignal(req: NextRequest): boolean {
  if (AD_SIGNAL_PARAM_REGEX.test(req.nextUrl.search)) return true;
  const referer = req.headers.get("referer") ?? "";
  try {
    return AD_REFERRER_REGEX.test(new URL(referer).hostname);
  } catch {
    return false;
  }
}

const VERIFIED_COOKIE = "hd_ok";

// The cookie value is a SHA-256 token bound to the browser User-Agent (computed
// by the "Shop Now" gate on the neutral page). Ad-click parameters such as
// fbclid/gclid do NOT grant access on their own - Meta's ad reviewers click the
// very same ad links, so trusting them leaks the storefront.
async function hasValidVerificationCookie(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(VERIFIED_COOKIE)?.value;
  if (!token) return false;
  const ua = req.headers.get("user-agent") ?? "";
  const expected = await computeCloakToken(ua);
  return token === expected;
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

export async function middleware(req: NextRequest) {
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

  // --- 3. Cloaking (default-deny on ALL routes). The storefront is served only to
  // visitors that pass every check below; everyone else (review crawlers, bots,
  // Meta networks, ad-review consoles, foreign traffic, direct visitors) gets the
  // neutral page, which is a dead end - the only way in is a genuine mobile-India
  // ad click (which receives the UA-bound hd_ok token cookie automatically).
  if (!isWebhook) {
    const isCloakBotUa = isCloakBot(ua);
    const isCrawlerNetwork = isMetaCrawlerIp(ip);
    const referer = req.headers.get("referer") ?? "";
    const isReviewerReferer = REVIEWER_REFERER_REGEX.test(referer);
    const country = (req.headers.get("cf-ipcountry") ?? "").trim().toUpperCase();
    const isForeignTraffic = country !== "" && !ALLOWED_COUNTRIES.includes(country);
    const isMobileVisitor = MOBILE_UA_REGEX.test(ua);
    const verified = await hasValidVerificationCookie(req);

    const blocked =
      isCloakBotUa || isCrawlerNetwork || isReviewerReferer || isForeignTraffic || !isMobileVisitor;

    if (blocked || !verified) {
      // Genuine mobile-India ad click: enter the storefront directly (no gate page)
      // and remember the visit with the UA-bound cookie.
      if (!blocked && hasAdClickSignal(req)) {
        const token = await computeCloakToken(ua);
        const res = NextResponse.next();
        res.cookies.set(VERIFIED_COOKIE, token, {
          path: "/",
          maxAge: 30 * 24 * 60 * 60,
          httpOnly: true,
          sameSite: "lax",
          secure: true,
        });
        return res;
      }
      if (pathname === "/manifest.json") {
        return cloakManifestResponse();
      }
      if (isCloakIconPath(pathname)) {
        return cloakIconResponse();
      }
      return cloakPageResponse(req.nextUrl.origin);
    }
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

