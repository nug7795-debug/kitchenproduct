<?php

declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../php/Helpers.php';
require_once __DIR__ . '/../php/BotProtection.php';
require_once __DIR__ . '/../php/Database.php';
require_once __DIR__ . '/../php/QueryEngine.php';

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$requestUri = (string) ($_SERVER['REQUEST_URI'] ?? '/api');
$parsedUrl = parse_url($requestUri);
$pathname = $parsedUrl['path'] ?? '/api';

// Enforce bot protection and rate limiting
BotProtection::enforce($pathname, $method);

// Handle CORS preflight safely if ever invoked
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Normalize path relative to /api
$apiPath = $pathname;
if (strpos($apiPath, '/api') === 0) {
    $apiPath = substr($apiPath, 4);
}
$apiPath = '/' . ltrim($apiPath, '/');
if ($apiPath !== '/') {
    $apiPath = rtrim($apiPath, '/');
}

try {
    // ------------------------------------------------------------------
    // 1. POST /api/db (Unified QueryEngine RPC)
    // ------------------------------------------------------------------
    if ($apiPath === '/db' && $method === 'POST') {
        $body = readJsonBody();
        if (empty($body['table']) || empty($body['action'])) {
            jsonResponse(['data' => null, 'error' => ['message' => 'Invalid query descriptor']], 400);
        }
        $result = QueryEngine::execute($body);
        jsonResponse($result, 200);
    }

    // ------------------------------------------------------------------
    // 2. GET /api/storefront/catalog
    // ------------------------------------------------------------------
    if ($apiPath === '/storefront/catalog' && $method === 'GET') {
        $settingsRes = QueryEngine::execute([
            'table' => 'settings',
            'action' => 'select',
            'select' => 'value',
            'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'global_settings']],
            'mode' => 'maybeSingle',
        ]);
        if (!empty($settingsRes['error'])) {
            jsonResponse(['error' => $settingsRes['error']['message'] ?? 'Database unavailable'], 503);
        }

        $badgesConfig = $settingsRes['data']['value']['badges'] ?? [
            'enableDynamicBadges' => true,
            'trendingCount' => 15,
            'newArrivalCount' => 5,
            'bestSellerCount' => 5,
        ];

        $prodRes = QueryEngine::execute([
            'table' => 'products',
            'action' => 'select',
            'select' => 'id,name,slug,price,sale_price,category_id,is_active,is_featured,is_new_arrival,is_best_seller,is_limited_time_deal,is_trending,created_at,categories(name,slug),product_images(image_url,is_featured)',
            'filters' => [['type' => 'eq', 'column' => 'is_active', 'value' => true]],
            'orders' => [
                ['column' => 'created_at', 'ascending' => false],
                ['column' => 'id', 'ascending' => true],
            ],
            'mode' => 'many',
        ]);

        if (!empty($prodRes['error'])) {
            jsonResponse(['error' => $prodRes['error']['message'] ?? 'Failed to load products'], 503);
        }

        $cleanData = array_values(array_filter($prodRes['data'] ?? [], static function ($item): bool {
            if (!is_array($item)) {
                return false;
            }
            if (array_key_exists('is_active', $item) && $item['is_active'] === false) {
                return false;
            }
            $hasImgs = !empty($item['product_images']) && is_array($item['product_images']);
            return $hasImgs || !empty($item['imageUrl']);
        }));

        $processed = applyDynamicBadges($cleanData, $badgesConfig);
        $normalized = array_map('normalizeProductMedia', $processed);

        jsonResponse(['products' => $normalized, 'badgesConfig' => $badgesConfig], 200);
    }

    // ------------------------------------------------------------------
    // 3. GET /api/storefront/product/{id}
    // ------------------------------------------------------------------
    if (preg_match('#^/storefront/product/([^/]+)$#', $apiPath, $m) && $method === 'GET') {
        $id = urldecode($m[1]);
        if ($id === '') {
            jsonResponse(['error' => 'Product id is required'], 400);
        }

        $productRes = QueryEngine::execute([
            'table' => 'products',
            'action' => 'select',
            'select' => '*,categories(name,slug),product_images(image_url,is_featured)',
            'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $id]],
            'mode' => 'single',
        ]);

        if (!empty($productRes['error'])) {
            $notFound = ($productRes['error']['code'] ?? '') === 'PGRST116';
            jsonResponse(
                ['error' => $productRes['error']['message'] ?? ($notFound ? 'Product not found' : 'Service unavailable')],
                $notFound ? 404 : 503
            );
        }
        if (empty($productRes['data'])) {
            jsonResponse(['error' => 'Product not found'], 404);
        }

        $variantsRes = QueryEngine::execute([
            'table' => 'product_variants',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'product_id', 'value' => $id]],
            'mode' => 'many',
        ]);

        jsonResponse([
            'product' => normalizeProductMedia($productRes['data']),
            'variants' => is_array($variantsRes['data'] ?? null) ? $variantsRes['data'] : [],
        ], 200);
    }

    // ------------------------------------------------------------------
    // 4. POST /api/upload
    // ------------------------------------------------------------------
    if ($apiPath === '/upload' && $method === 'POST') {
        if (empty($_FILES['file']) || ($_FILES['file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            $errCode = $_FILES['file']['error'] ?? UPLOAD_ERR_NO_FILE;
            jsonResponse(['success' => false, 'error' => "No valid file provided (code $errCode)"], 400);
        }

        $file = $_FILES['file'];
        $maxBytes = defined('MAX_UPLOAD_BYTES') ? (int) MAX_UPLOAD_BYTES : (10 * 1024 * 1024);
        if (($file['size'] ?? 0) > $maxBytes) {
            jsonResponse(['success' => false, 'error' => 'Image file exceeds maximum allowed upload limit.'], 413);
        }

        $tmpPath = (string) $file['tmp_name'];
        $detectedMime = '';
        if (function_exists('finfo_open')) {
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            if ($finfo) {
                $detectedMime = (string) finfo_file($finfo, $tmpPath);
                finfo_close($finfo);
            }
        }
        if ($detectedMime === '') {
            $detectedMime = (string) ($file['type'] ?? 'image/jpeg');
        }

        $allowedMimes = [
            'image/jpeg' => 'jpg',
            'image/jpg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
            'image/svg+xml' => 'svg',
        ];
        if (!isset($allowedMimes[$detectedMime])) {
            jsonResponse(['success' => false, 'error' => 'Unsupported image type: ' . $detectedMime], 400);
        }

        $ext = $allowedMimes[$detectedMime];
        $reqFilename = trim((string) ($_POST['filename'] ?? ''));
        $bucket = trim((string) ($_POST['bucket'] ?? 'kitchenproduct'));
        $folder = trim((string) ($_POST['folder'] ?? ''));

        $id = time() . '-' . substr(bin2hex(random_bytes(5)), 0, 7);
        $safeBase = preg_replace('/[^a-zA-Z0-9._-]/', '_', $reqFilename !== '' ? $reqFilename : ($id . '.' . $ext));
        if (!preg_match('/\.(jpg|jpeg|png|webp|gif|svg)$/i', $safeBase)) {
            $safeBase .= '.' . $ext;
        }
        $targetPath = $folder !== '' ? (trim($folder, '/') . '/' . $safeBase) : $safeBase;

        $uploadDir = defined('UPLOAD_MEDIA_DIR') ? UPLOAD_MEDIA_DIR : (__DIR__ . '/../uploads/media');
        ensureDir($uploadDir);
        $diskName = $id . '.' . $ext;
        $destFile = $uploadDir . '/' . $diskName;

        if (!move_uploaded_file($tmpPath, $destFile)) {
            if (!@copy($tmpPath, $destFile)) {
                jsonResponse(['success' => false, 'error' => 'Failed to save uploaded file'], 500);
            }
        }

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            'INSERT INTO media_files (id, bucket, path, content_type, file_path, data_base64, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?)'
        );
        $stmt->execute([$id, $bucket, $targetPath, $detectedMime, 'uploads/media/' . $diskName, isoNow()]);

        jsonResponse([
            'success' => true,
            'publicUrl' => '/api/media/' . $id,
        ], 200);
    }

    // ------------------------------------------------------------------
    // 5. GET /api/media/{id}
    // ------------------------------------------------------------------
    if (preg_match('#^/media/([^/]+)$#', $apiPath, $m) && $method === 'GET') {
        $id = urldecode($m[1]);
        if ($id === '') {
            http_response_code(400);
            echo 'Media ID is required';
            exit;
        }

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT content_type, file_path, data_base64 FROM media_files WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();

        if (!$row) {
            http_response_code(404);
            header('Cache-Control: no-store');
            echo 'Not found';
            exit;
        }

        $contentType = $row['content_type'] ?: 'image/jpeg';
        $diskRel = (string) ($row['file_path'] ?? '');
        if ($diskRel !== '') {
            $fullPath = __DIR__ . '/../' . ltrim($diskRel, '/');
            if (is_file($fullPath)) {
                header('Content-Type: ' . $contentType);
                header('Cache-Control: public, max-age=31536000, immutable');
                header('Content-Length: ' . filesize($fullPath));
                readfile($fullPath);
                exit;
            }
        }

        if (!empty($row['data_base64'])) {
            $bytes = base64_decode((string) $row['data_base64'], true);
            if ($bytes !== false) {
                header('Content-Type: ' . $contentType);
                header('Cache-Control: public, max-age=31536000, immutable');
                header('Content-Length: ' . strlen($bytes));
                echo $bytes;
                exit;
            }
        }

        http_response_code(404);
        echo 'Not found';
        exit;
    }

    // ------------------------------------------------------------------
    // 6. GET /api/products/image?file=...
    // ------------------------------------------------------------------
    if ($apiPath === '/products/image' && $method === 'GET') {
        $file = trim((string) ($_GET['file'] ?? ''));
        if ($file === '' || strpos($file, '..') !== false || strpos($file, '/') === 0 || strpos($file, '\\') !== false) {
            http_response_code(400);
            header('Cache-Control: no-store');
            echo 'Valid file parameter is required';
            exit;
        }

        // 1. Check media_files table
        try {
            $pdo = Database::getConnection();
            $stmt = $pdo->prepare('SELECT content_type, file_path, data_base64 FROM media_files WHERE path = ? LIMIT 1');
            $stmt->execute([$file]);
            $mediaRow = $stmt->fetch();
            if ($mediaRow) {
                $ct = $mediaRow['content_type'] ?: 'image/webp';
                if (!empty($mediaRow['file_path'])) {
                    $fp = __DIR__ . '/../' . ltrim((string) $mediaRow['file_path'], '/');
                    if (is_file($fp)) {
                        header('Content-Type: ' . $ct);
                        header('Cache-Control: public, max-age=31536000, immutable');
                        readfile($fp);
                        exit;
                    }
                }
                if (!empty($mediaRow['data_base64'])) {
                    $bytes = base64_decode((string) $mediaRow['data_base64'], true);
                    if ($bytes !== false) {
                        header('Content-Type: ' . $ct);
                        header('Cache-Control: public, max-age=31536000, immutable');
                        echo $bytes;
                        exit;
                    }
                }
            }
        } catch (Throwable $e) {
            // Continue to cache/upstream/fallback
        }

        // 2. Check local disk cache
        $cacheDir = defined('STORAGE_CACHE_DIR') ? STORAGE_CACHE_DIR : (__DIR__ . '/../storage/cache');
        ensureDir($cacheDir);
        $cacheKey = sha1('products:' . $file);
        $cacheDataFile = $cacheDir . '/' . $cacheKey . '.bin';
        $cacheMetaFile = $cacheDir . '/' . $cacheKey . '.json';
        if (is_file($cacheDataFile) && is_file($cacheMetaFile)) {
            $meta = json_decode((string) file_get_contents($cacheMetaFile), true);
            $ct = $meta['content_type'] ?? 'image/webp';
            header('Content-Type: ' . $ct);
            header('Cache-Control: public, max-age=31536000, immutable');
            readfile($cacheDataFile);
            exit;
        }

        // 3. Try legacy Supabase storage via cURL (if available)
        $supabaseUrl = rtrim(defined('LEGACY_SUPABASE_URL') ? LEGACY_SUPABASE_URL : 'https://rcsqcbrdfqgxqhnyqtoa.supabase.co', '/');
        $segments = array_values(array_filter(explode('/', $file), static fn($s) => $s !== ''));
        $encodedFile = implode('/', array_map('rawurlencode', $segments));
        $publicUrl = $supabaseUrl . '/storage/v1/object/public/products/' . $encodedFile;

        $upstreamStatus = 0;
        if (function_exists('curl_init')) {
            $ch = curl_init($publicUrl);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_TIMEOUT => 3,
                CURLOPT_CONNECTTIMEOUT => 2,
            ]);
            $body = curl_exec($ch);
            $upstreamStatus = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $contentType = (string) (curl_getinfo($ch, CURLINFO_CONTENT_TYPE) ?: 'image/webp');
            curl_close($ch);

            if ($upstreamStatus >= 200 && $upstreamStatus < 300 && is_string($body) && $body !== '') {
                @file_put_contents($cacheDataFile, $body);
                @file_put_contents($cacheMetaFile, json_encode(['content_type' => $contentType]));
                header('Content-Type: ' . $contentType);
                header('Cache-Control: public, max-age=31536000, immutable');
                echo $body;
                exit;
            }
        }

        // 4. Deterministic fallback Unsplash kitchen image redirect
        $fallbacks = [
            'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1588854337236-6889d631faa8?w=600&auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1578643463396-0997cb5328c1?w=600&auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1590794056226-79ef3a814c6e?w=600&auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=600&auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1543083477-4f7f010a6675?w=600&auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1595231712426-63d1a4bbd828?w=600&auto=format&fit=crop&q=80',
        ];
        $hash = 0;
        $len = strlen($file);
        for ($i = 0; $i < $len; $i++) {
            $hash = (($hash << 5) - $hash + ord($file[$i])) & 0x7fffffff;
        }
        $fallbackUrl = $fallbacks[$hash % count($fallbacks)];
        header('Cache-Control: ' . ($upstreamStatus === 404 ? 'public, max-age=3600' : 'no-store'));
        header('Location: ' . $fallbackUrl, true, 302);
        exit;
    }

    // ------------------------------------------------------------------
    // 7. GET /api/storage/{path...}
    // ------------------------------------------------------------------
    if (strpos($apiPath, '/storage/') === 0 && $method === 'GET') {
        $rel = ltrim(substr($apiPath, strlen('/storage/')), '/');
        if ($rel === '' || strpos($rel, '..') !== false || strpos($rel, '\\') !== false) {
            http_response_code(400);
            echo 'Invalid storage path';
            exit;
        }

        $cacheDir = defined('STORAGE_CACHE_DIR') ? STORAGE_CACHE_DIR : (__DIR__ . '/../storage/cache');
        ensureDir($cacheDir);
        $cacheKey = sha1('storage:' . $rel);
        $cacheDataFile = $cacheDir . '/' . $cacheKey . '.bin';
        $cacheMetaFile = $cacheDir . '/' . $cacheKey . '.json';
        if (is_file($cacheDataFile) && is_file($cacheMetaFile)) {
            $meta = json_decode((string) file_get_contents($cacheMetaFile), true);
            header('Content-Type: ' . ($meta['content_type'] ?? 'application/octet-stream'));
            header('Cache-Control: public, max-age=31536000, immutable');
            readfile($cacheDataFile);
            exit;
        }

        $supabaseUrl = rtrim(defined('LEGACY_SUPABASE_URL') ? LEGACY_SUPABASE_URL : 'https://rcsqcbrdfqgxqhnyqtoa.supabase.co', '/');
        $segments = array_values(array_filter(explode('/', $rel), static fn($s) => $s !== ''));
        $encodedPath = implode('/', array_map('rawurlencode', $segments));
        $upstreamUrl = $supabaseUrl . '/storage/v1/object/public/' . $encodedPath;

        if (!function_exists('curl_init')) {
            http_response_code(502);
            exit;
        }

        $ch = curl_init($upstreamUrl);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_CONNECTTIMEOUT => 3,
        ]);
        $body = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $ct = (string) (curl_getinfo($ch, CURLINFO_CONTENT_TYPE) ?: 'application/octet-stream');
        curl_close($ch);

        if ($status < 200 || $status >= 300 || !is_string($body)) {
            http_response_code($status > 0 ? $status : 502);
            header('Cache-Control: no-store');
            exit;
        }

        @file_put_contents($cacheDataFile, $body);
        @file_put_contents($cacheMetaFile, json_encode(['content_type' => $ct]));
        header('Content-Type: ' . $ct);
        header('Cache-Control: public, max-age=31536000, immutable');
        echo $body;
        exit;
    }

    // ------------------------------------------------------------------
    // 8. POST /api/products/duplicate
    // ------------------------------------------------------------------
    if ($apiPath === '/products/duplicate' && $method === 'POST') {
        $body = readJsonBody();
        $sourceId = trim((string) ($body['id'] ?? ''));
        if ($sourceId === '') {
            jsonResponse(['success' => false, 'error' => 'Product id is required'], 400);
        }

        $sourceRes = QueryEngine::execute([
            'table' => 'products',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $sourceId]],
            'mode' => 'single',
        ]);

        if (!empty($sourceRes['error']) || empty($sourceRes['data'])) {
            $notFound = ($sourceRes['error']['code'] ?? '') === 'PGRST116' || empty($sourceRes['data']);
            jsonResponse(
                ['success' => false, 'error' => $notFound ? 'Product not found' : ($sourceRes['error']['message'] ?? 'Failed to load product')],
                $notFound ? 404 : 500
            );
        }

        $source = $sourceRes['data'];
        $newProductId = uuidV4();
        $suffix = base_convert((string) time(), 10, 36) . '-' . substr(bin2hex(random_bytes(2)), 0, 4);
        $nowIso = isoNow();

        $cleanName = trim((string) ($source['name'] ?? 'Unnamed Product'));
        $copyName = (substr($cleanName, -6) === '(Copy)') ? ($cleanName . ' 2') : ($cleanName . ' (Copy)');

        $baseSlug = strtolower((string) ($source['slug'] ?? $source['name'] ?? 'product'));
        $baseSlug = preg_replace('/-copy-[a-z0-9-]+$/i', '', $baseSlug);
        $baseSlug = trim((string) preg_replace('/[^a-z0-9-]+/', '-', (string) $baseSlug), '-') ?: 'product';
        $copySlug = $baseSlug . '-copy-' . $suffix;

        $productPayload = [
            'id' => $newProductId,
            'name' => $copyName,
            'slug' => $copySlug,
            'description' => $source['description'] ?? '',
            'short_description' => $source['short_description'] ?? '',
            'highlights' => $source['highlights'] ?? null,
            'sku' => !empty($source['sku']) ? ($source['sku'] . '-COPY-' . $suffix) : null,
            'brand' => $source['brand'] ?? '',
            'price' => $source['price'] ?? 0,
            'sale_price' => $source['sale_price'] ?? null,
            'stock_quantity' => $source['stock_quantity'] ?? 99,
            'category_id' => $source['category_id'] ?? null,
            'is_featured' => !empty($source['is_featured']),
            'is_new_arrival' => !empty($source['is_new_arrival']),
            'is_best_seller' => !empty($source['is_best_seller']),
            'is_limited_time_deal' => !empty($source['is_limited_time_deal']),
            'is_trending' => !empty($source['is_trending']),
            'is_active' => true,
            'upi_eligible' => ($source['upi_eligible'] ?? true) !== false,
            'weight' => $source['weight'] ?? null,
            'dimensions' => $source['dimensions'] ?? null,
            'average_rating' => $source['average_rating'] ?? null,
            'total_ratings' => $source['total_ratings'] ?? null,
            'total_reviews' => $source['total_reviews'] ?? null,
            'star_distribution' => $source['star_distribution'] ?? null,
            'created_at' => $nowIso,
        ];

        $insertRes = QueryEngine::execute([
            'table' => 'products',
            'action' => 'insert',
            'payload' => $productPayload,
            'returning' => true,
            'mode' => 'single',
        ]);
        if (!empty($insertRes['error']) || empty($insertRes['data'])) {
            jsonResponse(['success' => false, 'error' => $insertRes['error']['message'] ?? 'Failed to insert duplicated product'], 500);
        }

        $imgRes = QueryEngine::execute([
            'table' => 'product_images',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'product_id', 'value' => $sourceId]],
            'orders' => [['column' => 'order_index', 'ascending' => true]],
            'mode' => 'many',
        ]);
        $sourceImages = $imgRes['data'] ?? [];
        if (!empty($sourceImages)) {
            $imageInserts = [];
            foreach ($sourceImages as $index => $img) {
                if (empty($img['image_url'])) {
                    continue;
                }
                $imageInserts[] = [
                    'id' => uuidV4(),
                    'product_id' => $newProductId,
                    'image_url' => $img['image_url'],
                    'is_featured' => (bool) ($img['is_featured'] ?? ($index === 0)),
                    'order_index' => is_numeric($img['order_index'] ?? null) ? (int) $img['order_index'] : $index,
                ];
            }
            if (!empty($imageInserts)) {
                QueryEngine::execute(['table' => 'product_images', 'action' => 'insert', 'payload' => $imageInserts]);
            }
        }

        $varRes = QueryEngine::execute([
            'table' => 'product_variants',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'product_id', 'value' => $sourceId]],
            'mode' => 'many',
        ]);
        $sourceVariants = $varRes['data'] ?? [];
        if (!empty($sourceVariants)) {
            $variantInserts = [];
            foreach ($sourceVariants as $index => $v) {
                $variantInserts[] = [
                    'id' => uuidV4(),
                    'product_id' => $newProductId,
                    'name' => $v['name'] ?? 'Option',
                    'value' => $v['value'] ?? '',
                    'price' => $v['price'] ?? null,
                    'sku' => !empty($v['sku']) ? ($v['sku'] . '-COPY-' . $suffix . '-' . $index) : null,
                    'stock_quantity' => $v['stock_quantity'] ?? 0,
                ];
            }
            QueryEngine::execute(['table' => 'product_variants', 'action' => 'insert', 'payload' => $variantInserts]);
        }

        $hydrated = QueryEngine::execute([
            'table' => 'products',
            'action' => 'select',
            'select' => '*,categories(name),product_images(image_url,is_featured)',
            'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $newProductId]],
            'mode' => 'single',
        ]);

        jsonResponse(['success' => true, 'product' => $hydrated['data'] ?? $insertRes['data']], 201);
    }

    // ------------------------------------------------------------------
    // 9. GET|POST|DELETE /api/products & GET /api/products/{slug}
    // ------------------------------------------------------------------
    if ($apiPath === '/products') {
        if ($method === 'GET') {
            $filters = [];
            if (!empty($_GET['category'])) {
                $filters[] = ['type' => 'eq', 'column' => 'category_id', 'value' => (string) $_GET['category']];
            }
            if (!empty($_GET['featured'])) {
                $filters[] = ['type' => 'eq', 'column' => 'is_featured', 'value' => true];
            }
            if (!empty($_GET['search'])) {
                $filters[] = ['type' => 'ilike', 'column' => 'name', 'value' => '%' . (string) $_GET['search'] . '%'];
            }
            $res = QueryEngine::execute([
                'table' => 'products',
                'action' => 'select',
                'select' => '*,product_images(*)',
                'filters' => $filters,
                'mode' => 'many',
            ]);
            if (!empty($res['error'])) {
                jsonResponse(['error' => $res['error']['message']], 500);
            }
            jsonResponse($res['data'], 200);
        }

        if ($method === 'POST') {
            $body = readJsonBody();
            $res = QueryEngine::execute([
                'table' => 'products',
                'action' => 'insert',
                'payload' => [$body],
                'returning' => true,
            ]);
            if (!empty($res['error'])) {
                jsonResponse(['error' => $res['error']['message']], 400);
            }
            jsonResponse($res['data'][0] ?? null, 201);
        }

        if ($method === 'DELETE') {
            $id = trim((string) ($_GET['id'] ?? ''));
            if ($id === '') {
                jsonResponse(['error' => 'Product id is required'], 400);
            }
            $variantsRes = QueryEngine::execute([
                'table' => 'product_variants',
                'action' => 'select',
                'select' => 'id',
                'filters' => [['type' => 'eq', 'column' => 'product_id', 'value' => $id]],
            ]);
            $variantIds = array_values(array_filter(array_map(static fn($v) => $v['id'] ?? null, $variantsRes['data'] ?? [])));
            if (!empty($variantIds)) {
                QueryEngine::execute([
                    'table' => 'order_items',
                    'action' => 'delete',
                    'filters' => [['type' => 'in', 'column' => 'variant_id', 'value' => $variantIds]],
                ]);
            }
            QueryEngine::execute(['table' => 'order_items', 'action' => 'delete', 'filters' => [['type' => 'eq', 'column' => 'product_id', 'value' => $id]]]);
            QueryEngine::execute(['table' => 'product_variants', 'action' => 'delete', 'filters' => [['type' => 'eq', 'column' => 'product_id', 'value' => $id]]]);
            QueryEngine::execute(['table' => 'product_images', 'action' => 'delete', 'filters' => [['type' => 'eq', 'column' => 'product_id', 'value' => $id]]]);

            $delRes = QueryEngine::execute(['table' => 'products', 'action' => 'delete', 'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $id]]]);
            if (!empty($delRes['error'])) {
                $softRes = QueryEngine::execute([
                    'table' => 'products',
                    'action' => 'update',
                    'payload' => ['is_active' => false],
                    'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $id]],
                ]);
                if (!empty($softRes['error'])) {
                    jsonResponse(['error' => $softRes['error']['message']], 500);
                }
            }
            jsonResponse(['success' => true], 200);
        }
    }

    if (preg_match('#^/products/([^/]+)$#', $apiPath, $m) && $method === 'GET') {
        $slug = urldecode($m[1]);
        $res = QueryEngine::execute([
            'table' => 'products',
            'action' => 'select',
            'select' => '*,product_images(*),product_variants(*)',
            'filters' => [['type' => 'eq', 'column' => 'slug', 'value' => $slug]],
            'mode' => 'single',
        ]);
        if (!empty($res['error']) || empty($res['data'])) {
            jsonResponse(['error' => 'Product not found'], 404);
        }
        jsonResponse($res['data'], 200);
    }

    // ------------------------------------------------------------------
    // 10. GET|POST /api/categories
    // ------------------------------------------------------------------
    if ($apiPath === '/categories') {
        if ($method === 'GET') {
            $res = QueryEngine::execute([
                'table' => 'categories',
                'action' => 'select',
                'select' => '*',
                'filters' => [['type' => 'eq', 'column' => 'is_active', 'value' => true]],
                'orders' => [['column' => 'name', 'ascending' => true]],
            ]);
            if (!empty($res['error'])) {
                jsonResponse(['error' => $res['error']['message']], 500);
            }
            jsonResponse($res['data'], 200);
        }
        if ($method === 'POST') {
            $body = readJsonBody();
            $res = QueryEngine::execute([
                'table' => 'categories',
                'action' => 'insert',
                'payload' => [$body],
                'returning' => true,
            ]);
            if (!empty($res['error'])) {
                jsonResponse(['error' => $res['error']['message']], 400);
            }
            jsonResponse($res['data'][0] ?? null, 201);
        }
    }

    // ------------------------------------------------------------------
    // 11. GET|POST|DELETE /api/orders & PUT /api/orders/{id}
    // ------------------------------------------------------------------
    if ($apiPath === '/orders') {
        if ($method === 'GET') {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        if ($method === 'POST') {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        if ($method === 'DELETE') {
            $body = readJsonBody();
            $ids = $body['ids'] ?? null;
            if (!is_array($ids) || empty($ids)) {
                jsonResponse(['error' => 'Invalid or empty IDs list'], 400);
            }
            QueryEngine::execute(['table' => 'payments', 'action' => 'delete', 'filters' => [['type' => 'in', 'column' => 'order_id', 'value' => $ids]]]);
            QueryEngine::execute(['table' => 'order_items', 'action' => 'delete', 'filters' => [['type' => 'in', 'column' => 'order_id', 'value' => $ids]]]);
            $res = QueryEngine::execute(['table' => 'orders', 'action' => 'delete', 'filters' => [['type' => 'in', 'column' => 'id', 'value' => $ids]]]);
            if (!empty($res['error'])) {
                jsonResponse(['error' => $res['error']['message']], 500);
            }
            jsonResponse(['success' => true, 'deletedCount' => count($ids)], 200);
        }
    }

    if (preg_match('#^/orders/([^/]+)$#', $apiPath, $m) && $method === 'PUT') {
        $id = urldecode($m[1]);
        $body = readJsonBody();
        $res = QueryEngine::execute([
            'table' => 'orders',
            'action' => 'update',
            'payload' => ['status' => $body['status'] ?? 'pending'],
            'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $id]],
            'returning' => true,
        ]);
        if (!empty($res['error'])) {
            jsonResponse(['error' => $res['error']['message']], 400);
        }
        jsonResponse($res['data'][0] ?? null, 200);
    }

    // ------------------------------------------------------------------
    // 12. POST /api/initiate-payment
    // ------------------------------------------------------------------
    if ($apiPath === '/initiate-payment' && $method === 'POST') {
        $body = readJsonBody();
        $amount = $body['amount'] ?? null;
        if (!$amount) {
            jsonResponse(['error' => 'Amount is required'], 400);
        }
        $productinfo = $body['productinfo'] ?? '';
        $firstname = $body['firstname'] ?? '';
        $email = $body['email'] ?? '';
        $phone = $body['phone'] ?? '';
        $reqTxnId = $body['txnid'] ?? null;
        $orderIdToUse = $body['orderId'] ?? null;

        $upiRec = QueryEngine::execute([
            'table' => 'settings',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'upi_settings']],
            'mode' => 'maybeSingle',
        ]);
        $globalRec = QueryEngine::execute([
            'table' => 'settings',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'global_settings']],
            'mode' => 'maybeSingle',
        ]);

        $upiSettings = $upiRec['data']['value'] ?? [];
        $globalPayment = $globalRec['data']['value']['payment'] ?? [];

        $fallbackUpi = defined('DEFAULT_UPI_ID') ? DEFAULT_UPI_ID : '03400C123L@mairtel';
        $fallbackStore = defined('DEFAULT_STORE_NAME') ? DEFAULT_STORE_NAME : 'Flpkart';

        $defaultUpi = trim((string) ($globalPayment['upi'] ?? $upiSettings['upi'] ?? $globalPayment['merchantUpiId'] ?? $fallbackUpi));
        $phonepeUpi = trim((string) ($globalPayment['upi2'] ?? $upiSettings['upi2'] ?? $defaultUpi));
        $paytmUpi = trim((string) ($globalPayment['upi3'] ?? $upiSettings['upi3'] ?? $defaultUpi));
        $storeName = trim((string) ($globalPayment['payeeName'] ?? $fallbackStore));

        if ($orderIdToUse) {
            $existingOrder = QueryEngine::execute([
                'table' => 'orders',
                'action' => 'select',
                'select' => 'id',
                'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $orderIdToUse]],
                'mode' => 'maybeSingle',
            ]);
            if (empty($existingOrder['data'])) {
                $orderIdToUse = null;
            }
        }

        if (!$orderIdToUse) {
            $newOrderRes = QueryEngine::execute([
                'table' => 'orders',
                'action' => 'insert',
                'payload' => [[
                    'total_amount' => (float) $amount,
                    'discount_amount' => 0,
                    'shipping_charge' => 0,
                    'status' => 'draft',
                ]],
                'returning' => true,
                'mode' => 'single',
            ]);
            if (!empty($newOrderRes['error'])) {
                jsonResponse(['success' => false, 'error' => $newOrderRes['error']['message']], 500);
            }
            $orderIdToUse = $newOrderRes['data']['id'];
        }

        $txnid = $reqTxnId ?: ('TXN' . (int) round(microtime(true) * 1000) . random_int(1000, 9999));

        $existingPayment = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'select',
            'select' => 'id',
            'filters' => [['type' => 'eq', 'column' => 'transaction_id', 'value' => $txnid]],
            'mode' => 'maybeSingle',
        ]);

        if (empty($existingPayment['data'])) {
            $payInsert = QueryEngine::execute([
                'table' => 'payments',
                'action' => 'insert',
                'payload' => [[
                    'order_id' => $orderIdToUse,
                    'transaction_id' => $txnid,
                    'amount' => (float) $amount,
                    'status' => 'pending',
                    'method' => 'UPI',
                    'raw_response' => [
                        'customer_name' => $firstname,
                        'customer_email' => $email,
                        'customer_phone' => $phone,
                        'product_info' => $productinfo,
                    ],
                ]],
            ]);
            if (!empty($payInsert['error'])) {
                jsonResponse(['success' => false, 'error' => $payInsert['error']['message']], 500);
            }
        }

        $orderAmt = number_format((float) $amount, 2, '.', '');
        $randomOrderId = (string) random_int(1000000000, 9999999999);
        $orderNote = 'Paying To Flpkart ORDER' . $randomOrderId;
        $encName = rawurlencode($storeName ?: 'Flpkart');
        $encNote = rawurlencode($orderNote);

        $phonepePayload = [
            'p2pPaymentCheckoutParams' => [
                'checkoutType' => 'COLLECT',
                'initialAmount' => (int) round(((float) $amount) * 100),
                'note' => [
                    'type' => 'text',
                    'message' => $orderNote,
                ],
                'supportedInstruments' => -1,
            ],
            'contact' => [
                'type' => 'EXTERNAL_MERCHANT',
                'name' => $storeName ?: 'Flpkart',
                'vpa' => $phonepeUpi ?: $defaultUpi,
            ],
        ];
        $phonepeBase64 = base64_encode((string) json_encode($phonepePayload, JSON_UNESCAPED_SLASHES));
        $phonepeIntent = 'phonepe://native?data=' . rawurlencode($phonepeBase64) . '&id=p2ppayment';
        $paytmIntent = 'paytmmp://cash_wallet?pa=' . ($paytmUpi ?: $defaultUpi) . '&pn=' . $encName . '&am=' . $orderAmt . '&cu=INR&tn=' . $encNote . '&featuretype=money_transfer';
        $upiUrl = 'upi://pay?pa=' . $defaultUpi . '&pn=' . $encName . '&am=' . $orderAmt . '&cu=INR&tn=' . $encNote . '&tr=' . $randomOrderId;
        $gpayIntent = 'tez://upi/pay?pa=' . $defaultUpi . '&pn=' . $encName . '&am=' . $orderAmt . '&cu=INR&tn=' . $encNote . '&tr=' . $randomOrderId;
        $qrCodeUrl = 'https://api.qrserver.com/v1/create-qr-code/?data=' . rawurlencode($upiUrl) . '&size=300x300';

        jsonResponse([
            'success' => true,
            'txnid' => $txnid,
            'amount' => (float) $amount,
            'upiUrl' => $upiUrl,
            'qrCodeUrl' => $qrCodeUrl,
            'paytmIntent' => $paytmIntent,
            'phonepeIntent' => $phonepeIntent,
            'gpayIntent' => $gpayIntent,
            'merchantName' => $storeName ?: 'Flpkart',
            'upiId' => $defaultUpi,
            'phonepeUpi' => $phonepeUpi,
            'paytmUpi' => $paytmUpi,
        ], 200);
    }

    // ------------------------------------------------------------------
    // 13. POST /api/payments/intent
    // ------------------------------------------------------------------
    if ($apiPath === '/payments/intent' && $method === 'POST') {
        $body = readJsonBody();
        $orderId = $body['orderId'] ?? null;
        $amount = $body['amount'] ?? null;
        if (!$orderId || !$amount) {
            jsonResponse(['error' => 'Order ID and amount are required'], 400);
        }

        $existingOrder = QueryEngine::execute([
            'table' => 'orders',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $orderId]],
            'mode' => 'maybeSingle',
        ]);
        if (empty($existingOrder['data'])) {
            QueryEngine::execute([
                'table' => 'orders',
                'action' => 'insert',
                'payload' => [[
                    'id' => $orderId,
                    'total_amount' => (float) $amount,
                    'status' => 'draft',
                    'created_at' => isoNow(),
                ]],
            ]);
        }

        $transactionId = 'TXN' . (int) round(microtime(true) * 1000) . random_int(1000, 9999);
        $payRes = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'insert',
            'payload' => [[
                'order_id' => $orderId,
                'transaction_id' => $transactionId,
                'amount' => (float) $amount,
                'status' => 'pending',
                'method' => 'UPI',
            ]],
        ]);
        if (!empty($payRes['error'])) {
            jsonResponse(['error' => 'Failed to create payment intent'], 500);
        }

        $upiRec = QueryEngine::execute([
            'table' => 'settings',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'upi_settings']],
            'mode' => 'maybeSingle',
        ]);
        $globalRec = QueryEngine::execute([
            'table' => 'settings',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'global_settings']],
            'mode' => 'maybeSingle',
        ]);

        $upiSettings = $upiRec['data']['value'] ?? [];
        $globalPayment = $globalRec['data']['value']['payment'] ?? [];
        $activeMethod = $globalPayment['activeMethod'] ?? 'upi_intent';
        $defaultUpi = trim((string) ($globalPayment['upi'] ?? $upiSettings['upi'] ?? $globalPayment['merchantUpiId'] ?? (defined('DEFAULT_UPI_ID') ? DEFAULT_UPI_ID : '03400C123L@mairtel')));
        $storeName = trim((string) ($globalPayment['payeeName'] ?? (defined('DEFAULT_STORE_NAME') ? DEFAULT_STORE_NAME : 'Flpkart')));
        $razorpayKeyId = $globalPayment['razorpayKeyId'] ?? '';

        $orderAmt = number_format((float) $amount, 2, '.', '');
        $tn = 'Paying To Flpkart ORDER' . $orderId;
        $upiUrl = 'upi://pay?pa=' . $defaultUpi . '&pn=' . rawurlencode($storeName) . '&am=' . $orderAmt . '&cu=INR&tr=' . $transactionId . '&tn=' . rawurlencode($tn);
        $qrCodeUrl = 'https://api.qrserver.com/v1/create-qr-code/?data=' . rawurlencode($upiUrl) . '&size=300x300';

        jsonResponse([
            'success' => true,
            'transactionId' => $transactionId,
            'upiUrl' => $upiUrl,
            'qrCode' => $qrCodeUrl,
            'mode' => $activeMethod,
            'razorpayKeyId' => $razorpayKeyId,
            'message' => 'Payment intent created successfully.',
            'merchantUpiId' => $defaultUpi,
            'payeeName' => $storeName,
        ], 200);
    }

    // ------------------------------------------------------------------
    // 14. POST /api/payments/open-upi
    // ------------------------------------------------------------------
    if ($apiPath === '/payments/open-upi' && $method === 'POST') {
        $body = readJsonBody();
        $txnid = $body['txnid'] ?? null;
        $app = $body['app'] ?? 'unknown';
        if (!$txnid) {
            jsonResponse(['error' => 'Transaction ID is required'], 400);
        }

        $payRec = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'select',
            'select' => 'order_id',
            'filters' => [['type' => 'eq', 'column' => 'transaction_id', 'value' => $txnid]],
            'mode' => 'maybeSingle',
        ]);
        if (!empty($payRec['error'])) {
            jsonResponse(['success' => false, 'error' => $payRec['error']['message']], 500);
        }

        $updRes = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'update',
            'payload' => [
                'status' => 'processing',
                'raw_response' => [
                    'utr' => 'Pending UPI App Payment',
                    'upi_app_opened' => $app,
                    'opened_at' => isoNow(),
                ],
            ],
            'filters' => [['type' => 'eq', 'column' => 'transaction_id', 'value' => $txnid]],
        ]);
        if (!empty($updRes['error'])) {
            jsonResponse(['success' => false, 'error' => $updRes['error']['message']], 500);
        }

        if (!empty($payRec['data']['order_id'])) {
            QueryEngine::execute([
                'table' => 'orders',
                'action' => 'update',
                'payload' => ['status' => 'pending'],
                'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $payRec['data']['order_id']]],
            ]);
        }

        jsonResponse(['success' => true], 200);
    }

    // ------------------------------------------------------------------
    // 15. POST /api/payments/verify
    // ------------------------------------------------------------------
    if ($apiPath === '/payments/verify' && $method === 'POST') {
        $body = readJsonBody();
        $transactionId = $body['transactionId'] ?? null;
        $utr = $body['utr'] ?? null;
        if (!$transactionId || !$utr) {
            jsonResponse(['error' => 'Transaction ID and UTR are required'], 400);
        }

        $payRes = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'transaction_id', 'value' => $transactionId]],
            'mode' => 'single',
        ]);
        if (!empty($payRes['error']) || empty($payRes['data'])) {
            jsonResponse(['error' => 'Payment record not found'], 404);
        }
        $payment = $payRes['data'];
        if (($payment['status'] ?? '') === 'success' || ($payment['status'] ?? '') === 'processing') {
            jsonResponse(['error' => 'Payment already submitted or verified'], 400);
        }

        $dupRes = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'select',
            'select' => 'id',
            'filters' => [['type' => 'contains', 'column' => 'raw_response', 'value' => ['utr' => $utr]]],
            'mode' => 'maybeSingle',
        ]);
        if (!empty($dupRes['data'])) {
            jsonResponse(['error' => 'This UTR has already been used.'], 400);
        }

        $updRes = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'update',
            'payload' => [
                'status' => 'processing',
                'raw_response' => ['utr' => $utr],
            ],
            'filters' => [['type' => 'eq', 'column' => 'transaction_id', 'value' => $transactionId]],
        ]);
        if (!empty($updRes['error'])) {
            jsonResponse(['error' => $updRes['error']['message']], 500);
        }

        if (!empty($payment['order_id'])) {
            QueryEngine::execute([
                'table' => 'orders',
                'action' => 'update',
                'payload' => ['status' => 'pending'],
                'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $payment['order_id']]],
            ]);
        }

        jsonResponse(['success' => true, 'message' => 'Payment verified successfully.'], 200);
    }

    // ------------------------------------------------------------------
    // 16. POST /api/payments/webhook
    // ------------------------------------------------------------------
    if ($apiPath === '/payments/webhook' && $method === 'POST') {
        $payload = readJsonBody();
        $text = (string) ($payload['text'] ?? $payload['message'] ?? $payload['body'] ?? $payload['content'] ?? '');
        $sender = (string) ($payload['from'] ?? $payload['sender'] ?? '');

        if ($text === '') {
            jsonResponse(['error' => 'Message body is required'], 400);
        }

        $parsedAmount = null;
        if (preg_match('/(?:Rs\.?|INR|credited\s+with|received\s+)\s*([0-9]+(?:\.[0-9]+)?)/i', $text, $am)) {
            $parsedAmount = (float) $am[1];
        }
        $parsedUtr = null;
        if (preg_match('/\b([0-9]{12})\b/', $text, $um)) {
            $parsedUtr = $um[1];
        }

        if ($parsedAmount === null) {
            jsonResponse(['error' => 'Could not parse amount from SMS body'], 400);
        }

        $matchedPayment = null;
        if ($parsedUtr !== null) {
            $resA = QueryEngine::execute([
                'table' => 'payments',
                'action' => 'select',
                'select' => '*',
                'filters' => [['type' => 'or', 'column' => '', 'value' => null, 'expr' => 'status.eq.pending,status.eq.processing']],
            ]);
            foreach ($resA['data'] ?? [] as $p) {
                $userUtr = trim((string) ($p['raw_response']['utr'] ?? ''));
                $matchUtr = ($userUtr === trim($parsedUtr));
                $matchAmount = abs((float) $p['amount'] - $parsedAmount) < 0.05;
                if ($matchUtr || ($matchAmount && $userUtr === '')) {
                    $matchedPayment = $p;
                    break;
                }
            }
        }

        if (!$matchedPayment) {
            $resB = QueryEngine::execute([
                'table' => 'payments',
                'action' => 'select',
                'select' => '*',
                'filters' => [['type' => 'eq', 'column' => 'status', 'value' => 'pending']],
                'orders' => [['column' => 'created_at', 'ascending' => false]],
            ]);
            foreach ($resB['data'] ?? [] as $p) {
                if (abs((float) $p['amount'] - $parsedAmount) < 0.05) {
                    $matchedPayment = $p;
                    break;
                }
            }
        }

        if (!$matchedPayment) {
            jsonResponse([
                'success' => false,
                'message' => "No pending payment matches amount ₹{$parsedAmount}. Saved for manual reconciliation.",
            ], 200);
        }

        $finalUtr = $parsedUtr ?: ($matchedPayment['raw_response']['utr'] ?? ('AUTO_' . time()));
        $existingRaw = is_array($matchedPayment['raw_response'] ?? null) ? $matchedPayment['raw_response'] : [];
        $updRes = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'update',
            'payload' => [
                'status' => 'success',
                'raw_response' => array_merge($existingRaw, [
                    'utr' => $finalUtr,
                    'verified_at' => isoNow(),
                    'verification_method' => 'SMS_WEBHOOK',
                    'raw_sms' => $text,
                    'sender' => $sender,
                ]),
            ],
            'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $matchedPayment['id']]],
        ]);
        if (!empty($updRes['error'])) {
            jsonResponse(['success' => false, 'error' => $updRes['error']['message']], 500);
        }

        if (!empty($matchedPayment['order_id'])) {
            QueryEngine::execute([
                'table' => 'orders',
                'action' => 'update',
                'payload' => ['status' => 'paid'],
                'filters' => [['type' => 'eq', 'column' => 'id', 'value' => $matchedPayment['order_id']]],
            ]);
        }

        jsonResponse([
            'success' => true,
            'message' => 'Transaction auto-verified successfully.',
            'transactionId' => $matchedPayment['transaction_id'],
            'amount' => $parsedAmount,
            'utr' => $finalUtr,
        ], 200);
    }

    // ------------------------------------------------------------------
    // 17. POST /api/verify-payment
    // ------------------------------------------------------------------
    if ($apiPath === '/verify-payment' && $method === 'POST') {
        $body = readJsonBody();
        $txnid = $body['txnid'] ?? null;
        if (!$txnid) {
            jsonResponse(['error' => 'Transaction ID is required'], 400);
        }

        $res = QueryEngine::execute([
            'table' => 'payments',
            'action' => 'select',
            'select' => '*',
            'filters' => [['type' => 'eq', 'column' => 'transaction_id', 'value' => $txnid]],
            'mode' => 'maybeSingle',
        ]);

        if (!empty($res['error']) || empty($res['data'])) {
            jsonResponse(['success' => true, 'status' => 'pending'], 200);
        }

        $payment = $res['data'];
        $status = $payment['status'] ?? 'pending';
        $responseStatus = 'pending';
        if ($status === 'success') {
            $responseStatus = 'success';
        } elseif ($status === 'failed') {
            $responseStatus = 'failure';
        } elseif ($status === 'processing') {
            $responseStatus = 'processing';
        }

        jsonResponse([
            'success' => true,
            'status' => $responseStatus,
            'utr' => $payment['raw_response']['utr'] ?? '',
        ], 200);
    }

    // ------------------------------------------------------------------
    // 18. GET|POST /api/settings
    // ------------------------------------------------------------------
    if ($apiPath === '/settings') {
        if ($method === 'GET') {
            $globalRes = QueryEngine::execute(['table' => 'settings', 'action' => 'select', 'select' => '*', 'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'global_settings']], 'mode' => 'maybeSingle']);
            $upiRes = QueryEngine::execute(['table' => 'settings', 'action' => 'select', 'select' => '*', 'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'upi_settings']], 'mode' => 'maybeSingle']);
            $merchantRes = QueryEngine::execute(['table' => 'settings', 'action' => 'select', 'select' => '*', 'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'merchant_upi']], 'mode' => 'maybeSingle']);
            $pixelRes = QueryEngine::execute(['table' => 'settings', 'action' => 'select', 'select' => '*', 'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'pixel_settings']], 'mode' => 'maybeSingle']);

            if (!empty($globalRes['error'])) {
                jsonResponse(['success' => false, 'error' => $globalRes['error']['message']], 500);
            }

            jsonResponse([
                'success' => true,
                'global_settings' => $globalRes['data']['value'] ?? null,
                'upi_settings' => $upiRes['data']['value'] ?? null,
                'merchant_upi' => $merchantRes['data']['value'] ?? null,
                'pixel_settings' => $pixelRes['data']['value'] ?? null,
            ], 200);
        }

        if ($method === 'POST') {
            $body = readJsonBody();
            $settings = $body['settings'] ?? null;
            if (!is_array($settings)) {
                jsonResponse(['success' => false, 'error' => 'Settings payload is required'], 400);
            }

            $now = isoNow();
            $payment = is_array($settings['payment'] ?? null) ? $settings['payment'] : [];
            $defaultUpi = trim((string) ($payment['upi'] ?? $payment['merchantUpiId'] ?? (defined('DEFAULT_UPI_ID') ? DEFAULT_UPI_ID : '03400C123L@mairtel')));
            $upi2 = trim((string) ($payment['upi2'] ?? $defaultUpi));
            $upi3 = trim((string) ($payment['upi3'] ?? $defaultUpi));
            $payeeName = trim((string) ($payment['payeeName'] ?? (defined('DEFAULT_STORE_NAME') ? DEFAULT_STORE_NAME : 'Flpkart')));
            $mccCode = trim((string) ($payment['mccCode'] ?? '4722'));

            $normalizedSettings = $settings;
            $normalizedSettings['payment'] = array_merge($payment, [
                'upi' => $defaultUpi,
                'upi2' => $upi2,
                'upi3' => $upi3,
                'payeeName' => $payeeName,
                'mccCode' => $mccCode,
            ]);

            $upiSettingsValue = [
                'upi' => $defaultUpi,
                'upi2' => $upi2,
                'upi3' => $upi3,
                'Gpay' => true,
                'Phonepe' => true,
                'Paytm' => true,
                'Bhim' => true,
                'WPay' => true,
            ];

            $merchantUpiValue = [
                'mode' => 'manual',
                'upi_id' => $defaultUpi,
                'merchant_code' => $mccCode,
                'merchant_name' => $payeeName,
            ];

            $r1 = QueryEngine::execute(['table' => 'settings', 'action' => 'upsert', 'onConflict' => 'key', 'payload' => ['key' => 'global_settings', 'value' => $normalizedSettings, 'updated_at' => $now]]);
            $r2 = QueryEngine::execute(['table' => 'settings', 'action' => 'upsert', 'onConflict' => 'key', 'payload' => ['key' => 'upi_settings', 'value' => $upiSettingsValue, 'updated_at' => $now]]);
            $r3 = QueryEngine::execute(['table' => 'settings', 'action' => 'upsert', 'onConflict' => 'key', 'payload' => ['key' => 'merchant_upi', 'value' => $merchantUpiValue, 'updated_at' => $now]]);

            foreach ([$r1, $r2, $r3] as $r) {
                if (!empty($r['error'])) {
                    jsonResponse(['success' => false, 'error' => $r['error']['message']], 500);
                }
            }

            jsonResponse([
                'success' => true,
                'message' => 'Payment and global configuration successfully updated.',
                'global_settings' => $normalizedSettings,
                'upi_settings' => $upiSettingsValue,
                'merchant_upi' => $merchantUpiValue,
            ], 200);
        }
    }

    // ------------------------------------------------------------------
    // 19. GET|POST /api/upichange
    // ------------------------------------------------------------------
    if ($apiPath === '/upichange') {
        if ($method === 'GET') {
            $upiRes = QueryEngine::execute(['table' => 'settings', 'action' => 'select', 'select' => '*', 'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'upi_settings']], 'mode' => 'maybeSingle']);
            $pixelRes = QueryEngine::execute(['table' => 'settings', 'action' => 'select', 'select' => '*', 'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'pixel_settings']], 'mode' => 'maybeSingle']);
            $cntRes = QueryEngine::execute(['table' => 'orders', 'action' => 'select', 'select' => '*', 'selectOptions' => ['count' => 'exact', 'head' => true]]);

            $upi = $upiRes['data']['value'] ?? [
                'upi' => defined('DEFAULT_UPI_ID') ? DEFAULT_UPI_ID : '03400C123L@mairtel',
                'upi2' => defined('DEFAULT_UPI_ID') ? DEFAULT_UPI_ID : '03400C123L@mairtel',
                'upi3' => defined('DEFAULT_UPI_ID') ? DEFAULT_UPI_ID : '03400C123L@mairtel',
                'Gpay' => true,
                'Phonepe' => true,
                'Paytm' => true,
                'Bhim' => true,
                'WPay' => true,
            ];
            $count = (int) ($cntRes['count'] ?? 0);
            $pixelId = $pixelRes['data']['value'] ?? [
                'FacebookPixel' => '',
                'domainVerification' => '',
                'order' => $count,
            ];

            jsonResponse([
                'upi' => [
                    'upi' => $upi['upi'] ?? '',
                    'upi2' => $upi['upi2'] ?? '',
                    'upi3' => $upi['upi3'] ?? '',
                    'Gpay' => $upi['Gpay'] ?? true,
                    'Phonepe' => $upi['Phonepe'] ?? true,
                    'Paytm' => $upi['Paytm'] ?? true,
                    'Bhim' => $upi['Bhim'] ?? true,
                    'WPay' => $upi['WPay'] ?? true,
                ],
                'pixelId' => [
                    'FacebookPixel' => $pixelId['FacebookPixel'] ?? '',
                    'domainVerification' => $pixelId['domainVerification'] ?? '',
                    'order' => $count,
                ],
            ], 200);
        }

        if ($method === 'POST') {
            $body = readJsonBody();
            $res = QueryEngine::execute([
                'table' => 'settings',
                'action' => 'upsert',
                'onConflict' => 'key',
                'payload' => [
                    'key' => 'upi_settings',
                    'value' => [
                        'upi' => $body['upi'] ?? '',
                        'upi2' => $body['upi2'] ?? '',
                        'upi3' => $body['upi3'] ?? '',
                        'Gpay' => !empty($body['Gpay']),
                        'Phonepe' => !empty($body['Phonepe']),
                        'Paytm' => !empty($body['Paytm']),
                        'Bhim' => !empty($body['Bhim']),
                        'WPay' => !empty($body['WPay']),
                    ],
                    'updated_at' => isoNow(),
                ],
            ]);
            if (!empty($res['error'])) {
                jsonResponse(['status' => 0, 'error' => $res['error']['message']], 500);
            }
            jsonResponse(['status' => 1], 200);
        }
    }

    // ------------------------------------------------------------------
    // 20. POST /api/facebookPixel
    // ------------------------------------------------------------------
    if ($apiPath === '/facebookPixel' && $method === 'POST') {
        $body = readJsonBody();
        $res = QueryEngine::execute([
            'table' => 'settings',
            'action' => 'upsert',
            'onConflict' => 'key',
            'payload' => [
                'key' => 'pixel_settings',
                'value' => [
                    'FacebookPixel' => $body['pixelId'] ?? $body['FacebookPixel'] ?? '',
                    'domainVerification' => $body['domainVerification'] ?? '',
                    'order' => 0,
                ],
                'updated_at' => isoNow(),
            ],
        ]);
        if (!empty($res['error'])) {
            jsonResponse(['status' => 0, 'error' => $res['error']['message']], 500);
        }
        jsonResponse(['status' => 1], 200);
    }

    // ------------------------------------------------------------------
    // 21. POST /api/send-otp
    // ------------------------------------------------------------------
    if ($apiPath === '/send-otp' && $method === 'POST') {
        $body = readJsonBody();
        $phone = trim((string) ($body['phone'] ?? ''));
        if (strlen($phone) !== 10) {
            jsonResponse(['error' => 'Invalid 10-digit phone number'], 400);
        }

        $otp = (string) random_int(100000, 999999);
        $smsMessage = "LOGIN to your Flpkart account using OTP {$otp}. DO NOT SHARE this code with anyone, including delivery agents. #{$otp}";
        $sentViaSms = false;
        $gatewayResponse = null;

        $settingsRes = QueryEngine::execute([
            'table' => 'settings',
            'action' => 'select',
            'select' => 'value',
            'filters' => [['type' => 'eq', 'column' => 'key', 'value' => 'global_settings']],
            'mode' => 'maybeSingle',
        ]);
        $settings = $settingsRes['data']['value'] ?? [];
        $fast2smsKey = (string) ($settings['sms']['fast2sms_key'] ?? (defined('FAST2SMS_API_KEY') ? FAST2SMS_API_KEY : ''));
        $twoFactorKey = (string) ($settings['sms']['two_factor_key'] ?? (defined('TWO_FACTOR_API_KEY') ? TWO_FACTOR_API_KEY : ''));

        if (function_exists('curl_init')) {
            if ($fast2smsKey !== '' && !$sentViaSms) {
                $urlA = 'https://www.fast2sms.com/dev/bulkV2?authorization=' . rawurlencode($fast2smsKey) . '&route=otp&variables_values=' . rawurlencode($otp) . '&numbers=' . rawurlencode($phone);
                $ch = curl_init($urlA);
                curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6]);
                $respA = curl_exec($ch);
                curl_close($ch);
                $dataA = is_string($respA) ? json_decode($respA, true) : null;
                if (is_array($dataA) && (($dataA['return'] ?? false) === true || ($dataA['status_code'] ?? 0) === 200)) {
                    $sentViaSms = true;
                    $gatewayResponse = $dataA;
                } else {
                    $urlB = 'https://www.fast2sms.com/dev/bulkV2?authorization=' . rawurlencode($fast2smsKey) . '&message=' . rawurlencode($smsMessage) . '&language=english&route=q&numbers=' . rawurlencode($phone);
                    $ch2 = curl_init($urlB);
                    curl_setopt_array($ch2, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6]);
                    $respB = curl_exec($ch2);
                    curl_close($ch2);
                    $dataB = is_string($respB) ? json_decode($respB, true) : null;
                    if (is_array($dataB) && (($dataB['return'] ?? false) === true || ($dataB['status_code'] ?? 0) === 200)) {
                        $sentViaSms = true;
                        $gatewayResponse = $dataB;
                    }
                }
            }

            if ($twoFactorKey !== '' && !$sentViaSms) {
                foreach ([
                    "https://2factor.in/API/V1/{$twoFactorKey}/SMS/{$phone}/{$otp}",
                    "https://2factor.in/API/V1/{$twoFactorKey}/SMS/{$phone}/{$otp}/OTP1",
                ] as $tfUrl) {
                    $ch = curl_init($tfUrl);
                    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6]);
                    $resp = curl_exec($ch);
                    curl_close($ch);
                    $tfData = is_string($resp) ? json_decode($resp, true) : null;
                    if (is_array($tfData) && ($tfData['Status'] ?? '') === 'Success') {
                        $sentViaSms = true;
                        $gatewayResponse = $tfData;
                        break;
                    }
                }
                if (!$sentViaSms) {
                    $ch = curl_init("https://2factor.in/API/V1/{$twoFactorKey}/ADDON_SERVICES/SEND/TSMS");
                    curl_setopt_array($ch, [
                        CURLOPT_RETURNTRANSFER => true,
                        CURLOPT_POST => true,
                        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                        CURLOPT_POSTFIELDS => json_encode(['From' => 'FLPKRT', 'To' => $phone, 'Msg' => $smsMessage]),
                        CURLOPT_TIMEOUT => 6,
                    ]);
                    $resp = curl_exec($ch);
                    curl_close($ch);
                    $tsmsData = is_string($resp) ? json_decode($resp, true) : null;
                    if (is_array($tsmsData) && ($tsmsData['Status'] ?? '') === 'Success') {
                        $sentViaSms = true;
                        $gatewayResponse = $tsmsData;
                    }
                }
            }
        }

        QueryEngine::execute([
            'table' => 'otp_logs',
            'action' => 'insert',
            'payload' => [[
                'phone' => $phone,
                'otp' => $otp,
                'message' => $smsMessage,
                'sent_via_sms' => $sentViaSms,
                'gateway_response' => $gatewayResponse,
                'created_at' => isoNow(),
            ]],
        ]);

        jsonResponse([
            'success' => true,
            'otp' => $otp,
            'phone' => $phone,
            'sentViaSms' => $sentViaSms,
            'smsMessage' => $smsMessage,
            'message' => $sentViaSms
                ? 'OTP SMS sent successfully to mobile number'
                : 'OTP generated. Please configure Fast2SMS/2Factor API key in Admin Settings for SMS delivery.',
        ], 200);
    }

    jsonResponse(['error' => 'API endpoint not found: ' . $apiPath], 404);
} catch (Throwable $e) {
    jsonResponse(['error' => APP_DEBUG ? $e->getMessage() : 'Internal server error'], 500);
}
