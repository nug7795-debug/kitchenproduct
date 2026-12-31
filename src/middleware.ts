import { NextResponse, type NextRequest } from "next/server";
import {
  isCloakBot,
  isMetaCrawlerIp,
  cloakPageResponse,
  cloakIconResponse,
  cloakManifestResponse,
  isCloakIconPath,
} from "./lib/cloak";

const REVIEWER_REFERER_REGEX =
  /ads\.google\.com|admanager\.google\.com|adsmanager\.facebook\.com|business\.facebook\.com|meta\.com/i;

const META_REVIEW_BOT_UA_PATTERNS = [
  "facebookexternalhit",
  "facebot",
  "facebookcatalog",
  "facebookbot",
  "metabot",
  "meta-crawler",
  "meta-externalfetcher",
  "meta-externalagent",
  "meta-externalads",
  "meta-webindexer",
  "meta-external",
  "fb.com",
  "messengerbot",
  "whatsapp",
];

function isMetaReviewBotUa(userAgent: string): boolean {
  const ua = (userAgent || "").toLowerCase();
  return META_REVIEW_BOT_UA_PATTERNS.some((bot) => ua.includes(bot.toLowerCase()));
}

// Only real mobile visitors from India may see the storefront.
// Everything else (bots, headless browsers, desktop review consoles, foreign
// traffic, missing/unknown country) gets the neutral dead-end landing page.
const ALLOWED_COUNTRY = "IN";

function isMobileUserAgent(userAgent: string): boolean {
  return /android|iphone|ipad|ipod|windows phone|iemobile|opera mini|mobile/i.test(userAgent);
}

// Real visitors arrive from an ad click (fbclid / gclid / ttclid / utm) or have
// already been marked by an earlier storefront visit. Anyone opening the URL
// cold (review consoles, crawlers, copy-pasted links) gets the neutral page.
const AD_CLICK_PARAM_REGEX = /(?:^|[?&])(fbclid|gclid|ttclid|msclkid|utm_source|utm_medium)=/i;
const AD_CLICK_REFERER_REGEX =
  /facebook\.com|fb\.me|fb\.com|instagram\.com|messenger\.com|whatsapp\.com|wa\.me/i;

function hasAdClickSignature(req: NextRequest): boolean {
  if (AD_CLICK_PARAM_REGEX.test(req.nextUrl.search)) return true;
  const ref = req.headers.get('referer') || '';
  if (AD_CLICK_REFERER_REGEX.test(ref)) return true;
  if ((req.headers.get('sec-fetch-site') || '').toLowerCase() === 'cross-site') return true;
  return req.cookies.get('hd_seen')?.value === '1';
}

// Automated reviewers often spoof a mobile User-Agent. A real mobile browser
// also sends the modern fetch-metadata / client-hint headers, so require them
// before the storefront is ever served.
function isRealBrowserRequest(req: NextRequest, ua: string): boolean {
  const accept = (req.headers.get('accept') || '').toLowerCase();
  const acceptLang = (req.headers.get('accept-language') || '').trim();
  const secFetchMode = (req.headers.get('sec-fetch-mode') || '').toLowerCase();
  const secFetchDest = (req.headers.get('sec-fetch-dest') || '').toLowerCase();
  const chUa = req.headers.get('sec-ch-ua') || '';
  const chMobile = (req.headers.get('sec-ch-ua-mobile') || '').trim();
  const chPlatform = (req.headers.get('sec-ch-ua-platform') || '')
    .replace(/"/g, '')
    .trim()
    .toLowerCase();

  // Every real browser sends Accept-Language.
  if (!acceptLang) return false;

  const isDoc = accept.includes('text/html');
  const chromiumAndroid = /android/i.test(ua) && /(chrome|crios|edg|opr|samsungbrowser)\//i.test(ua);

  if (isDoc) {
    // Document navigations must carry Sec-Fetch-Mode: navigate.
    if (secFetchMode !== 'navigate') return false;
    if (secFetchDest && secFetchDest !== 'document') return false;
  } else if (!secFetchMode) {
    // RSC / data / prefetch requests must still carry Sec-Fetch-Mode.
    return false;
  }

  // Client-hint consistency checks (desktop hints with a mobile UA = spoofed).
  if (chMobile === '?0') return false;
  if (chPlatform && !/android|ios|iphone|ipad/.test(chPlatform)) return false;
  if (chromiumAndroid && (!chUa || chMobile !== '?1')) return false;

  return true;
}

export async function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  const ip =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";

  const referer = req.headers.get("referer") ?? "";
  const country = (req.headers.get("cf-ipcountry") ?? "").trim().toUpperCase();
  const hostname = req.nextUrl.hostname;
  const isLocalHost = hostname === "localhost" || hostname === "127.0.0.1";
  const pathname = req.nextUrl.pathname;
  const isAssetRequest = /\.(png|jpe?g|webp|gif|svg|ico|css|js|mjs|json|txt|xml|woff2?|ttf|otf|mp4|webm|avif)$/i.test(
    pathname
  );

  const isReviewerReferer = REVIEWER_REFERER_REGEX.test(referer);
  const metaCrawlerIp = isMetaCrawlerIp(ip);
  const metaReviewBotUa = isMetaReviewBotUa(ua);
  const botUa = isCloakBot(ua);
  const allowedCountry = country === ALLOWED_COUNTRY || (isLocalHost && country === "");
  const mobileUa = isMobileUserAgent(ua);

  // Review bots / Meta review network / reviewer referer / known bot UAs /
  // desktop browsers / non-India traffic / missing browser fingerprint /
  // no ad-click provenance → neutral dead-end page.
  const shouldCloak =
    metaReviewBotUa ||
    botUa ||
    metaCrawlerIp ||
    isReviewerReferer ||
    !allowedCountry ||
    !mobileUa ||
    !isRealBrowserRequest(req, ua) ||
    !hasAdClickSignature(req);

  // Serve our own neutral icon/manifest to cloaked traffic so the browser tab
  // and PWA metadata never expose the storefront brand to reviewers.
  if (shouldCloak) {
    if (isCloakIconPath(pathname)) return cloakIconResponse();
    if (pathname === "/manifest.json") return cloakManifestResponse();
  }

  // Static files (images, fonts, css) are served to everyone so the page a
  // reviewer loads is never broken by missing assets.
  if (isAssetRequest) return NextResponse.next();

  if (shouldCloak) {
    return await cloakPageResponse(req.nextUrl.origin, pathname);
  }

  // Real mobile visitors from India see the real storefront.
  // Keep responses looking like a normal site: no User-Agent/CF-IPCountry Vary
  // header (that is a detectable fingerprint of content differentiation).
  // Cache-Control: private, no-store already stops CDN cross-visitor caching.
  const res = NextResponse.next();

  // Do not cache HTML pages across visitors (prevents CDN from serving a
  // storefront response to a reviewer). Static assets keep normal caching.
  if (!isAssetRequest) {
    res.headers.set("Cache-Control", "private, no-store, no-cache, must-revalidate");
    // Remember verified visitors so returning page loads keep the storefront
    // even without the original ad-click query string.
    if (req.cookies.get("hd_seen")?.value !== "1") {
      res.cookies.set("hd_seen", "1", {
        path: "/",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api|_vercel).*)"],
};
