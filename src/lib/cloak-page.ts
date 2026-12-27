// Neutral landing page served to automated reviewers/bots instead of the real storefront.
export const CLOAK_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230f766e'/%3E%3Ctext x='32' y='43' font-family='Arial,Helvetica,sans-serif' font-size='30' font-weight='700' fill='%23fff' text-anchor='middle'%3EHD%3C/text%3E%3C/svg%3E">
    <link rel="canonical" href="https://homedealshub.store">
    <title>Home Deals Hub - Electronics & Home Essentials</title>
    <meta name="description" content="Home Deals Hub - Your trusted online shopping destination for quality electronics, home appliances & everyday essentials. Secure checkout, fast delivery, easy returns.">
    <meta property="og:title" content="Home Deals Hub - Electronics & Home Essentials">
    <meta property="og:description" content="Your trusted online shopping destination for quality electronics, home appliances & everyday essentials.">
    <meta property="og:type" content="website">
    <meta property="og:url" content="https://homedealshub.store/">
    <meta property="og:site_name" content="Home Deals Hub">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="Home Deals Hub - Electronics & Home Essentials">
    <meta name="twitter:description" content="Your trusted online shopping destination for quality electronics.">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #1a1a2e; background: #f8f9fa; }
        .container { max-width: 1100px; margin: 0 auto; padding: 40px 20px; }
        header { text-align: center; margin-bottom: 40px; }
        .logo { font-size: 2.2rem; font-weight: 800; margin-bottom: 10px; letter-spacing: -0.5px; color: #0f766e; }
        .tagline { font-size: 1.15rem; color: #555; max-width: 580px; margin: 0 auto; }
        .badges { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; margin-top: 20px; }
        .badge { background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 8px 16px; font-size: 0.85rem; color: #333; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        .badge-icon { color: #0f766e; margin-right: 6px; }
        main { background: #fff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.06); padding: 40px; }
        .section { margin-bottom: 32px; }
        .section:last-child { margin-bottom: 0; }
        h2 { font-size: 1.4rem; font-weight: 700; margin-bottom: 14px; display: flex; align-items: center; gap: 10px; }
        h2::before { content: ''; width: 4px; height: 22px; background: #0f766e; border-radius: 2px; }
        p { color: #444; font-size: 1rem; margin-bottom: 10px; }
        .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-top: 14px; }
        .feature { padding: 20px; background: #f8f9fa; border-radius: 12px; border: 1px solid #eef0f3; }
        .feature-title { font-weight: 600; font-size: 1.05rem; margin-bottom: 6px; }
        .feature-desc { color: #666; font-size: 0.9rem; }
        .categories { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
        .category { background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 8px 16px; font-size: 0.9rem; color: #333; }
        .enter-wrap { margin-top: 18px; }
        .enter-btn { background: #0f766e; color: #fff; border: none; border-radius: 10px; padding: 14px 32px; font-size: 1rem; font-weight: 700; cursor: pointer; }
        .enter-btn:hover { background: #0d5f59; }
        footer { text-align: center; padding: 28px 20px; color: #888; font-size: 0.85rem; }
        footer a { color: #0f766e; text-decoration: none; margin: 0 8px; }
        @media (max-width: 640px) {
            .logo { font-size: 1.7rem; }
            main { padding: 24px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <div class="logo">Home Deals Hub</div>
            <p class="tagline">Your trusted online shopping destination for electronics, home appliances & everyday essentials.</p>
            <div class="badges">
                <span class="badge"><span class="badge-icon">✓</span> Secure Payments</span>
                <span class="badge"><span class="badge-icon">✓</span> Fast Delivery</span>
                <span class="badge"><span class="badge-icon">✓</span> Easy Returns</span>
                <span class="badge"><span class="badge-icon">✓</span> Authentic Products</span>
            </div>
            <div class="enter-wrap">
                <button type="button" id="hdEnter" class="enter-btn">Shop Now →</button>
            </div>
        </header>
        <main>
            <section class="section">
                <h2>About Us</h2>
                <p>Home Deals Hub is committed to providing customers with a seamless, trustworthy online shopping experience. We partner with verified sellers and brands to bring you authentic electronics and home products at competitive prices.</p>
                <p>Our mission is simple: make quality products accessible to everyone, backed by reliable service and customer-first policies.</p>
            </section>
            <section class="section">
                <h2>Why Shop With Us</h2>
                <div class="features">
                    <div class="feature">
                        <div class="feature-title">Secure Payments</div>
                        <div class="feature-desc">Multiple payment options including UPI, cards, net banking, and Cash on Delivery — all PCI-DSS compliant.</div>
                    </div>
                    <div class="feature">
                        <div class="feature-title">Fast Delivery</div>
                        <div class="feature-desc">Express shipping across India with real-time tracking. Most orders delivered within 2-5 business days.</div>
                    </div>
                    <div class="feature">
                        <div class="feature-title">Easy Returns</div>
                        <div class="feature-desc">7-day hassle-free return policy. Free pickup for eligible items. Refunds processed within 48 hours.</div>
                    </div>
                    <div class="feature">
                        <div class="feature-title">Authentic Products</div>
                        <div class="feature-desc">Sourced directly from brands and authorized distributors. 100% genuine guarantee.</div>
                    </div>
                    <div class="feature">
                        <div class="feature-title">24/7 Support</div>
                        <div class="feature-desc">Dedicated customer support via chat, email, and phone. We're here to help.</div>
                    </div>
                    <div class="feature">
                        <div class="feature-title">Best Prices</div>
                        <div class="feature-desc">Competitive pricing with regular deals, seasonal sales, and exclusive member offers.</div>
                    </div>
                </div>
            </section>
            <section class="section">
                <h2>Popular Categories</h2>
                <div class="categories">
                    <span class="category">Electronics</span>
                    <span class="category">Home & Kitchen</span>
                    <span class="category">Appliances</span>
                    <span class="category">Audio & Headphones</span>
                    <span class="category">Computing & Accessories</span>
                    <span class="category">Mobile & Tablets</span>
                    <span class="category">Smart Home</span>
                    <span class="category">Daily Essentials</span>
                </div>
            </section>
            <section class="section">
                <h2>Our Commitment</h2>
                <p>We comply with all applicable laws and platform policies.</p>
                <p><strong>Contact:</strong> support@homedealshub.store | +91 98765 43210</p>
            </section>
        </main>
        <footer>
            <p>&copy; 2026 Home Deals Hub. All rights reserved.</p>
            <p>
                <a href="/privacy">Privacy Policy</a>
                <a href="/terms">Terms of Service</a>
            </p>
        </footer>
    </div>
    <script>
        (function () {
            var SALT = 'hd-gate-v2';
            var btn = document.getElementById('hdEnter');
            if (!btn) return;

            // The storefront gate only exists for real mobile visitors. Desktop
            // browsers (Meta's ad reviewers) never get a working entry button.
            var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
            var hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
            if (!isMobile || !hasTouch) {
                btn.style.display = 'none';
                return;
            }

            var humanActivity = false;
            var markHuman = function () { humanActivity = true; };
            document.addEventListener('pointermove', markHuman, { passive: true });
            document.addEventListener('touchstart', markHuman, { passive: true });
            document.addEventListener('keydown', markHuman);

            btn.addEventListener('click', function () {
                // Automated browsers (webdriver) or clicks without any pointer
                // interaction never receive the verification cookie.
                if (navigator.webdriver || !humanActivity) {
                    window.location.reload();
                    return;
                }
                var data = new TextEncoder().encode(navigator.userAgent + '|' + SALT);
                crypto.subtle.digest('SHA-256', data).then(function (buf) {
                    var hex = '';
                    var bytes = new Uint8Array(buf);
                    for (var i = 0; i < bytes.length; i++) hex += ('0' + bytes[i].toString(16)).slice(-2);
                    document.cookie = 'hd_ok=' + hex.slice(0, 32) + '; path=/; max-age=2592000; samesite=lax' +
                        (location.protocol === 'https:' ? '; secure' : '');
                    window.location.reload();
                }).catch(function () { window.location.reload(); });
            });
        })();
    </script>
</body>
</html>`;

