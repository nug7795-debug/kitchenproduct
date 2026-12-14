import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = path.resolve(process.cwd());
const apiDir = path.join(rootDir, 'src', 'app', 'api');
const apiBackupDir = path.join(rootDir, '.api_route_backup');
const nextCacheDir = path.join(rootDir, '.next');
const outDir = path.join(rootDir, 'out');
const publicHtmlDir = path.join(rootDir, 'public_html');

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function removeIfExists(target) {
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

let movedApi = false;

try {
  // Clean previous build artifacts
  removeIfExists(outDir);
  removeIfExists(path.join(nextCacheDir, 'types'));

  if (fs.existsSync(apiDir)) {
    removeIfExists(apiBackupDir);
    fs.renameSync(apiDir, apiBackupDir);
    movedApi = true;
  }

  console.log('Building static frontend for Hostinger (output: export)...');
  execSync('npx next build', {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      HOSTINGER_EXPORT: '1',
    },
  });

  if (!fs.existsSync(outDir)) {
    throw new Error('Static export directory `out/` was not produced.');
  }

  fs.mkdirSync(publicHtmlDir, { recursive: true });

  // Clean old Next static assets before syncing new build
  removeIfExists(path.join(publicHtmlDir, '_next'));

  for (const entry of fs.readdirSync(outDir)) {
    // Never overwrite PHP backend directories or root PHP/config files
    if (['api', 'php', 'database', 'storage', 'config.php', 'install.php', '.htaccess'].includes(entry)) {
      continue;
    }
    const srcPath = path.join(outDir, entry);
    const destPath = path.join(publicHtmlDir, entry);
    copyRecursive(srcPath, destPath);
  }

  // Ensure writable PHP runtime directories exist
  fs.mkdirSync(path.join(publicHtmlDir, 'uploads', 'media'), { recursive: true });
  fs.mkdirSync(path.join(publicHtmlDir, 'storage', 'cache'), { recursive: true });
  fs.mkdirSync(path.join(publicHtmlDir, 'storage', 'ratelimit'), { recursive: true });

  console.log('Successfully synced static frontend into public_html/');
} finally {
  if (movedApi && fs.existsSync(apiBackupDir)) {
    removeIfExists(apiDir);
    fs.renameSync(apiBackupDir, apiDir);
  }
}
