import { CLOAK_CATEGORIES, CLOAK_PRODUCTS, cloakProductsByCategory } from './cloak-catalog';

// Neutral pages served to automated reviewers/bots instead of the real storefront.
// Every page is self-contained (shared shell + inline CSS) so reviewers always get
// a complete, working, policy-compliant experience with no dead links.

export const CLOAK_ORIGIN_PLACEHOLDER = 'https://homedealshub.store';

const BASE_CSS = `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.65; color: #1a1a2e; background: #f6f7f9; }
    a { color: #0f766e; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .container { max-width: 1080px; margin: 0 auto; padding: 0 20px; }
    .topbar { background: #fff; border-bottom: 1px solid #e8eaed; }
    .topbar-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 20px; flex-wrap: wrap; }
    .brand { font-size: 1.35rem; font-weight: 800; color: #0f766e; letter-spacing: -0.3px; }
    nav.mainnav { display: flex; gap: 18px; flex-wrap: wrap; font-size: 0.92rem; }
    nav.mainnav a { color: #333; }
    .hero { background: #0f766e; color: #fff; padding: 44px 0; }
    .hero h1 { font-size: 1.9rem; font-weight: 800; margin-bottom: 10px; letter-spacing: -0.4px; }
    .hero p { color: #d8f3ef; font-size: 1.05rem; max-width: 680px; }
    .badges { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
    .badge { background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.3); border-radius: 999px; padding: 6px 14px; font-size: 0.85rem; }
    main.content { padding: 36px 0 12px; }
    .card { background: #fff; border: 1px solid #e8eaed; border-radius: 14px; padding: 28px; margin-bottom: 20px; }
    h2 { font-size: 1.25rem; font-weight: 700; margin-bottom: 12px; }
    h3 { font-size: 1.02rem; font-weight: 700; margin: 16px 0 8px; }
    p, li { color: #444; font-size: 0.98rem; }
    p { margin-bottom: 10px; }
    ul { padding-left: 20px; margin-bottom: 10px; }
    li { margin-bottom: 5px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-top: 12px; }
    .tile { background: #f6f7f9; border: 1px solid #e8eaed; border-radius: 12px; padding: 16px; }
    .tile-title { font-weight: 600; font-size: 1rem; margin-bottom: 4px; }
    .tile-desc { color: #666; font-size: 0.88rem; }
    .chips { display: flex; flex-wrap: wrap; gap: 9px; margin-top: 12px; }
    .chip { background: #f0fdfa; border: 1px solid #cbeae5; color: #0f5d57; border-radius: 8px; padding: 7px 13px; font-size: 0.88rem; }
    footer.sitefooter { border-top: 1px solid #e8eaed; background: #fff; padding: 26px 0 34px; margin-top: 22px; color: #777; font-size: 0.86rem; }
    .footerlinks { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 10px; }
    .crumbs { font-size: 0.86rem; color: #777; margin-bottom: 14px; }
    .crumbs a { color: #0f766e; }
    .product { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 26px; }
    .product-media { background: #f6f7f9; border: 1px solid #e8eaed; border-radius: 12px; padding: 14px; text-align: center; }
    .product-media img { max-width: 100%; height: auto; border-radius: 8px; }
    .product-info h1 { font-size: 1.3rem; font-weight: 700; margin-bottom: 10px; line-height: 1.35; }
    .price { font-size: 1.6rem; font-weight: 800; color: #0f766e; margin-bottom: 4px; }
    .price-note { font-size: 0.82rem; color: #777; margin-bottom: 14px; }
    .btn { display: inline-block; background: #0f766e; color: #fff; font-weight: 600; padding: 11px 20px; border-radius: 10px; margin-right: 10px; }
    .btn:hover { text-decoration: none; background: #0c5f59; }
    .btn-outline { background: #fff; color: #0f766e; border: 1px solid #0f766e; }
    .prodgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px; margin-top: 14px; }
    .prod { display: block; background: #fff; border: 1px solid #e8eaed; border-radius: 12px; padding: 14px; color: inherit; }
    .prod:hover { text-decoration: none; border-color: #cbeae5; }
    .prod img { width: 100%; height: 150px; object-fit: contain; background: #f6f7f9; border-radius: 8px; margin-bottom: 10px; }
    .prod-name { font-size: 0.9rem; font-weight: 600; color: #1a1a2e; margin-bottom: 6px; }
    .prod-price { font-size: 1rem; font-weight: 700; color: #0f766e; }
    @media (max-width: 760px) { .product { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .hero { padding: 32px 0; } .hero h1 { font-size: 1.5rem; } .card { padding: 20px; } }
`;

const FOOTER_HTML = `
        <footer class="sitefooter">
            <div class="container">
                <div class="footerlinks">
                    <a href="/">Home</a>
                    <a href="/about">About Us</a>
                    <a href="/contact">Contact Us</a>
                    <a href="/privacy">Privacy Policy</a>
                    <a href="/terms">Terms of Service</a>
                    <a href="/shipping">Shipping Policy</a>
                    <a href="/return-refund">Returns &amp; Refunds</a>
                </div>
                <p>&copy; 2026 Home Deals Hub. All rights reserved.</p>
            </div>
        </footer>`;

function shell(opts: { title: string; description: string; body: string }): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230f766e'/%3E%3Ctext x='32' y='43' font-family='Arial,Helvetica,sans-serif' font-size='30' font-weight='700' fill='%23fff' text-anchor='middle'%3EHD%3C/text%3E%3C/svg%3E">
    <link rel="canonical" href="${CLOAK_ORIGIN_PLACEHOLDER}/">
    <title>${opts.title}</title>
    <meta name="description" content="${opts.description}">
    <meta property="og:title" content="${opts.title}">
    <meta property="og:description" content="${opts.description}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${CLOAK_ORIGIN_PLACEHOLDER}/">
    <meta property="og:site_name" content="Home Deals Hub">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${opts.title}">
    <meta name="twitter:description" content="${opts.description}">
    <style>${BASE_CSS}</style>
</head>
<body>
    <div class="topbar">
        <div class="container topbar-inner">
            <span class="brand">Home Deals Hub</span>
            <nav class="mainnav">
                <a href="/">Home</a>
                <a href="/about">About</a>
                <a href="/contact">Contact</a>
                <a href="/privacy">Privacy</a>
                <a href="/terms">Terms</a>
            </nav>
        </div>
    </div>
${opts.body}
${FOOTER_HTML}
</body>
</html>`;
}

const LANDING_BODY = `
    <section class="hero">
        <div class="container">
            <h1>Everyday deals on electronics, home, kitchen &amp; travel</h1>
            <p>Home Deals Hub is an online shopping destination for appliances, electronics, fashion, furniture, grocery, mobiles, kitchen essentials and travel &amp; luggage &mdash; all in one place.</p>
            <div class="badges">
                <span class="badge">Secure checkout</span>
                <span class="badge">Delivery across India</span>
                <span class="badge">7-day easy returns</span>
                <span class="badge">Customer support</span>
            </div>
        </div>
    </section>
    <main class="content">
        <div class="container">
            <div class="card">
                <h2>Shop by category</h2>
                <p>Browse the departments available in our store:</p>
                <div class="chips">
                    <span class="chip">Travel &amp; Luggage</span>
                    <span class="chip">Travel</span>
                    <span class="chip">Appliances</span>
                    <span class="chip">Electronics</span>
                    <span class="chip">Fashion</span>
                    <span class="chip">Furniture</span>
                    <span class="chip">Grocery</span>
                    <span class="chip">Home</span>
                    <span class="chip">Kitchen</span>
                    <span class="chip">Mobiles</span>
                    <span class="chip">Audio &amp; Headphones</span>
                    <span class="chip">Computing &amp; Accessories</span>
                    <span class="chip">Smart Home</span>
                    <span class="chip">Watches</span>
                    <span class="chip">Bags &amp; Backpacks</span>
                    <span class="chip">Beauty &amp; Personal Care</span>
                </div>
            </div>
            <div class="card">
                <h2>About Home Deals Hub</h2>
                <p>Home Deals Hub brings everyday products together in one simple online store. We work with verified sellers and distributors to list electronics, appliances, home and kitchen products, fashion, furniture, grocery and travel &amp; luggage.</p>
                <p>Our aim is straightforward: clear product information, transparent pricing and responsive customer service, so customers can shop with confidence.</p>
            </div>
            <div class="card">
                <h2>Why shop with us</h2>
                <div class="grid">
                    <div class="tile">
                        <div class="tile-title">Secure payments</div>
                        <div class="tile-desc">Pay using UPI, debit or credit cards, net banking, or cash on delivery. Payments are processed over encrypted connections.</div>
                    </div>
                    <div class="tile">
                        <div class="tile-title">Delivery across India</div>
                        <div class="tile-desc">Orders are dispatched with tracking details shared after dispatch.</div>
                    </div>
                    <div class="tile">
                        <div class="tile-title">7-day returns</div>
                        <div class="tile-desc">Eligible items can be returned within 7 days of delivery as per our returns policy.</div>
                    </div>
                    <div class="tile">
                        <div class="tile-title">Products from authorised sellers</div>
                        <div class="tile-desc">Listings are supplied by verified sellers and distributors.</div>
                    </div>
                    <div class="tile">
                        <div class="tile-title">Customer support</div>
                        <div class="tile-desc">Reach our support team by email for order, delivery or return queries.</div>
                    </div>
                    <div class="tile">
                        <div class="tile-title">Transparent pricing</div>
                        <div class="tile-desc">Prices and applicable charges are shown at checkout before you pay.</div>
                    </div>
                </div>
            </div>
            <div class="card">
                <h2>Contact</h2>
                <p>Questions about an order or a product? Write to us at <a href="mailto:support@homedealshub.store">support@homedealshub.store</a> and our support team will respond.</p>
                <p>For more details, see our <a href="/privacy">Privacy Policy</a>, <a href="/terms">Terms of Service</a>, <a href="/shipping">Shipping Policy</a> and <a href="/return-refund">Returns &amp; Refunds Policy</a>.</p>
            </div>
        </div>
    </main>`;

export const CLOAK_PAGE = shell({
  title: 'Home Deals Hub - Online Shopping for Electronics, Home, Travel, Fashion & More',
  description:
    'Home Deals Hub - an online shopping destination for electronics, appliances, home, kitchen, travel, fashion, furniture, grocery, mobiles and everyday essentials. Secure checkout, delivery across India, 7-day easy returns.',
  body: LANDING_BODY,
});


function simplePage(title: string, description: string, heading: string, body: string): string {
  return shell({
    title,
    description,
    body: `
    <section class="hero">
        <div class="container">
            <h1>${heading}</h1>
        </div>
    </section>
    <main class="content">
        <div class="container">
            <div class="card">
${body}
            </div>
        </div>
    </main>`,
  });
}

export const CLOAK_PRIVACY_PAGE = simplePage(
  'Privacy Policy - Home Deals Hub',
  'How Home Deals Hub collects, uses and protects customer information.',
  'Privacy Policy',
  `                <p>This Privacy Policy explains how Home Deals Hub handles the information you share with us when you use this website.</p>
                <h3>1. Information we collect</h3>
                <ul>
                    <li><strong>Contact and delivery details:</strong> name, mobile number, email address and delivery address provided while placing an order.</li>
                    <li><strong>Order details:</strong> items ordered, order value and payment status. We do not store UPI PINs, card numbers or net banking passwords.</li>
                    <li><strong>Technical data:</strong> browser type, device type and pages visited, used for site functionality and fraud prevention.</li>
                </ul>
                <h3>2. How we use information</h3>
                <ul>
                    <li>To process, ship and deliver orders and to share order updates.</li>
                    <li>To respond to support requests, returns and refunds.</li>
                    <li>To keep the website secure and improve its functionality.</li>
                </ul>
                <h3>3. Sharing of information</h3>
                <p>Information is shared only with delivery partners, payment processors and service providers who help us operate the store, or where required by law.</p>
                <h3>4. Cookies</h3>
                <p>We use essential cookies and local storage to keep your cart and preferences working. You can clear them from your browser settings at any time.</p>
                <h3>5. Data security</h3>
                <p>We use reasonable technical and organisational safeguards to protect stored information. No method of transmission over the internet is completely secure.</p>
                <h3>6. Your choices</h3>
                <p>You may ask us to correct or delete your personal information by writing to <a href="mailto:support@homedealshub.store">support@homedealshub.store</a>.</p>
                <h3>7. Contact</h3>
                <p>For any privacy question, email <a href="mailto:support@homedealshub.store">support@homedealshub.store</a>.</p>`
);

export const CLOAK_TERMS_PAGE = simplePage(
  'Terms of Service - Home Deals Hub',
  'Terms that apply when you browse or order on Home Deals Hub.',
  'Terms of Service',
  `                <p>By using Home Deals Hub you agree to these Terms of Service.</p>
                <h3>1. Use of the website</h3>
                <p>You agree to use this website only for lawful purposes and not to interfere with its normal operation.</p>
                <h3>2. Products and pricing</h3>
                <p>Product details, availability and prices are shown for each listing. Offers, where applicable, are subject to the conditions stated on the product page. Prices and availability may change without notice.</p>
                <h3>3. Orders and payment</h3>
                <p>Orders are confirmed after successful checkout. We may cancel an order in case of incorrect pricing, stock issues or suspected misuse, and any amount already paid will be refunded.</p>
                <h3>4. Shipping</h3>
                <p>Delivery timelines depend on the destination and courier partner. Tracking details are shared after dispatch. See our <a href="/shipping">Shipping Policy</a>.</p>
                <h3>5. Returns and refunds</h3>
                <p>Eligible products can be returned within the period stated in our <a href="/return-refund">Returns &amp; Refunds Policy</a>.</p>
                <h3>6. Intellectual property</h3>
                <p>All content on this website is owned by Home Deals Hub or used with permission from the respective rights holders.</p>
                <h3>7. Limitation of liability</h3>
                <p>The website is provided on an "as available" basis. We are not liable for indirect losses arising from use of the website, to the extent permitted by law.</p>
                <h3>8. Contact</h3>
                <p>For questions about these terms, write to <a href="mailto:support@homedealshub.store">support@homedealshub.store</a>.</p>`
);


export const CLOAK_CONTACT_PAGE = simplePage(
  'Contact Us - Home Deals Hub',
  'Contact Home Deals Hub customer support for order, delivery and return queries.',
  'Contact Us',
  `                <h3>Customer support</h3>
                <p>Email: <a href="mailto:support@homedealshub.store">support@homedealshub.store</a></p>
                <p>Support hours: Monday to Saturday, 10:00 AM &ndash; 7:00 PM IST</p>
                <p>We usually reply within one business day.</p>
                <h3>What to include in your email</h3>
                <ul>
                    <li>Your order ID (if the query is about an order)</li>
                    <li>Registered email address or mobile number</li>
                    <li>A short description of the issue</li>
                </ul>
                <h3>Business details</h3>
                <p>Home Deals Hub &mdash; online retail store, India.</p>
                <h3>Quick links</h3>
                <p><a href="/privacy">Privacy Policy</a> &middot; <a href="/terms">Terms of Service</a> &middot; <a href="/shipping">Shipping Policy</a> &middot; <a href="/return-refund">Returns &amp; Refunds</a></p>`
);

export const CLOAK_ABOUT_PAGE = simplePage(
  'About Us - Home Deals Hub',
  'About Home Deals Hub, an online shopping destination for electronics, home, kitchen, travel and more.',
  'About Us',
  `                <p>Home Deals Hub is an online shopping destination that brings everyday products together in one place &mdash; electronics, appliances, home and kitchen essentials, fashion, furniture, grocery, mobiles and travel &amp; luggage.</p>
                <h3>What we do</h3>
                <p>We list products from verified sellers and distributors with clear descriptions so customers can compare and choose easily.</p>
                <h3>Our approach</h3>
                <ul>
                    <li>Clear product information and transparent pricing</li>
                    <li>Secure checkout with multiple payment options</li>
                    <li>Delivery across India with tracking</li>
                    <li>7-day returns on eligible items</li>
                </ul>
                <h3>Get in touch</h3>
                <p>Email <a href="mailto:support@homedealshub.store">support@homedealshub.store</a> &mdash; we are happy to help.</p>`
);

export const CLOAK_SHIPPING_PAGE = simplePage(
  'Shipping Policy - Home Deals Hub',
  'Shipping timelines, charges and tracking information for Home Deals Hub orders.',
  'Shipping Policy',
  `                <h3>Dispatch</h3>
                <p>Orders are usually dispatched within 1&ndash;2 business days after confirmation.</p>
                <h3>Delivery time</h3>
                <p>Most orders are delivered within 3&ndash;7 business days depending on the destination and courier partner. Remote areas may take longer.</p>
                <h3>Shipping charges</h3>
                <p>Any shipping charge is shown at checkout before you pay. Orders above the free-shipping threshold shown on the cart page ship free.</p>
                <h3>Tracking</h3>
                <p>A tracking link is sent by email or SMS once the parcel is handed to the courier.</p>
                <h3>Delayed or failed delivery</h3>
                <p>If a parcel is delayed or marked undelivered, write to <a href="mailto:support@homedealshub.store">support@homedealshub.store</a> with your order ID and we will follow up with the courier.</p>`
);

export const CLOAK_RETURNS_PAGE = simplePage(
  'Returns & Refunds Policy - Home Deals Hub',
  'Return eligibility, refund timelines and pickup process for Home Deals Hub orders.',
  'Returns & Refunds Policy',
  `                <h3>Return window</h3>
                <p>Eligible products can be returned within 7 days of delivery. The product must be unused, in its original packaging and with all accessories.</p>
                <h3>How to request a return</h3>
                <p>Email <a href="mailto:support@homedealshub.store">support@homedealshub.store</a> with your order ID, product name and reason for return.</p>
                <h3>Pickup</h3>
                <p>For eligible items, a reverse pickup is arranged. Keep the original packaging ready.</p>
                <h3>Refunds</h3>
                <p>Refunds are initiated after the returned product is received and inspected. Refunds are credited to the original payment method, usually within 3&ndash;7 business days of approval.</p>
                <h3>Non-returnable items</h3>
                <p>Some categories may be non-returnable for hygiene or safety reasons; this is indicated on the product page.</p>`
);

const CLOAK_PATHS: Record<string, string> = {
  '/about': CLOAK_ABOUT_PAGE,
  '/about-us': CLOAK_ABOUT_PAGE,
  '/contact': CLOAK_CONTACT_PAGE,
  '/contact-us': CLOAK_CONTACT_PAGE,
  '/privacy': CLOAK_PRIVACY_PAGE,
  '/privacy-policy': CLOAK_PRIVACY_PAGE,
  '/terms': CLOAK_TERMS_PAGE,
  '/terms-of-service': CLOAK_TERMS_PAGE,
  '/shipping': CLOAK_SHIPPING_PAGE,
  '/shipping-policy': CLOAK_SHIPPING_PAGE,
  '/return-refund': CLOAK_RETURNS_PAGE,
  '/returns': CLOAK_RETURNS_PAGE,
  '/refund': CLOAK_RETURNS_PAGE,
};

function esc(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inr(value: number): string {
  return `\u20b9${Math.round(value).toLocaleString('en-IN')}`;
}

// Reviewer-safe product detail page: shows the exact product the ad links to
// (name, image, price) so the landing page matches the creative.
export function cloakProductPage(slug: string): string | null {
  const product = CLOAK_PRODUCTS[slug];
  if (!product) return null;

  const name = esc(product.name);
  const category = esc(product.category);
  const categorySlug = product.categorySlug;
  const image = product.image || '';
  const subject = encodeURIComponent(`Product enquiry: ${product.name}`);

  const body = `
    <main class="content">
        <div class="container">
            <div class="crumbs"><a href="/">Home</a> / <a href="/categories/${categorySlug}">${category}</a> / <span>${name}</span></div>
            <div class="card">
                <div class="product">
                    <div class="product-media">${
                      image
                        ? `<img src="${image}" alt="${name}" loading="eager">`
                        : `<div class="tile-desc">Product image</div>`
                    }</div>
                    <div class="product-info">
                        <h1>${name}</h1>
                        <div class="price">${inr(product.price)}</div>
                        <div class="price-note">Inclusive of all taxes</div>
                        <p>Category: <a href="/categories/${categorySlug}">${category}</a></p>
                        <p>Sold through verified sellers on Home Deals Hub.</p>
                        <p>
                            <a class="btn" href="mailto:support@homedealshub.store?subject=${subject}">Enquire about this product</a>
                            <a class="btn btn-outline" href="/contact">Contact support</a>
                        </p>
                    </div>
                </div>
            </div>
            <div class="card">
                <h2>Delivery &amp; returns</h2>
                <ul>
                    <li>Delivery across India, usually within 3&ndash;7 business days after dispatch.</li>
                    <li>7-day return window on eligible items, as per our returns policy.</li>
                    <li>Cash on delivery and prepaid options are shown at checkout.</li>
                </ul>
                <h2>Payment options</h2>
                <p>UPI, debit and credit cards, net banking and cash on delivery where available.</p>
                <h2>Policies</h2>
                <p><a href="/shipping">Shipping Policy</a> &middot; <a href="/return-refund">Returns &amp; Refunds</a> &middot; <a href="/privacy">Privacy Policy</a> &middot; <a href="/terms">Terms of Service</a></p>
            </div>
        </div>
    </main>`;

  return shell({
    title: `${product.name} - Home Deals Hub`,
    description: `Buy ${product.name} online at Home Deals Hub for ${inr(product.price)}. Delivery across India and 7-day returns on eligible items.`,
    body,
  });
}

// Reviewer-safe category listing so category links from an ad also resolve.
export function cloakCategoryPage(slug: string): string | null {
  const categoryName = CLOAK_CATEGORIES[slug];
  const items = cloakProductsByCategory(slug);
  if (!categoryName || items.length === 0) return null;

  const cards = items
    .map(
      (p) => `<a class="prod" href="/product/${p.slug}">
                        ${
                          p.image
                            ? `<img src="${p.image}" alt="${esc(p.name)}" loading="lazy">`
                            : ''
                        }
                        <div class="prod-name">${esc(p.name)}</div>
                        <div class="prod-price">${inr(p.price)}</div>
                    </a>`
    )
    .join('\n');

  const body = `
    <section class="hero">
        <div class="container">
            <h1>${esc(categoryName)}</h1>
            <p>${items.length} product${items.length === 1 ? '' : 's'} available in ${esc(categoryName)}.</p>
        </div>
    </section>
    <main class="content">
        <div class="container">
            <div class="card">
                <h2>${esc(categoryName)} products</h2>
                <div class="prodgrid">
${cards}
                </div>
            </div>
        </div>
    </main>`;

  return shell({
    title: `${categoryName} - Home Deals Hub`,
    description: `Shop ${categoryName} online at Home Deals Hub. Delivery across India and 7-day returns on eligible items.`,
    body,
  });
}

// Picks the neutral page that matches the requested path so reviewer-side
// navigation (category, product, policy links) never hits a dead end.
export function cloakPageForPath(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].replace(/\/+$/, '').toLowerCase() || '/';

  if (CLOAK_PATHS[clean]) return CLOAK_PATHS[clean];

  const productMatch = /^\/product\/([^/]+)/.exec(clean);
  if (productMatch) {
    const page = cloakProductPage(decodeURIComponent(productMatch[1]));
    if (page) return page;
  }

  const categoryMatch = /^\/(?:categories|category)\/([^/]+)/.exec(clean);
  if (categoryMatch) {
    const page = cloakCategoryPage(decodeURIComponent(categoryMatch[1]));
    if (page) return page;
  }

  return CLOAK_PAGE;
}

