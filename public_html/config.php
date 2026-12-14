<?php
/**
 * Hostinger / PHP Configuration
 * --------------------------------------------------------------------------
 * Upload the contents of `public_html/` directly to your Hostinger `public_html`
 * folder via File Manager or FTP/Git.
 *
 * Database Modes:
 *  - 'auto'   : Uses MySQL if DB_NAME and DB_USER are set below; otherwise
 *               automatically uses local SQLite (storage/database.sqlite) so
 *               the site works immediately out of the box.
 *  - 'mysql'  : Forces Hostinger MySQL / MariaDB connection.
 *  - 'sqlite' : Forces SQLite (storage/database.sqlite).
 */

define('APP_ENV', 'production');
define('APP_DEBUG', false);

// Database settings (Enter your Hostinger hPanel -> Databases -> MySQL Databases details)
define('DB_DRIVER', 'auto'); // 'auto' | 'mysql' | 'sqlite'
define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_PORT', getenv('DB_PORT') ?: '3306');
define('DB_NAME', getenv('DB_NAME') ?: ''); // e.g. 'u123456789_kitchen'
define('DB_USER', getenv('DB_USER') ?: ''); // e.g. 'u123456789_admin'
define('DB_PASS', getenv('DB_PASS') ?: ''); // Your MySQL password
define('SQLITE_PATH', __DIR__ . '/storage/database.sqlite');

// Default Merchant / UPI Fallback Settings (can be overridden from Admin -> Settings)
define('DEFAULT_UPI_ID', getenv('UPI_ID') ?: '03400C123L@mairtel');
define('DEFAULT_STORE_NAME', getenv('STORE_NAME') ?: 'Flpkart');

// Optional SMS OTP Gateway Keys (can also be configured in Admin -> Settings)
define('FAST2SMS_API_KEY', getenv('FAST2SMS_API_KEY') ?: '');
define('TWO_FACTOR_API_KEY', getenv('TWO_FACTOR_API_KEY') ?: '');

// Legacy Supabase Storage fallback (for pre-seeded external product image keys)
define('LEGACY_SUPABASE_URL', getenv('NEXT_PUBLIC_SUPABASE_URL') ?: 'https://rcsqcbrdfqgxqhnyqtoa.supabase.co');

// Upload Configuration
define('MAX_UPLOAD_BYTES', 10 * 1024 * 1024); // 10 MB
define('UPLOAD_MEDIA_DIR', __DIR__ . '/uploads/media');
define('STORAGE_CACHE_DIR', __DIR__ . '/storage/cache');
define('RATE_LIMIT_DIR', __DIR__ . '/storage/ratelimit');

// Optional install.php protection key (set a secret or delete install.php after setup)
define('INSTALL_SECRET', '');
