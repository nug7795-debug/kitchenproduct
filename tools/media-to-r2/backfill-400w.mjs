import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const ACCOUNT_ID = '4645ae49f7bf61f5ab52bb1cb3266853';
const DATABASE_ID = '952f3ff3-08ea-4226-9363-ca0dc76572b4';
const D1_DB_NAME = 'dhamaka-offers-db';
const CF_API_TOKEN = (process.env.CF_API_TOKEN || '').trim();
const IS_DRY_RUN = process.argv.includes('--dry-run');

const D1_HTTP_ENDPOINT = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/d1/database/${DATABASE_ID}/query`;

async function queryD1Http(sql, params = []) {
  const res = await fetch(D1_HTTP_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${CF_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql, params }),
  });
  if (!res.ok) {
    throw new Error(`D1 HTTP API error: HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!data?.success) {
    const msg = data?.errors?.map((e) => e?.message).filter(Boolean).join('; ') || 'Unknown D1 error';
    throw new Error(`D1 HTTP API query failed: ${msg}`);
  }
  const first = Array.isArray(data.result) ? data.result[0] : data.result;
  return first?.results || [];
}

function sqlLiteral(val) {
  return `'${String(val).replace(/'/g, "''")}'`;
}

function runWranglerD1(args) {
  const wranglerPkgPath = path.join(ROOT_DIR, 'node_modules', 'wrangler', 'package.json');
  let cmd = process.execPath;
  let cmdArgs;
  if (fs.existsSync(wranglerPkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(wranglerPkgPath, 'utf8'));
    const binRel = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.wrangler;
    const wranglerEntry = path.resolve(path.dirname(wranglerPkgPath), binRel);
    cmdArgs = [wranglerEntry, 'd1', 'execute', D1_DB_NAME, '--remote', '--json', ...args];
  } else {
    cmd = 'npx';
    cmdArgs = ['wrangler', 'd1', 'execute', D1_DB_NAME, '--remote', '--json', ...args];
  }
  let raw;
  try {
    raw = execFileSync(cmd, cmdArgs, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    const stderr = err?.stderr ? String(err.stderr) : '';
    const stdout = err?.stdout ? String(err.stdout) : '';
    throw new Error(`${err.message}\nSTDOUT: ${stdout.slice(-500)}\nSTDERR: ${stderr.slice(-500)}`);
  }
  const jsonMatch = raw.match(/\[\s*\{[\s\S]*\}\s*\]/);
  if (!jsonMatch) {
    throw new Error(`Unexpected wrangler output: ${raw.slice(0, 200)}`);
  }
  const parsed = JSON.parse(jsonMatch[0]);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  return first?.results || [];
}

function queryD1WranglerFile(sql) {
  const tmpSqlPath = path.join(
    os.tmpdir(),
    `d1-400w-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.sql`
  );
  try {
    fs.writeFileSync(tmpSqlPath, sql, 'utf8');
    return runWranglerD1(['--file', tmpSqlPath]);
  } finally {
    if (fs.existsSync(tmpSqlPath)) {
      fs.unlinkSync(tmpSqlPath);
    }
  }
}

async function fetchExistingVariantIds() {
  const sql = `SELECT id FROM media_files WHERE id LIKE '%@400'`;
  const rows = CF_API_TOKEN
    ? await queryD1Http(sql)
    : runWranglerD1(['--command', sql]);
  return new Set(rows.map((r) => String(r.id || '')));
}

async function fetchBaseRowsBatch(offset, limit) {
  const sql = `SELECT id, bucket, path, content_type, data_base64 FROM media_files WHERE data_base64 IS NOT NULL AND data_base64 <> '' AND id NOT LIKE '%@400' ORDER BY id LIMIT ${limit} OFFSET ${offset}`;
  if (CF_API_TOKEN) {
    return await queryD1Http(
      `SELECT id, bucket, path, content_type, data_base64 FROM media_files WHERE data_base64 IS NOT NULL AND data_base64 <> '' AND id NOT LIKE '%@400' ORDER BY id LIMIT ? OFFSET ?`,
      [limit, offset]
    );
  }
  return runWranglerD1(['--command', sql]);
}

function buildInsertStatements({ variantId, bucket, variantPath, newBase64 }) {
  const maxLiteralLen = 60_000;
  const firstPart = newBase64.slice(0, maxLiteralLen);
  const stmts = [
    `INSERT OR IGNORE INTO media_files (id, bucket, path, content_type, data_base64) VALUES (${sqlLiteral(variantId)}, ${sqlLiteral(bucket)}, ${sqlLiteral(variantPath)}, 'image/webp', ${sqlLiteral(firstPart)});`,
  ];
  for (let i = maxLiteralLen; i < newBase64.length; i += maxLiteralLen) {
    const part = newBase64.slice(i, i + maxLiteralLen);
    stmts.push(
      `UPDATE media_files SET data_base64 = data_base64 || ${sqlLiteral(part)} WHERE id = ${sqlLiteral(variantId)};`
    );
  }
  return stmts;
}

function insertBatchInD1(inserts) {
  if (inserts.length === 0) return;
  const maxChunkBytes = 85_000;
  let chunk = [];
  let chunkBytes = 0;

  const flushChunk = () => {
    if (chunk.length === 0) return;
    const sql = chunk.join('\n');
    try {
      queryD1WranglerFile(sql);
    } catch (err) {
      if (chunk.length > 1) {
        for (const singleStmt of chunk) {
          queryD1WranglerFile(singleStmt);
        }
      } else {
        throw err;
      }
    }
    chunk = [];
    chunkBytes = 0;
  };

  for (const item of inserts) {
    const stmts = buildInsertStatements(item);
    for (const stmt of stmts) {
      if (chunk.length > 0 && chunkBytes + stmt.length > maxChunkBytes) {
        flushChunk();
      }
      chunk.push(stmt);
      chunkBytes += stmt.length;
    }
  }
  flushChunk();
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function main() {
  console.log(
    `Starting 400w variant backfill (${IS_DRY_RUN ? 'DRY-RUN' : 'LIVE INSERT'}) via ${
      CF_API_TOKEN ? 'Cloudflare D1 HTTP API' : 'Wrangler OAuth D1 CLI'
    }...`
  );

  const existingVariants = await fetchExistingVariantIds();
  console.log(`Existing @400 variants already in D1: ${existingVariants.size}`);

  const pageSize = 20;
  let offset = 0;
  let baseRowsScanned = 0;
  let variantsCreated = 0;
  let skippedSmallOrLarger = 0;
  let skippedExisting = 0;
  let skippedEmptyOrErr = 0;
  let totalFullBytes = 0;
  let totalVariantBytes = 0;

  while (true) {
    const rows = await fetchBaseRowsBatch(offset, pageSize);
    if (!rows || rows.length === 0) break;

    const pendingInserts = [];

    for (const row of rows) {
      baseRowsScanned += 1;
      const id = String(row.id || '');
      const bucket = String(row.bucket || 'kitchenproduct');
      const basePath = String(row.path || id);
      const variantId = `${id}@400`;
      const variantPath = `${basePath}@400`;
      const rawBase64 = String(row.data_base64 || '').replace(/\s+/g, '');
      const fullBuffer = Buffer.from(rawBase64, 'base64');
      const fullBytes = fullBuffer.length;
      totalFullBytes += fullBytes;

      if (fullBytes === 0) {
        skippedEmptyOrErr += 1;
        console.log(`[SKIP] ${id} - empty buffer`);
        continue;
      }

      if (existingVariants.has(variantId)) {
        skippedExisting += 1;
        console.log(`[EXISTS] ${variantId} - already in D1`);
        continue;
      }

      try {
        const meta = await sharp(fullBuffer).metadata();
        if (meta.width && meta.width <= 400) {
          skippedSmallOrLarger += 1;
          console.log(
            `[SKIP <=400px] ${id} (${meta.width}x${meta.height}, ${formatKb(fullBytes)}) - fallback serves full-size`
          );
          continue;
        }

        const variantBuffer = await sharp(fullBuffer)
          .resize({ width: 400, withoutEnlargement: true })
          .webp({ quality: 75 })
          .toBuffer();

        const variantBytes = variantBuffer.length;
        if (variantBytes >= fullBytes * 0.9) {
          skippedSmallOrLarger += 1;
          console.log(
            `[SKIP <10% saved] ${id} (${formatKb(fullBytes)} -> ${formatKb(variantBytes)}) - fallback serves full-size`
          );
          continue;
        }

        const newBase64 = variantBuffer.toString('base64');
        if (!IS_DRY_RUN) {
          if (CF_API_TOKEN) {
            await queryD1Http(
              `INSERT OR IGNORE INTO media_files (id, bucket, path, content_type, data_base64) VALUES (?, ?, ?, 'image/webp', ?)`,
              [variantId, bucket, variantPath, newBase64]
            );
          } else {
            pendingInserts.push({ variantId, bucket, variantPath, newBase64 });
          }
        }

        variantsCreated += 1;
        totalVariantBytes += variantBytes;
        const pct = (((fullBytes - variantBytes) / fullBytes) * 100).toFixed(1);
        console.log(
          `[${IS_DRY_RUN ? 'DRY-RUN' : 'INSERTED'}] ${variantId} (${basePath}) | ${formatKb(fullBytes)} -> ${formatKb(variantBytes)} (-${pct}%)`
        );
      } catch (err) {
        skippedEmptyOrErr += 1;
        console.log(`[SKIP-ERR] ${id} - ${err?.message || err}`);
      }
    }

    if (!IS_DRY_RUN && pendingInserts.length > 0) {
      insertBatchInD1(pendingInserts);
    }

    offset += pageSize;
    if (rows.length < pageSize) break;
  }

  const fullMb = (totalFullBytes / (1024 * 1024)).toFixed(2);
  const variantsMb = (totalVariantBytes / (1024 * 1024)).toFixed(2);
  const avgVariantKb =
    variantsCreated > 0 ? (totalVariantBytes / variantsCreated / 1024).toFixed(1) : '0.0';

  console.log('\n=== 400W VARIANT BACKFILL SUMMARY ===');
  console.log(`Mode:                    ${IS_DRY_RUN ? 'DRY-RUN (no D1 writes)' : 'LIVE D1 INSERT'}`);
  console.log(`Base rows scanned:       ${baseRowsScanned}`);
  console.log(`400w variants to add:    ${variantsCreated}`);
  console.log(`Skipped (<=400px/<10%):  ${skippedSmallOrLarger}`);
  console.log(`Skipped (already exist): ${skippedExisting}`);
  console.log(`Skipped (empty/error):   ${skippedEmptyOrErr}`);
  console.log(`Base rows total size:    ${fullMb} MB (${totalFullBytes} bytes)`);
  console.log(
    `New 400w variants total: ${variantsMb} MB (${totalVariantBytes} bytes, avg ${avgVariantKb} KB/variant)`
  );
}

main().catch((err) => {
  console.error('Fatal error:', err?.message || err);
  process.exit(1);
});
