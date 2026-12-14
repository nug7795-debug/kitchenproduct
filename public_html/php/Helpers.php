<?php

declare(strict_types=1);

function ensureDir(string $dir): void
{
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
}

function jsonResponse($data, int $status = 200, array $extraHeaders = []): void
{
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store, no-cache, must-revalidate');
        header('X-Content-Type-Options: nosniff');
        foreach ($extraHeaders as $k => $v) {
            header("$k: $v");
        }
    }
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function uuidV4(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
}

function isoNow(): string
{
    return gmdate('Y-m-d\TH:i:s\Z');
}

function proxyStorageUrl(?string $url): string
{
    if (!$url || !is_string($url)) {
        return '';
    }
    $trimmed = trim($url);
    if ($trimmed === '') {
        return '';
    }
    if (strpos($trimmed, '/') === 0) {
        return $trimmed;
    }

    $allowedHosts = ['rcsqcbrdfqgxqhnyqtoa.supabase.co'];
    $legacyUrl = defined('LEGACY_SUPABASE_URL') ? LEGACY_SUPABASE_URL : '';
    if ($legacyUrl) {
        $parsedLegacy = parse_url($legacyUrl);
        if (!empty($parsedLegacy['host']) && !in_array($parsedLegacy['host'], $allowedHosts, true)) {
            $allowedHosts[] = $parsedLegacy['host'];
        }
    }

    $parsed = parse_url($trimmed);
    if ($parsed && !empty($parsed['host']) && in_array($parsed['host'], $allowedHosts, true)) {
        $path = $parsed['path'] ?? '';
        $prefix = '/storage/v1/object/public/';
        if (strpos($path, $prefix) === 0) {
            $rest = ltrim(substr($path, strlen($prefix)), '/');
            if ($rest !== '') {
                $query = !empty($parsed['query']) ? ('?' . $parsed['query']) : '';
                return '/api/storage/' . $rest . $query;
            }
        }
    }

    return $trimmed;
}

function normalizeProductMedia(array $product): array
{
    if (isset($product['image']) && is_string($product['image'])) {
        $product['image'] = proxyStorageUrl($product['image']);
    }
    if (isset($product['imageUrl']) && is_string($product['imageUrl'])) {
        $product['imageUrl'] = proxyStorageUrl($product['imageUrl']);
    }
    if (isset($product['product_images']) && is_array($product['product_images'])) {
        foreach ($product['product_images'] as $idx => $img) {
            if (is_array($img) && isset($img['image_url'])) {
                $product['product_images'][$idx]['image_url'] = proxyStorageUrl((string) $img['image_url']);
            }
        }
    }
    if (isset($product['images']) && is_array($product['images'])) {
        foreach ($product['images'] as $idx => $img) {
            if (is_string($img)) {
                $product['images'][$idx] = proxyStorageUrl($img);
            }
        }
    }
    return $product;
}

function applyDynamicBadges(array $productsList, $badgesConfig): array
{
    if (is_array($badgesConfig) && array_key_exists('enableDynamicBadges', $badgesConfig) && $badgesConfig['enableDynamicBadges'] === false) {
        return $productsList;
    }

    $trendingCount = (int) ($badgesConfig['trendingCount'] ?? 15);
    $newArrivalCount = (int) ($badgesConfig['newArrivalCount'] ?? 5);
    $bestSellerCount = (int) ($badgesConfig['bestSellerCount'] ?? 5);

    $resetList = array_map(static function (array $p): array {
        $p['is_trending'] = false;
        $p['is_new_arrival'] = false;
        $p['is_best_seller'] = false;
        return $p;
    }, $productsList);

    $sortedByPrice = $resetList;
    usort($sortedByPrice, static function (array $a, array $b): int {
        $priceA = (float) ($a['price'] ?? $a['sale_price'] ?? 0);
        $priceB = (float) ($b['price'] ?? $b['sale_price'] ?? 0);
        return $priceB <=> $priceA;
    });

    $trendingIds = [];
    foreach (array_slice($sortedByPrice, 0, max(0, $trendingCount)) as $item) {
        $trendingIds[(string) $item['id']] = true;
    }

    $remaining = array_slice($sortedByPrice, max(0, $trendingCount));

    $newArrivalIds = [];
    foreach (array_slice($remaining, 0, max(0, $newArrivalCount)) as $item) {
        $newArrivalIds[(string) $item['id']] = true;
    }

    $bestSellerIds = [];
    foreach (array_slice($remaining, max(0, $newArrivalCount), max(0, $bestSellerCount)) as $item) {
        $bestSellerIds[(string) $item['id']] = true;
    }

    return array_map(static function (array $p) use ($trendingIds, $newArrivalIds, $bestSellerIds): array {
        $pid = (string) ($p['id'] ?? '');
        if (isset($trendingIds[$pid])) {
            $p['is_trending'] = true;
        } elseif (isset($newArrivalIds[$pid])) {
            $p['is_new_arrival'] = true;
        } elseif (isset($bestSellerIds[$pid])) {
            $p['is_best_seller'] = true;
        }
        return $p;
    }, $resetList);
}
