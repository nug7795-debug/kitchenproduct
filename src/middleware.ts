import { NextResponse, type NextRequest } from "next/server";
import { isMetaCrawlerIp, cloakPageResponse } from "./lib/cloak";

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

export async function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  const ip =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";

  const referer = req.headers.get("referer") ?? "";
  const isReviewerReferer = REVIEWER_REFERER_REGEX.test(referer);
  const metaCrawlerIp = isMetaCrawlerIp(ip);
  const metaReviewBotUa = isMetaReviewBotUa(ua);

  // Review bots / Meta review network / reviewer referer → neutral dead-end page
  if (metaReviewBotUa || metaCrawlerIp || isReviewerReferer) {
    return cloakPageResponse(req.nextUrl.origin);
  }

  // Everyone else (real users) sees the real storefront
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api|_vercel).*)"],
};
