<?php

declare(strict_types=1);

class BotProtection
{
    private const ALLOWED_CRAWLER_RE = '/\b(googlebot|adsbot-google|mediapartners-google|google-inspectiontool|bingbot|duckduckbot|applebot|facebookexternalhit|facebot|twitterbot|whatsapp|linkedinbot|telegrambot|slackbot)\b/i';
    private const MALICIOUS_UA_RE = '/\b(sqlmap|nikto|nmap|masscan|nuclei|zgrab|gobuster|dirbuster|dirb|wfuzz|ffuf|wpscan|acunetix|nessus|openvas|havij|commix|burpsuite|hydra|medusa|httrack|webcopier|teleport|offline explorer|sitesucker|scrapy|python-requests|aiohttp|libwww-perl)\b/i';

    private const SENSITIVE_POST_RULES = [
        ['prefix' => '/api/send-otp', 'id' => 'otp', 'max' => 5, 'window' => 60],
        ['prefix' => '/api/orders', 'id' => 'orders', 'max' => 25, 'window' => 60],
        ['prefix' => '/api/initiate-payment', 'id' => 'init-pay', 'max' => 25, 'window' => 60],
        ['prefix' => '/api/payments/intent', 'id' => 'pay-intent', 'max' => 25, 'window' => 60],
        ['prefix' => '/api/payments/open-upi', 'id' => 'open-upi', 'max' => 30, 'window' => 60],
        ['prefix' => '/api/upload', 'id' => 'upload', 'max' => 20, 'window' => 60],
    ];

    private const RATE_LIMIT_EXEMPT_PREFIXES = [
        '/api/payments/webhook',
        '/api/media/',
        '/api/storage/',
        '/api/products/image',
    ];

    public static function getClientIp(): string
    {
        foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_REAL_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'] as $key) {
            $val = trim((string) ($_SERVER[$key] ?? ''));
            if ($val !== '') {
                if ($key === 'HTTP_X_FORWARDED_FOR') {
                    $parts = explode(',', $val);
                    $val = trim((string) ($parts[0] ?? ''));
                }
                if ($val !== '') {
                    return $val;
                }
            }
        }
        return 'unknown';
    }

    public static function enforce(string $pathname, string $method): void
    {
        $ua = trim((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''));
        $isWebhook = strpos($pathname, '/api/payments/webhook') === 0;

        if (preg_match('/(?:\.\.|%2e%2e|%252e%252e)/i', $pathname)) {
            jsonResponse(['success' => false, 'error' => 'Blocked suspicious path'], 403);
        }

        if (!$isWebhook && $ua !== '' && !preg_match(self::ALLOWED_CRAWLER_RE, $ua)) {
            if (preg_match(self::MALICIOUS_UA_RE, $ua)) {
                jsonResponse(['success' => false, 'error' => 'Blocked automated scanner or scraper'], 403);
            }
        }

        if (!$isWebhook && $method === 'POST' && $ua === '') {
            foreach (self::SENSITIVE_POST_RULES as $rule) {
                if (strpos($pathname, $rule['prefix']) === 0) {
                    jsonResponse(['success' => false, 'error' => 'Missing User-Agent'], 403);
                }
            }
        }

        $ip = self::getClientIp();
        if ($ip === 'unknown' || $ip === '127.0.0.1' || $ip === '::1') {
            return;
        }

        foreach (self::RATE_LIMIT_EXEMPT_PREFIXES as $prefix) {
            if (strpos($pathname, $prefix) === 0) {
                return;
            }
        }

        $rule = ['id' => 'api', 'max' => 180, 'window' => 60];
        if ($method === 'POST') {
            foreach (self::SENSITIVE_POST_RULES as $sr) {
                if (strpos($pathname, $sr['prefix']) === 0) {
                    $rule = $sr;
                    break;
                }
            }
        }

        $dir = defined('RATE_LIMIT_DIR') ? RATE_LIMIT_DIR : (__DIR__ . '/../storage/ratelimit');
        ensureDir($dir);

        $bucketFile = $dir . '/' . sha1($rule['id'] . ':' . $ip) . '.json';
        $now = time();
        $data = ['count' => 0, 'resetAt' => $now + $rule['window']];

        $fp = @fopen($bucketFile, 'c+');
        if ($fp) {
            if (flock($fp, LOCK_EX)) {
                $raw = stream_get_contents($fp);
                if ($raw) {
                    $decoded = json_decode($raw, true);
                    if (is_array($decoded) && ($decoded['resetAt'] ?? 0) > $now) {
                        $data = $decoded;
                    }
                }
                $data['count'] = (int) $data['count'] + 1;
                ftruncate($fp, 0);
                rewind($fp);
                fwrite($fp, json_encode($data));
                fflush($fp);
                flock($fp, LOCK_UN);
            }
            fclose($fp);
        }

        if ($data['count'] > $rule['max']) {
            $retryAfter = max(1, (int) $data['resetAt'] - $now);
            jsonResponse(
                ['success' => false, 'error' => 'Rate limit exceeded'],
                429,
                [
                    'Retry-After' => (string) $retryAfter,
                    'X-RateLimit-Limit' => (string) $rule['max'],
                    'X-RateLimit-Remaining' => '0',
                ]
            );
        }
    }
}
