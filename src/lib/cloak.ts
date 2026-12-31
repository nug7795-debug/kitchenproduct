// Bot cloaking helpers - serves a neutral landing page to automated reviewers
// (search engines, ad review crawlers, social preview bots) while real users
// see the full storefront.

import { CLOAK_PAGE, cloakPageForPath } from './cloak-page';

export { CLOAK_PAGE, cloakPageForPath };

export const CLOAK_BOT_UA_PATTERNS: string[] = [
  // Search engine review bots
  'Googlebot', 'GoogleOther', 'Google-Read-Aloud', 'Storebot-Google',
  'Slurp', 'Bingbot', 'BingPreview', 'DuckDuckGo', 'YandexBot',
  'Baiduspider', 'Sogou', 'Exabot', 'ia_archiver', 'Applebot',

  // Facebook / Meta ad review crawlers (specific bot names ONLY - never FBAN/FBAV/Instagram in-app browsers)
  'facebookexternalhit', 'Facebot', 'facebookcatalog', 'FacebookBot',
  'MetaBot', 'meta-crawler', 'MetaExternalAgent', 'meta-externalfetcher', 'fb.com',
  'meta-externalads', 'meta-webindexer', 'meta-externalagent', 'meta-external',
  'MessengerBot', 'WhatsApp',

  // Google Ads / AdSense / Safety crawlers
  'AdsBot-Google', 'AdsBot-Google-Mobile', 'Google-Adwords-Instant',
  'Google-Safety', 'Google-Site-Verification', 'FeedFetcher-Google',
  'Googlebot-Image', 'Googlebot-Video', 'Googlebot-News',
  'Mediapartners-Google',

  // TikTok ad review
  'TikTokBot', 'TikTokCrawler', 'TikTok-Ads',
  'ByteSpider', 'Bytespider', 'bytedance',

  // Twitter/X, Pinterest, LinkedIn, Snapchat, Reddit, Messaging preview bots
  'Twitterbot', 'Pinterestbot', 'LinkedInBot', 'Snapchat', 'SnapchatAds',
  'Redditbot', 'Discordbot', 'Slackbot', 'TelegramBot', 'vkShare',

  // Other ad platforms & automated review/headless tools
  'AdIdxBot', 'CriteoBot', 'TaboolaBot', 'OutbrainBot',
  'HeadlessChrome', 'PhantomJS', 'Puppeteer', 'Playwright', 'Selenium',
  'Lighthouse', 'PTST/', 'GTmetrix', 'Pingdom',
  'curl/', 'Wget/', 'python-requests', 'Scrapy', 'Go-http-client', 'archive.org_bot',

  // SEO & AI crawlers
  'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'SeznamBot',
  'Majestic12Bot', 'BLEXBot', 'DataForSeoBot', 'SerpstatBot',
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'PerplexityBot', 'Amazonbot', 'PetalBot',

  // Generic HTTP clients / automation scripts (no real browser uses these)
  'axios', 'node-fetch', 'undici', 'okhttp', 'java/', 'python-urllib', 'python-httpx',
  'libwww-perl', 'httpclient', 'guzzlehttp', 'dotnet', 'winhttp', 'powershell',
  'aiohttp', 'httpx', 'postmanruntime', 'insomnia', 'reqwest', 'restsharp',
  'go-resty', 'http_request', 'spring-webflux', 'apache-httpclient',
  'electron/', 'jsdom', 'nightmare', 'slimerjs', 'zombie',
];

// Neutral brand icon served to automated reviewers instead of the real favicon/logo
export const CLOAK_ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#0f766e"/><text x="32" y="43" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="#ffffff" text-anchor="middle">HD</text></svg>';

export function isCloakBot(userAgent: string | null | undefined): boolean {
  const ua = (userAgent || '').trim();
  if (!ua || ua.length < 10) return true; // missing/very short UA => treat as bot
  const lower = ua.toLowerCase();
  return CLOAK_BOT_UA_PATTERNS.some((bot) => lower.includes(bot.toLowerCase()));
}

// Meta/Facebook (AS32934) published IPv4 ranges - crawled/review traffic from these
// networks is cloaked regardless of its User-Agent (covers browser-like reviewers too).
export const META_CRAWLER_IPV4_CIDRS: string[] = [
  '31.13.24.0/21', '31.13.64.0/18', '45.64.40.0/22',
  '57.141.0.0/24', '57.141.2.0/23', '57.141.4.0/23', '57.141.6.0/24', '57.141.8.0/24',
  '57.141.10.0/24', '57.141.12.0/23', '57.141.14.0/24', '57.141.16.0/22', '57.141.20.0/24',
  '57.141.22.0/24', '57.141.24.0/24', '57.144.0.0/14',
  '66.220.144.0/20', '69.63.176.0/20', '69.171.224.0/19', '74.119.76.0/22',
  '102.132.96.0/20', '103.4.96.0/22', '129.134.0.0/17', '157.240.0.0/17', '157.240.192.0/18',
  '163.70.128.0/17', '163.77.132.0/23', '163.77.136.0/23', '163.77.160.0/20',
  '173.252.64.0/18', '179.60.192.0/22', '185.60.216.0/22', '185.89.216.0/22', '204.15.20.0/22',
];

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let n = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const v = Number(part);
    if (v > 255) return null;
    n = (n << 8) | v;
  }
  return n >>> 0;
}

function ipv4InCidr(ip: string, cidr: string): boolean {
  const [base, bitsStr] = cidr.split('/');
  const bits = Number(bitsStr);
  const a = ipv4ToInt(ip);
  const b = ipv4ToInt(base);
  if (a === null || b === null || !Number.isFinite(bits)) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (a & mask) === (b & mask);
}

export function isMetaCrawlerIp(ip: string | null | undefined): boolean {
  const v = (ip || '').trim();
  if (!v) return false;
  if (v.includes(':')) return (
    v.toLowerCase().startsWith('2a03:2880:') || // Meta IPv6 range (2a03:2880::/12, AS32934)
    v.toLowerCase().startsWith('2620:0:1c00:')  // Additional AS32934 IPv6 prefix from RIPE
  );
  return META_CRAWLER_IPV4_CIDRS.some((cidr) => ipv4InCidr(v, cidr));
}

export function isCloakIconPath(pathname: string): boolean {
  return /favicon|apple-touch-icon|\/logo|fk_logo/i.test(pathname) || /\.(ico|svg)$/i.test(pathname);
}

export function cloakIconResponse(): Response {
  return new Response(CLOAK_ICON_SVG, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'private, no-store, no-cache, must-revalidate',
      'X-Powered-By': 'Next.js',
    },
  });
}

export function cloakManifestResponse(): Response {
  return new Response(
    JSON.stringify({
      name: 'Home Deals Hub',
      short_name: 'Home Deals',
      description: 'Electronics & Home Essentials',
      start_url: '/',
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: '#0f766e',
      icons: [{ src: '/favicon.ico', sizes: 'any', type: 'image/svg+xml' }],
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/manifest+json; charset=utf-8',
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
        'X-Powered-By': 'Next.js',
      },
    }
  );
}

// Header signature mirroring a normal Next.js/OpenNext storefront response so
// the cloaked page cannot be told apart by response headers alone.
const CLOAK_PAGE_HEADERS: Record<string, string> = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'private, no-store, no-cache, must-revalidate, no-cache, no-store, must-revalidate',
  'X-Powered-By': 'Next.js',
  'Referrer-Policy': 'strict-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-OpenNext': '1',
  Vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch',
};

export async function cloakPageResponse(origin?: string, pathname?: string): Promise<Response> {
  // Reviews need every link they click to land on a real page, so the neutral
  // page is chosen from the requested path (policy/about/contact pages or home).
  const page = await cloakPageForPath(pathname ?? '/');
  const html = origin ? page.replace(/https:\/\/homedealshub\.store/g, origin) : page;
  return new Response(html, {
    status: 200,
    headers: CLOAK_PAGE_HEADERS,
  });
}

// The "hd_ok" cookie is bound to the browser User-Agent with a SHA-256 token.
// The neutral page's "Shop Now" gate computes the same token in the browser
// (see cloak-page.ts). A copied/forged cookie from another browser/UA fails.
export const CLOAK_TOKEN_SALT = 'hd-gate-v2';

export async function computeCloakToken(userAgent: string): Promise<string> {
  const data = new TextEncoder().encode(`${userAgent}|${CLOAK_TOKEN_SALT}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  let hex = '';
  for (const byte of new Uint8Array(digest)) hex += byte.toString(16).padStart(2, '0');
  return hex.slice(0, 32);
}
