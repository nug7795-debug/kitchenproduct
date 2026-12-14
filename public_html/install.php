<?php

declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/php/Helpers.php';
require_once __DIR__ . '/php/Database.php';

if (defined('INSTALL_SECRET') && INSTALL_SECRET !== '') {
    $provided = (string) ($_GET['key'] ?? '');
    if (!hash_equals(INSTALL_SECRET, $provided)) {
        http_response_code(403);
        echo 'Forbidden. Pass ?key=INSTALL_SECRET to run installer.';
        exit;
    }
}

$checks = [
    'PHP Version >= 8.0' => version_compare(PHP_VERSION, '8.0.0', '>='),
    'PDO Extension' => extension_loaded('pdo'),
    'PDO MySQL Driver' => extension_loaded('pdo_mysql'),
    'PDO SQLite Driver' => extension_loaded('pdo_sqlite'),
    'JSON Extension' => extension_loaded('json'),
    'cURL Extension' => extension_loaded('curl'),
    'Fileinfo Extension' => extension_loaded('fileinfo'),
    'uploads/media Writable' => is_dir(__DIR__ . '/uploads/media') ? is_writable(__DIR__ . '/uploads/media') : @mkdir(__DIR__ . '/uploads/media', 0755, true),
    'storage Writable' => is_dir(__DIR__ . '/storage') ? is_writable(__DIR__ . '/storage') : @mkdir(__DIR__ . '/storage', 0755, true),
];

$dbStatus = 'Not initialized';
$driverUsed = 'unknown';
$productCount = 0;
$categoryCount = 0;
$errorMsg = '';

try {
    $pdo = Database::getConnection();
    $driverUsed = Database::getDriver();
    Database::ensureSchemaAndSeed($pdo, isset($_GET['reseed']));
    $productCount = (int) ($pdo->query('SELECT COUNT(*) AS c FROM products')->fetch()['c'] ?? 0);
    $categoryCount = (int) ($pdo->query('SELECT COUNT(*) AS c FROM categories')->fetch()['c'] ?? 0);
    $dbStatus = 'Connected & Seeded';
} catch (Throwable $e) {
    $dbStatus = 'Error';
    $errorMsg = $e->getMessage();
}

header('Content-Type: text/html; charset=utf-8');
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Hostinger PHP Setup &amp; Diagnostics</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f1f5f9; color: #0f172a; margin: 0; padding: 24px; }
    .card { max-width: 720px; margin: 0 auto; background: #fff; border-radius: 16px; padding: 28px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
    h1 { margin-top: 0; font-size: 22px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    .ok { background: #dcfce7; color: #166534; }
    .fail { background: #fee2e2; color: #991b1b; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin-top: 18px; font-size: 13px; line-height: 1.5; }
    .warn { background: #fffbeb; border-color: #fde68a; color: #92400e; }
    a.btn { display: inline-block; margin-top: 16px; padding: 10px 16px; background: #2874f0; color: #fff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin-right: 8px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Hostinger / PHP Deployment Status</h1>
    <p>PHP Version: <strong><?= htmlspecialchars(PHP_VERSION) ?></strong> &bull; Active DB Driver: <strong><?= htmlspecialchars(strtoupper($driverUsed)) ?></strong></p>

    <div class="box">
      <strong>Database Status:</strong>
      <span class="badge <?= $errorMsg === '' ? 'ok' : 'fail' ?>"><?= htmlspecialchars($dbStatus) ?></span>
      <?php if ($errorMsg !== ''): ?>
        <p style="color:#991b1b;margin:8px 0 0;">Error: <?= htmlspecialchars($errorMsg) ?></p>
      <?php else: ?>
        <p style="margin:8px 0 0;">Products loaded: <strong><?= $productCount ?></strong> &bull; Categories loaded: <strong><?= $categoryCount ?></strong></p>
      <?php endif; ?>
    </div>

    <table>
      <thead>
        <tr><th>System Check</th><th>Status</th></tr>
      </thead>
      <tbody>
        <?php foreach ($checks as $label => $passed): ?>
          <tr>
            <td><?= htmlspecialchars($label) ?></td>
            <td><span class="badge <?= $passed ? 'ok' : 'fail' ?>"><?= $passed ? 'PASS' : 'FAIL' ?></span></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>

    <div class="box warn">
      <strong>Security Note:</strong> Delete <code>install.php</code> from <code>public_html/</code> (or set <code>INSTALL_SECRET</code> in <code>config.php</code>) after verifying setup.
      If you want to use Hostinger MySQL instead of SQLite, edit <code>DB_NAME</code>, <code>DB_USER</code>, and <code>DB_PASS</code> inside <code>config.php</code> and reload this page.
    </div>

    <a class="btn" href="/">Open Storefront</a>
    <a class="btn" style="background:#0f172a;" href="/admin">Open Admin Panel</a>
  </div>
</body>
</html>
