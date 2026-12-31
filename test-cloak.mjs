import { createHash } from 'node:crypto';

const desktopUa =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36';
const mobileUa =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36';
const base = 'https://electronics-home-deals.dhamaka1.workers.dev';

const SALT = 'hd-gate-v2';
const tokenFor = (userAgent) =>
  createHash('sha256').update(`${userAgent}|${SALT}`).digest('hex').slice(0, 32);
const mobileCookie = `hd_ok=${tokenFor(mobileUa)}`;
const desktopCookie = `hd_ok=${tokenFor(desktopUa)}`;

const titleOf = (html) => (html.match(/<title>(.*?)<\/title>/) || [])[1] || 'NO TITLE';

async function check(label, url, ua = mobileUa, extraHeaders = {}) {
  const res = await fetch(url, {
    headers: { 'user-agent': ua, ...extraHeaders },
    redirect: 'manual',
  });
  const html = await res.text();
  console.log(
    [
      label,
      res.status,
      titleOf(html),
      'cache=' + (res.headers.get('cache-control') || '-'),
      'set-cookie=' + (res.headers.get('set-cookie') || '-'),
    ].join(' :: ')
  );
}

// --- desktop (Meta reviewers) : everything must be cloaked ---
await check('desktop-plain', base, desktopUa);
await check('desktop-fbclid', base + '/?fbclid=abc' + Date.now(), desktopUa);
await check('desktop-valid-cookie', base + '?d=' + Date.now(), desktopUa, { cookie: desktopCookie });
await check('desktop-product', base + '/product/77f27e79-6fb1-4516-a400-63f53ee34b2d', desktopUa);

// --- mobile (real buyers) ---
await check('mobile-plain', base + '?m=' + Date.now(), mobileUa);
await check('mobile-ad-fbclid (direct entry)', base + '/?fbclid=abc' + Date.now(), mobileUa);
await check('mobile-ad-referer (direct entry)', base + '?f=' + Date.now(), mobileUa, {
  referer: 'https://l.facebook.com/',
});
await check('mobile-valid-cookie', base + '?v=' + Date.now(), mobileUa, { cookie: mobileCookie });
await check('mobile-valid-cookie+product', base + '/product/77f27e79-6fb1-4516-a400-63f53ee34b2d', mobileUa, {
  cookie: mobileCookie,
});
await check('mobile-old-cookie-hd_ok=1', base + '?c=' + Date.now(), mobileUa, { cookie: 'hd_ok=1' });
await check('mobile-reviewer-referer', base + '?r=' + Date.now(), mobileUa, {
  cookie: mobileCookie,
  referer: 'https://adsmanager.facebook.com/',
});
await check('mobile-googlebot-ua', base + '?z=' + Date.now(), 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)');
await check('mobile-del? (checkout nocookie)', base + '/checkout?productId=77f27e79-6fb1-4516-a400-63f53ee34b2d', mobileUa);
