-- SQLite Schema Fallback for KitchenProduct (Hostinger / Local PHP)

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  image_url TEXT,
  parent_id TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  short_description TEXT,
  sku TEXT,
  brand TEXT,
  price REAL NOT NULL DEFAULT 0,
  sale_price REAL,
  stock_quantity INTEGER DEFAULT 0,
  category_id TEXT,
  is_featured INTEGER DEFAULT 0,
  is_new_arrival INTEGER DEFAULT 0,
  is_best_seller INTEGER DEFAULT 0,
  is_limited_time_deal INTEGER DEFAULT 0,
  is_trending INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  upi_eligible INTEGER DEFAULT 1,
  weight REAL,
  dimensions TEXT,
  highlights TEXT,
  average_rating REAL,
  total_ratings INTEGER,
  total_reviews INTEGER,
  star_distribution TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  image_url TEXT NOT NULL,
  is_featured INTEGER DEFAULT 0,
  order_index INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  value TEXT NOT NULL,
  price REAL,
  sku TEXT,
  stock_quantity INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS banners (
  id TEXT PRIMARY KEY,
  image_url TEXT NOT NULL,
  link TEXT,
  title TEXT,
  subtitle TEXT,
  is_active INTEGER DEFAULT 1,
  order_index INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  reviewer_name TEXT,
  rating INTEGER DEFAULT 5,
  title TEXT,
  comment TEXT,
  location TEXT,
  image_url TEXT,
  is_approved INTEGER DEFAULT 1,
  likes INTEGER DEFAULT 0,
  dislikes INTEGER DEFAULT 0,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  discount_type TEXT DEFAULT 'percent',
  discount_value REAL DEFAULT 0,
  min_order_amount REAL DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  street_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  is_default INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  total_amount REAL NOT NULL DEFAULT 0,
  discount_amount REAL DEFAULT 0,
  shipping_charge REAL DEFAULT 0,
  status TEXT DEFAULT 'pending',
  address_id TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT,
  variant_id TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  price REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  transaction_id TEXT UNIQUE,
  method TEXT DEFAULT 'UPI',
  amount REAL NOT NULL DEFAULT 0,
  status TEXT DEFAULT 'pending',
  raw_response TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  "key" TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS otp_logs (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  otp TEXT NOT NULL,
  message TEXT,
  sent_via_sms INTEGER DEFAULT 0,
  gateway_response TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS media_files (
  id TEXT PRIMARY KEY,
  bucket TEXT,
  path TEXT,
  content_type TEXT,
  file_path TEXT,
  data_base64 TEXT,
  created_at TEXT
);
