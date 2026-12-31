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
    `d1-opt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.sql`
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

async function fetchRowsBatch(offset, limit) {
  const sql = `SELECT id, path, content_type, data_base64 FROM media_files WHERE data_base64 IS NOT NULL AND data_base64 <> '' ORDER BY id LIMIT ${limit} OFFSET ${offset}`;
  if (CF_API_TOKEN) {
    return await queryD1Http(
      `SELECT id, path, content_type, data_base64 FROM media_files WHERE data_base64 IS NOT NULL AND data_base64 <> '' ORDER BY id LIMIT ? OFFSET ?`,
      [limit, offset]
    );
  }
  return runWranglerD1(['--command', sql]);
}

function buildRowStatements(id, newBase64) {
  const maxLiteralLen = 60_000;
  if (newBase64.length <= maxLiteralLen) {
    return [
      `UPDATE media_files SET data_base64 = ${sqlLiteral(newBase64)}, content_type = 'image/webp' WHERE id = ${sqlLiteral(id)};`,
    ];
  }
  const stmts = [];
  for (let i = 0; i < newBase64.length; i += maxLiteralLen) {
    const part = newBase64.slice(i, i + maxLiteralLen);
    if (i === 0) {
      stmts.push(
        `UPDATE media_files SET data_base64 = ${sqlLiteral(part)}, content_type = 'image/webp' WHERE id = ${sqlLiteral(id)};`
      );
    } else {
      stmts.push(
        `UPDATE media_files SET data_base64 = data_base64 || ${sqlLiteral(part)} WHERE id = ${sqlLiteral(id)};`
      );
    }
  }
  return stmts;
}

function updateBatchInD1(updates) {
  if (updates.length === 0) return;
  const maxChunkBytes = 90_000;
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

  for (const { id, newBase64 } of updates) {
    const stmts = buildRowStatements(id, newBase64);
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
    `Starting image optimization (${IS_DRY_RUN ? 'DRY-RUN' : 'LIVE UPDATE'}) via ${
      CF_API_TOKEN ? 'Cloudflare D1 HTTP API' : 'Wrangler OAuth D1 CLI'
    }...`
  );

  const pageSize = 15;
  let offset = 0;
  let filesProcessed = 0;
  let filesOptimized = 0;
  let filesSkipped = 0;
  let totalBytesBefore = 0;
  let totalBytesAfter = 0;

  while (true) {
    const rows = await fetchRowsBatch(offset, pageSize);
    if (!rows || rows.length === 0) break;

    const pendingBatchUpdates = [];

    for (const row of rows) {
      filesProcessed += 1;
      const id = String(row.id || '');
      const label = row.path || id;
      const rawBase64 = String(row.data_base64 || '').replace(/\s+/g, '');
      const oldBuffer = Buffer.from(rawBase64, 'base64');
      const oldBytes = oldBuffer.length;
      totalBytesBefore += oldBytes;

      if (oldBytes === 0) {
        filesSkipped += 1;
        console.log(`[SKIP] ${id} (${label}) - empty buffer`);
        continue;
      }

      try {
        const newBuffer = await sharp(oldBuffer)
          .resize({ width: 900, withoutEnlargement: true })
          .webp({ quality: 75 })
          .toBuffer();

        const newBytes = newBuffer.length;
        const reductionPct = ((oldBytes - newBytes) / oldBytes) * 100;

        if (newBytes > oldBytes * 0.75) {
          filesSkipped += 1;
          totalBytesAfter += oldBytes;
          console.log(
            `[SKIP] ${id} (${label}) | ${row.content_type || 'unknown'} | ${oldBytes} B (${formatKb(oldBytes)}) -> ${newBytes} B (${formatKb(newBytes)}) (${reductionPct.toFixed(1)}% < 25% threshold)`
          );
          continue;
        }

        if (!IS_DRY_RUN) {
          const newBase64 = newBuffer.toString('base64');
          if (CF_API_TOKEN) {
            await queryD1Http(
              `UPDATE media_files SET data_base64 = ?, content_type = 'image/webp' WHERE id = ?`,
              [newBase64, id]
            );
          } else {
            pendingBatchUpdates.push({ id, newBase64 });
          }
        }

        filesOptimized += 1;
        totalBytesAfter += newBytes;
        console.log(
          `[${IS_DRY_RUN ? 'DRY-RUN' : 'UPDATED'}] ${id} (${label}) | ${row.content_type || 'unknown'} -> image/webp | ${oldBytes} B (${formatKb(oldBytes)}) -> ${newBytes} B (${formatKb(newBytes)}) (-${reductionPct.toFixed(1)}%)`
        );
      } catch (err) {
        filesSkipped += 1;
        totalBytesAfter += oldBytes;
        console.log(`[SKIP-ERR] ${id} (${label}) - ${err?.message || err}`);
      }
    }

    if (!IS_DRY_RUN && pendingBatchUpdates.length > 0) {
      updateBatchInD1(pendingBatchUpdates);
    }

    offset += pageSize;
    if (rows.length < pageSize) break;
  }

  const totalMbBefore = (totalBytesBefore / (1024 * 1024)).toFixed(2);
  const totalMbAfter = (totalBytesAfter / (1024 * 1024)).toFixed(2);
  const savedBytes = totalBytesBefore - totalBytesAfter;
  const savedMb = (savedBytes / (1024 * 1024)).toFixed(2);
  const avgKbBefore = filesProcessed > 0 ? (totalBytesBefore / filesProcessed / 1024).toFixed(1) : '0.0';
  const avgKbAfter = filesProcessed > 0 ? (totalBytesAfter / filesProcessed / 1024).toFixed(1) : '0.0';

  console.log('\n=== OPTIMIZATION SUMMARY ===');
  console.log(`Mode:             ${IS_DRY_RUN ? 'DRY-RUN (no D1 writes)' : 'LIVE D1 UPDATE'}`);
  console.log(`Files processed:  ${filesProcessed}`);
  console.log(`Files optimized:  ${filesOptimized}`);
  console.log(`Files skipped:    ${filesSkipped}`);
  console.log(`Total before:     ${totalMbBefore} MB (${totalBytesBefore} bytes, avg ${avgKbBefore} KB/image)`);
  console.log(`Total after:      ${totalMbAfter} MB (${totalBytesAfter} bytes, avg ${avgKbAfter} KB/image)`);
  console.log(`Net saved:        ${savedMb} MB (${savedBytes} bytes)`);
}

main().catch((err) => {
  console.error('Fatal error:', err?.message || err);
  process.exit(1);
});
