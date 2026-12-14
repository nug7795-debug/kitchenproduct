# Hostinger / PHP Deployment Guide

This project has been converted into a **Hostinger-ready PHP 8.x + MySQL/SQLite** codebase inside [`public_html/`](public_html/).

No Node.js server, Cloudflare Workers, Vercel, or Netlify runtime is required on Hostinger.

## Folder Structure (`public_html/`)

- [`public_html/config.php`](public_html/config.php) — Database credentials (`MySQL` or `SQLite` auto-fallback), default UPI ID, store name, SMS keys, upload limits.
- [`public_html/install.php`](public_html/install.php) — One-click setup & diagnostics page (creates tables + seeds products from `database/products.json`).
- [`public_html/.htaccess`](public_html/.htaccess) — Apache / LiteSpeed URL routing for storefront, campaign URLs, dynamic `/product/[id]` & `/payment/[id]`, and `/api/*`.
- [`public_html/api/index.php`](public_html/api/index.php) — Complete PHP REST API router (`/api/db`, `/api/storefront/*`, `/api/products*`, `/api/categories`, `/api/orders*`, `/api/upload`, `/api/media/*`, `/api/storage/*`, `/api/initiate-payment`, `/api/payments/*`, `/api/verify-payment`, `/api/settings`, `/api/upichange`, `/api/facebookPixel`, `/api/send-otp`).
- [`public_html/php/`](public_html/php/) — PDO `Database.php`, `QueryEngine.php`, `BotProtection.php`, and `Helpers.php`.
- [`public_html/database/`](public_html/database/) — `mysql_schema.sql`, `sqlite_schema.sql`, and `products.json` seed catalog.
- `public_html/uploads/media/` — Disk storage for admin-uploaded product/banner images.

## Steps to Deploy on Hostinger

1. **Select PHP 8.1 / 8.2 / 8.3** in Hostinger **hPanel → Advanced → PHP Configuration**.
2. **Upload `public_html/` contents**:
   - Zip the *contents* inside [`public_html/`](public_html/) (including `.htaccess`, `config.php`, `install.php`, `api/`, `php/`, `database/`, `uploads/`, `_next/`, `banners/`, `*.html`, `*.txt`) and extract into Hostinger's `public_html/` directory.
3. **Configure MySQL (Recommended for Production)** or use **Auto SQLite**:
   - **Option A (MySQL - Recommended):** In Hostinger **hPanel → Databases → MySQL Databases**, create a database and user. Edit [`public_html/config.php`](public_html/config.php) and fill in `DB_NAME`, `DB_USER`, and `DB_PASS` (keep `DB_HOST` as `'localhost'`).
   - **Option B (Zero-Config SQLite):** Leave `DB_NAME` and `DB_USER` empty in `config.php`. The app automatically initializes `storage/database.sqlite` on first visit.
4. **Run Installer & Verify**:
   - Visit `https://yourdomain.com/install.php`.
   - Confirm all checks show `PASS` and products/categories are seeded.
   - **Delete `install.php`** from `public_html/` after setup completes (or set `INSTALL_SECRET` in `config.php`).
5. **Test Storefront & Admin**:
   - Storefront: `https://yourdomain.com/`
   - Admin Panel: `https://yourdomain.com/admin` (default password: `Hifjur@123`)

## Rebuilding Frontend Changes

If you ever modify UI code inside [`src/`](src/), regenerate the static frontend into `public_html/` without overwriting `config.php` or PHP files:

```bash
npm run build:hostinger
```
