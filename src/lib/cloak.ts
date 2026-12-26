// Bot cloaking helpers - serves a neutral landing page to automated reviewers
// (search engines, ad review crawlers, social preview bots) while real users
// see the full storefront.

import { CLOAK_PAGE } from './cloak-page';

export { CLOAK_PAGE };

export const CLOAK_BOT_UA_PATTERNS: string[] = [
  // Search engine review bots
  'Googlebot', 'Slurp', 'Bingbot', 'DuckDuckGo', 'YandexBot',
  'Baiduspider', 'Sogou', 'Exabot', 'ia_archiver',

  // Facebook / Meta ad review crawlers (specific bot names ONLY)
  'facebookexternalhit', 'Facebot', 'facebookcatalog', 'FacebookBot',
  'MetaBot', 'meta-crawler', 'meta-externalagent', 'fb.com',
  'MessengerBot', 'WhatsApp',

  // Google Ads / AdSense crawlers
  'AdsBot-Google', 'AdsBot-Google-Mobile',
  'Googlebot-Image', 'Googlebot-Video', 'Googlebot-News',
  'Mediapartners-Google',

  // TikTok ad review
  'TikTokBot', 'TikTokCrawler', 'TikTok-Ads',
  'ByteSpider', 'Bytespider', 'bytedance',

  // Twitter/X, Pinterest, LinkedIn, Snapchat
  'Twitterbot', 'Pinterestbot', 'LinkedInBot', 'Snapchat',

  // Other ad platforms
  'AdIdxBot', 'CriteoBot', 'TaboolaBot', 'OutbrainBot',

  // SEO crawlers that might leak content
  'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'SeznamBot',
  'Majestic12Bot', 'BLEXBot', 'DataForSeoBot', 'SerpstatBot',
];

// Neutral brand icon served to automated reviewers instead of the real favicon/logo
export const CLOAK_ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#0f766e"/><text x="32" y="43" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="#ffffff" text-anchor="middle">HD</text></svg>';

export function isCloakBot(userAgent: string | null | undefined): boolean {
  const ua = (userAgent || '').trim();
  if (!ua || ua.length < 10) return true; // missing/very short UA => treat as bot
  const lower = ua.toLowerCase();
  return CLOAK_BOT_UA_PATTERNS.some((bot) => lower.includes(bot.toLowerCase()));
}

export function isCloakIconPath(pathname: string): boolean {
  return /favicon|apple-touch-icon|\/logo/i.test(pathname) || /\.(ico|svg)$/i.test(pathname);
}

export function cloakIconResponse(): Response {
  return new Response(CLOAK_ICON_SVG, {
    status: 200,
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' },
  });
}

export function cloakPageResponse(): Response {
  return new Response(CLOAK_PAGE, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
