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
  // desktop browsers / non-India traffic → neutral dead-end page.
  const shouldCloak =
    metaReviewBotUa ||
    botUa ||
    metaCrawlerIp ||
    isReviewerReferer ||
    !allowedCountry ||
    !mobileUa;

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
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api|_vercel).*)"],
};
