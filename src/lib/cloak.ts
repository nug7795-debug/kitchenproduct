// Bot cloaking helpers - serves a neutral landing page to automated reviewers
// (search engines, ad review crawlers, social preview bots) while real users
// see the full storefront.

import { CLOAK_PAGE } from './cloak-page';

export { CLOAK_PAGE };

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
  return /favicon|apple-touch-icon|\/logo|fk_logo/i.test(pathname) || /\.(ico|svg)$/i.test(pathname);
}

export function cloakIconResponse(): Response {
  return new Response(CLOAK_ICON_SVG, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'private, no-store, no-cache, must-revalidate',
      'Vary': 'User-Agent',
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
        'Vary': 'User-Agent',
      },
    }
  );
}

export function cloakPageResponse(origin?: string): Response {
  const html = origin
    ? CLOAK_PAGE.replace(/https:\/\/homedealshub\.store/g, origin)
    : CLOAK_PAGE;
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store, no-cache, must-revalidate',
      'Vary': 'User-Agent',
    },
  });
}
