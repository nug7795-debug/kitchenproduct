<?php

declare(strict_types=1);

class Database
{
    private static ?PDO $pdo = null;
    private static string $driver = 'sqlite';
    private static bool $initialized = false;

    public static function getDriver(): string
    {
        self::getConnection();
        return self::$driver;
    }

    public static function isMysql(): bool
    {
        return self::getDriver() === 'mysql';
    }

    public static function quoteIdent(string $ident): string
    {
        return self::isMysql() ? ('`' . $ident . '`') : ('"' . $ident . '"');
    }

    public static function getConnection(): PDO
    {
        if (self::$pdo !== null) {
            return self::$pdo;
        }

        $configuredDriver = defined('DB_DRIVER') ? strtolower((string) DB_DRIVER) : 'auto';
        $hasMysqlCreds = defined('DB_NAME') && DB_NAME !== '' && defined('DB_USER') && DB_USER !== '';

        $useMysql = false;
        if ($configuredDriver === 'mysql') {
            $useMysql = true;
        } elseif ($configuredDriver === 'auto' && $hasMysqlCreds) {
            $useMysql = true;
        }

        if ($useMysql) {
            $host = defined('DB_HOST') ? DB_HOST : 'localhost';
            $port = defined('DB_PORT') ? DB_PORT : '3306';
            $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, DB_NAME);
            self::$pdo = new PDO($dsn, DB_USER, defined('DB_PASS') ? DB_PASS : '', [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            self::$driver = 'mysql';
        } else {
            $sqlitePath = defined('SQLITE_PATH') ? SQLITE_PATH : (__DIR__ . '/../storage/database.sqlite');
            ensureDir(dirname($sqlitePath));
            self::$pdo = new PDO('sqlite:' . $sqlitePath, null, null, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]);
            self::$pdo->exec('PRAGMA journal_mode = WAL;');
            self::$pdo->exec('PRAGMA busy_timeout = 5000;');
            self::$driver = 'sqlite';
        }

        if (!self::$initialized) {
            self::$initialized = true;
            self::ensureSchemaAndSeed(self::$pdo);
        }

        return self::$pdo;
    }

    public static function ensureSchemaAndSeed(PDO $pdo, bool $forceSeedCheck = false): void
    {
        $schemaReady = false;
        try {
            $keyCol = self::isMysql() ? '`key`' : '"key"';
            $stmt = $pdo->prepare("SELECT $keyCol FROM settings WHERE $keyCol = ?");
            $stmt->execute(['db_seeded_v1']);
            if ($stmt->fetch() && !$forceSeedCheck) {
                return;
            }
            $schemaReady = true;
        } catch (Throwable $e) {
            $schemaReady = false;
        }

        if (!$schemaReady) {
            $schemaFile = self::isMysql()
                ? (__DIR__ . '/../database/mysql_schema.sql')
                : (__DIR__ . '/../database/sqlite_schema.sql');
            if (is_file($schemaFile)) {
                $sql = file_get_contents($schemaFile);
                if ($sql !== false) {
                    self::executeSqlBatch($pdo, $sql);
                }
            }
        }

        // Check if already seeded
        try {
            $keyCol = self::isMysql() ? '`key`' : '"key"';
            $flagStmt = $pdo->prepare("SELECT $keyCol FROM settings WHERE $keyCol = ?");
            $flagStmt->execute(['db_seeded_v1']);
            if ($flagStmt->fetch()) {
                return;
            }
        } catch (Throwable $e) {
            // Continue to seed
        }

        self::seedInitialData($pdo);
    }

    private static function executeSqlBatch(PDO $pdo, string $sql): void
    {
        // Remove full-line SQL comments and split by semicolon
        $lines = preg_split('/\R/', $sql) ?: [];
        $cleanLines = [];
        foreach ($lines as $line) {
            $trimmed = ltrim($line);
            if (strpos($trimmed, '--') === 0) {
                continue;
            }
            $cleanLines[] = $line;
        }
        $statements = array_filter(array_map('trim', explode(';', implode("\n", $cleanLines))));
        foreach ($statements as $stmtSql) {
            if ($stmtSql !== '') {
                $pdo->exec($stmtSql);
            }
        }
    }

    public static function seedInitialData(PDO $pdo): void
    {
        $isMysql = self::isMysql();
        $insertIgnore = $isMysql ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';
        $keyCol = self::quoteIdent('key');
        $valCol = self::quoteIdent('value');

        $countRow = $pdo->query('SELECT COUNT(*) AS cnt FROM products')->fetch();
        $existingCount = (int) ($countRow['cnt'] ?? 0);

        $pdo->beginTransaction();
        try {
            if ($existingCount === 0) {
                $defaultCategories = [
                    ['id' => '015f8560-3f0d-4bfd-8177-38898998743b', 'name' => 'Home', 'slug' => 'home'],
                    ['id' => '6752bb38-eb79-4238-a21e-0f78d082c33e', 'name' => 'Appliances', 'slug' => 'appliances'],
                    ['id' => 'cat-electronics-001', 'name' => 'Electronics', 'slug' => 'electronics'],
                    ['id' => 'cat-mobiles-001', 'name' => 'Mobiles', 'slug' => 'mobiles'],
                    ['id' => 'cat-furniture-001', 'name' => 'Furniture', 'slug' => 'furniture'],
                    ['id' => 'cat-grocery-001', 'name' => 'Grocery', 'slug' => 'grocery'],
                    ['id' => 'cat-kitchen-001', 'name' => 'Kitchen', 'slug' => 'kitchen'],
                    ['id' => 'cat-fashion-001', 'name' => 'Fashion', 'slug' => 'fashion'],
                ];

                $catStmt = $pdo->prepare("$insertIgnore categories (id, name, slug, is_active, created_at) VALUES (?, ?, ?, 1, ?)");
                $now = isoNow();
                foreach ($defaultCategories as $c) {
                    $catStmt->execute([$c['id'], $c['name'], $c['slug'], $now]);
                }

                $productsPath = __DIR__ . '/../database/products.json';
                if (is_file($productsPath)) {
                    $raw = file_get_contents($productsPath);
                    $items = $raw ? json_decode($raw, true) : [];
                    if (is_array($items)) {
                        $prodStmt = $pdo->prepare(
                            "$insertIgnore products (
                                id, name, slug, description, short_description, sku, brand,
                                price, sale_price, stock_quantity, category_id,
                                is_featured, is_new_arrival, is_best_seller, is_limited_time_deal, is_trending,
                                is_active, upi_eligible, weight, dimensions, highlights,
                                average_rating, total_ratings, total_reviews, star_distribution, created_at
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
                        );
                        $imgStmt = $pdo->prepare(
                            "$insertIgnore product_images (id, product_id, image_url, is_featured, order_index) VALUES (?, ?, ?, ?, ?)"
                        );

                        foreach ($items as $p) {
                            if (!is_array($p) || empty($p['id'])) {
                                continue;
                            }
                            $prodStmt->execute([
                                $p['id'],
                                $p['name'] ?? 'Product',
                                $p['slug'] ?? $p['id'],
                                $p['description'] ?? '',
                                $p['short_description'] ?? '',
                                $p['sku'] ?? null,
                                $p['brand'] ?? '',
                                (float) ($p['price'] ?? 0),
                                isset($p['sale_price']) ? (float) $p['sale_price'] : null,
                                (int) ($p['stock_quantity'] ?? 99),
                                $p['category_id'] ?? null,
                                !empty($p['is_featured']) ? 1 : 0,
                                !empty($p['is_new_arrival']) ? 1 : 0,
                                !empty($p['is_best_seller']) ? 1 : 0,
                                !empty($p['is_limited_time_deal']) ? 1 : 0,
                                !empty($p['is_trending']) ? 1 : 0,
                                (isset($p['is_active']) && $p['is_active'] === false) ? 0 : 1,
                                (isset($p['upi_eligible']) && $p['upi_eligible'] === false) ? 0 : 1,
                                $p['weight'] ?? null,
                                isset($p['dimensions']) ? json_encode($p['dimensions']) : null,
                                $p['highlights'] ?? null,
                                $p['average_rating'] ?? null,
                                $p['total_ratings'] ?? null,
                                $p['total_reviews'] ?? null,
                                isset($p['star_distribution']) ? json_encode($p['star_distribution']) : null,
                                $p['created_at'] ?? $now,
                            ]);

                            if (!empty($p['product_images']) && is_array($p['product_images'])) {
                                foreach ($p['product_images'] as $idx => $img) {
                                    if (empty($img['image_url'])) {
                                        continue;
                                    }
                                    $imgStmt->execute([
                                        'img-' . $p['id'] . '-' . $idx,
                                        $p['id'],
                                        $img['image_url'],
                                        !empty($img['is_featured']) ? 1 : 0,
                                        (int) $idx,
                                    ]);
                                }
                            }
                        }
                    }
                }
            }

            $defaultUpi = defined('DEFAULT_UPI_ID') ? DEFAULT_UPI_ID : '03400C123L@mairtel';
            $defaultStore = defined('DEFAULT_STORE_NAME') ? DEFAULT_STORE_NAME : 'Flpkart';
            $now = isoNow();

            $defaultUpiSettings = [
                'upi' => $defaultUpi,
                'upi2' => $defaultUpi,
                'upi3' => $defaultUpi,
                'Gpay' => true,
                'Phonepe' => true,
                'Paytm' => true,
                'Bhim' => true,
                'WPay' => true,
            ];
            $defaultGlobalSettings = [
                'storeName' => 'Flpkart BigSale',
                'supportEmail' => 'support@flpkartbigsale.online',
                'seoDescription' => 'Shop authentic lifestyle, electronics, travel gear, luggage, and home essentials online at Flpkart BigSale (flpkartbigsale.online) with 100% buyer protection.',
                'maintenanceMode' => true,
                'facebook' => ['facebookPixel' => '', 'domainVerification' => ''],
                'shipping' => ['baseCharge' => 49, 'freeThreshold' => 999, 'expressEnabled' => true],
                'security' => ['logout' => true, 'tfa' => false, 'rateLimit' => true],
                'notifications' => ['orderAlerts' => true, 'stockAlerts' => true, 'marketing' => true],
                'payment' => [
                    'activeMethod' => 'upi_intent',
                    'razorpayKeyId' => '',
                    'razorpayKeySecret' => '',
                    'merchantUpiId' => $defaultUpi,
                    'upi' => $defaultUpi,
                    'upi2' => $defaultUpi,
                    'upi3' => $defaultUpi,
                    'payeeName' => $defaultStore,
                    'mccCode' => '4722',
                    'allowUpiCheckout' => true,
                ],
                'badges' => [
                    'enableDynamicBadges' => true,
                    'trendingCount' => 15,
                    'newArrivalCount' => 5,
                    'bestSellerCount' => 5,
                ],
                'sms' => ['fast2sms_key' => '', 'two_factor_key' => ''],
            ];
            $defaultMerchantUpi = [
                'mode' => 'manual',
                'upi_id' => $defaultUpi,
                'merchant_code' => '4722',
                'merchant_name' => $defaultStore,
            ];

            $setStmt = $pdo->prepare("$insertIgnore settings ($keyCol, $valCol, updated_at) VALUES (?, ?, ?)");
            $setStmt->execute(['upi_settings', json_encode($defaultUpiSettings), $now]);
            $setStmt->execute(['global_settings', json_encode($defaultGlobalSettings), $now]);
            $setStmt->execute(['merchant_upi', json_encode($defaultMerchantUpi), $now]);
            $setStmt->execute(['db_seeded_v1', '"true"', $now]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
