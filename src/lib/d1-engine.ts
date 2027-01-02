import { getCloudflareContext } from '@opennextjs/cloudflare';
import productsSeed from './products.json';
import { getBaseProductOrderCount } from './order-count';

export type FilterOp =
  | { type: 'eq'; column: string; value: any }
  | { type: 'neq'; column: string; value: any }
  | { type: 'in'; column: string; value: any[] }
  | { type: 'ilike'; column: string; value: string }
  | { type: 'contains'; column: string; value: Record<string, any> }
  | { type: 'or'; column: string; value: any; expr: string };

export type OrderSpec = { column: string; ascending: boolean };

export interface D1QueryDescriptor {
  table: string;
  action: 'select' | 'insert' | 'update' | 'upsert' | 'delete';
  select?: string;
  selectOptions?: { count?: 'exact'; head?: boolean };
  payload?: any;
  onConflict?: string;
  filters?: FilterOp[];
  orders?: OrderSpec[];
  limit?: number;
  mode?: 'many' | 'single' | 'maybeSingle';
  returning?: boolean;
}

const ALLOWED_TABLES = new Set([
  'categories',
  'products',
  'product_images',
  'product_variants',
  'banners',
  'reviews',
  'coupons',
  'profiles',
  'addresses',
  'orders',
  'order_items',
  'payments',
  'settings',
  'otp_logs',
  'media_files',
]);

const BOOLEAN_COLS = new Set([
  'is_active',
  'is_featured',
  'is_new_arrival',
  'is_best_seller',
  'is_limited_time_deal',
  'is_trending',
  'upi_eligible',
  'is_approved',
  'is_default',
  'sent_via_sms',
]);

const JSON_COLS = new Set([
  'dimensions',
  'star_distribution',
  'value',
  'raw_response',
  'gateway_response',
]);

const SAFE_IDENT = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

function assertTable(table: string): string {
  if (!ALLOWED_TABLES.has(table)) {
    throw new Error(`Unsupported table: ${table}`);
  }
  return table;
}

function assertIdent(col: string): string {
  if (!SAFE_IDENT.test(col)) {
    throw new Error(`Invalid identifier: ${col}`);
  }
  return col;
}

function serializeValue(col: string, val: any): any {
  if (val === undefined) return null;
  if (val === null) return null;
  if (BOOLEAN_COLS.has(col)) {
    return val ? 1 : 0;
  }
  if (JSON_COLS.has(col)) {
    return typeof val === 'string' ? val : JSON.stringify(val);
  }
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'object') return JSON.stringify(val);
  return val;
}

function deserializeRow(row: Record<string, any> | null | undefined): Record<string, any> | null {
  if (!row || typeof row !== 'object') return null;
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(row)) {
    if (BOOLEAN_COLS.has(k) && v !== null && v !== undefined) {
      out[k] = Boolean(v);
    } else if (JSON_COLS.has(k) && typeof v === 'string') {
      try {
        out[k] = JSON.parse(v);
      } catch {
        out[k] = v;
      }
    } else {
      out[k] = v;
    }
  }
  return out;
}

export async function getD1Database(): Promise<any> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const db = (ctx?.env as any)?.DB;
    if (db) return db;
  } catch {
    // Outside Cloudflare Workers runtime (e.g. during build)
  }
  return null;
}

export async function cacheEdgeResponse(cacheKey: Request, response: Response): Promise<void> {
  const cache = (globalThis as any).caches?.default;
  if (!cache) return;
  try {
    const putPromise = cache.put(cacheKey, response);
    try {
      const cfCtx = await getCloudflareContext({ async: true });
      if (cfCtx?.ctx?.waitUntil) {
        cfCtx.ctx.waitUntil(putPromise);
        return;
      }
    } catch {
      // Outside Workers runtime
    }
    await putPromise;
  } catch {
    // Non-fatal outside Workers runtime
  }
}

let seedPromise: Promise<void> | null = null;
let seededChecked = false;

export async function ensureD1Seeded(db: any): Promise<void> {
  if (!db || seededChecked) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const flag = await db
        .prepare("SELECT key FROM settings WHERE key = 'd1_seeded_v1'")
        .first();
      if (flag) {
        seededChecked = true;
        return;
      }

      const countRow = await db.prepare('SELECT COUNT(*) AS cnt FROM products').first();
      if ((countRow?.cnt || 0) > 0) {
        await db
          .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('d1_seeded_v1', '\"true\"')")
          .run();
        seededChecked = true;
        return;
      }

      const stmts: any[] = [];

      const defaultCategories = [
        { id: '015f8560-3f0d-4bfd-8177-38898998743b', name: 'Home', slug: 'home' },
        { id: '6752bb38-eb79-4238-a21e-0f78d082c33e', name: 'Appliances', slug: 'appliances' },
        { id: 'cat-electronics-001', name: 'Electronics', slug: 'electronics' },
        { id: 'cat-mobiles-001', name: 'Mobiles', slug: 'mobiles' },
        { id: 'cat-furniture-001', name: 'Furniture', slug: 'furniture' },
        { id: 'cat-grocery-001', name: 'Grocery', slug: 'grocery' },
        { id: 'cat-kitchen-001', name: 'Kitchen', slug: 'kitchen' },
        { id: 'cat-fashion-001', name: 'Fashion', slug: 'fashion' },
        { id: 'cat-travel-001', name: 'Travel', slug: 'travel' },
      ];

      for (const c of defaultCategories) {
        stmts.push(
          db
            .prepare(
              'INSERT OR IGNORE INTO categories (id, name, slug, is_active) VALUES (?, ?, ?, 1)'
            )
            .bind(c.id, c.name, c.slug)
        );
      }

      const items = Array.isArray(productsSeed) ? (productsSeed as any[]) : [];
      for (const p of items) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO products (
                id, name, slug, description, short_description, sku, brand,
                price, sale_price, stock_quantity, category_id,
                is_featured, is_new_arrival, is_best_seller, is_limited_time_deal, is_trending,
                is_active, upi_eligible, weight, dimensions, highlights,
                average_rating, total_ratings, total_reviews, star_distribution, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              p.id,
              p.name || 'Product',
              p.slug || p.id,
              p.description || '',
              p.short_description || '',
              p.sku || null,
              p.brand || '',
              Number(p.price ?? 0),
              p.sale_price !== null && p.sale_price !== undefined ? Number(p.sale_price) : null,
              Number(p.stock_quantity ?? 99),
              p.category_id || null,
              p.is_featured ? 1 : 0,
              p.is_new_arrival ? 1 : 0,
              p.is_best_seller ? 1 : 0,
              p.is_limited_time_deal ? 1 : 0,
              p.is_trending ? 1 : 0,
              p.is_active === false ? 0 : 1,
              p.upi_eligible === false ? 0 : 1,
              p.weight ?? null,
              p.dimensions ? JSON.stringify(p.dimensions) : null,
              p.highlights || null,
              p.average_rating ?? null,
              p.total_ratings ?? null,
              p.total_reviews ?? null,
              p.star_distribution ? JSON.stringify(p.star_distribution) : null,
              p.created_at || new Date().toISOString()
            )
        );

        if (Array.isArray(p.product_images)) {
          p.product_images.forEach((img: any, idx: number) => {
            if (!img?.image_url) return;
            stmts.push(
              db
                .prepare(
                  'INSERT OR IGNORE INTO product_images (id, product_id, image_url, is_featured, order_index) VALUES (?, ?, ?, ?, ?)'
                )
                .bind(
                  `img-${p.id}-${idx}`,
                  p.id,
                  img.image_url,
                  img.is_featured ? 1 : 0,
                  idx
                )
            );
          });
        }
      }

      const defaultUpi = '03400C123L@mairtel';
      const defaultUpiSettings = {
        upi: defaultUpi,
        upi2: defaultUpi,
        upi3: defaultUpi,
        Gpay: true,
        Phonepe: true,
        Paytm: true,
        Bhim: true,
        WPay: true,
      };
      const defaultGlobalSettings = {
        storeName: 'Flpkart BigSale',
        supportEmail: 'support@smart-bazaar-deals.dhamaka1.workers.dev',
        seoDescription:
          'Shop authentic lifestyle, electronics, travel gear, luggage, and home essentials online at Flpkart BigSale (smart-bazaar-deals.dhamaka1.workers.dev) with 100% buyer protection.',
        maintenanceMode: true,
        facebook: { facebookPixel: '', domainVerification: '' },
        shipping: { baseCharge: 49, freeThreshold: 999, expressEnabled: true },
        security: { logout: true, tfa: false, rateLimit: true },
        notifications: { orderAlerts: true, stockAlerts: true, marketing: true },
        payment: {
          activeMethod: 'upi_intent',
          razorpayKeyId: '',
          razorpayKeySecret: '',
          merchantUpiId: defaultUpi,
          upi: defaultUpi,
          upi2: defaultUpi,
          upi3: defaultUpi,
          payeeName: 'Flipkart Payment',
          mccCode: '4722',
          allowUpiCheckout: true,
        },
        badges: {
          enableDynamicBadges: true,
          trendingCount: 15,
          newArrivalCount: 5,
          bestSellerCount: 5,
        },
        sms: { fast2sms_key: '', two_factor_key: '' },
      };
      const defaultMerchantUpi = {
        mode: 'manual',
        upi_id: defaultUpi,
        merchant_code: '4722',
        merchant_name: 'Flipkart Payment',
      };

      stmts.push(
        db
          .prepare('INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)')
          .bind('upi_settings', JSON.stringify(defaultUpiSettings), new Date().toISOString()),
        db
          .prepare('INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)')
          .bind('global_settings', JSON.stringify(defaultGlobalSettings), new Date().toISOString()),
        db
          .prepare('INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)')
          .bind('merchant_upi', JSON.stringify(defaultMerchantUpi), new Date().toISOString()),
        db
          .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('d1_seeded_v1', '\"true\"')")
      );

      // Execute in chunks of 80 statements per D1 batch
      const CHUNK = 80;
      for (let i = 0; i < stmts.length; i += CHUNK) {
        await db.batch(stmts.slice(i, i + CHUNK));
      }

      seededChecked = true;
    } catch (err) {
      console.error('D1 initial seed error:', err);
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
}

interface ParsedSelect {
  ownCols: string[];
  relations: Array<{ name: string; innerSelect: string }>;
}

function parseSelectString(selectStr?: string): ParsedSelect {
  const raw = (selectStr || '*').trim();
  if (!raw || raw === '*') {
    return { ownCols: ['*'], relations: [] };
  }

  const tokens: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      if (current.trim()) tokens.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) tokens.push(current.trim());

  const ownCols: string[] = [];
  const relations: Array<{ name: string; innerSelect: string }> = [];

  for (const token of tokens) {
    const parenIdx = token.indexOf('(');
    if (parenIdx !== -1 && token.endsWith(')')) {
      const name = token.slice(0, parenIdx).trim();
      const innerSelect = token.slice(parenIdx + 1, -1).trim();
      relations.push({ name: assertIdent(name), innerSelect });
    } else if (token === '*') {
      ownCols.push('*');
    } else {
      ownCols.push(assertIdent(token));
    }
  }

  return { ownCols: ownCols.length > 0 ? ownCols : ['*'], relations };
}

function buildWhereClause(filters?: FilterOp[]): {
  sql: string;
  params: any[];
  postContains: Array<{ column: string; value: Record<string, any> }>;
  impossible: boolean;
} {
  if (!filters || filters.length === 0) {
    return { sql: '', params: [], postContains: [], impossible: false };
  }

  const clauses: string[] = [];
  const params: any[] = [];
  const postContains: Array<{ column: string; value: Record<string, any> }> = [];

  for (const f of filters) {
    if (f.type === 'or') {
      const parts = String(f.expr || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const orClauses: string[] = [];
      for (const part of parts) {
        const dot1 = part.indexOf('.');
        const dot2 = dot1 !== -1 ? part.indexOf('.', dot1 + 1) : -1;
        if (dot1 !== -1 && dot2 !== -1) {
          const c = assertIdent(part.slice(0, dot1));
          const op = part.slice(dot1 + 1, dot2);
          const v = part.slice(dot2 + 1);
          if (op === 'eq') {
            orClauses.push(`${c} = ?`);
            params.push(serializeValue(c, v));
          } else if (op === 'neq') {
            orClauses.push(`(${c} IS NULL OR ${c} != ?)`);
            params.push(serializeValue(c, v));
          }
        }
      }
      if (orClauses.length > 0) {
        clauses.push(`(${orClauses.join(' OR ')})`);
      }
      continue;
    }
    const col = assertIdent(f.column);
    if (f.type === 'eq') {
      if (f.value === null) {
        clauses.push(`${col} IS NULL`);
      } else {
        clauses.push(`${col} = ?`);
        params.push(serializeValue(col, f.value));
      }
    } else if (f.type === 'neq') {
      if (f.value === null) {
        clauses.push(`${col} IS NOT NULL`);
      } else {
        clauses.push(`(${col} IS NULL OR ${col} != ?)`);
        params.push(serializeValue(col, f.value));
      }
    } else if (f.type === 'in') {
      const vals = Array.isArray(f.value) ? f.value : [];
      if (vals.length === 0) {
        return { sql: 'WHERE 1 = 0', params: [], postContains: [], impossible: true };
      }
      const placeholders = vals.map(() => '?').join(', ');
      clauses.push(`${col} IN (${placeholders})`);
      vals.forEach((v) => params.push(serializeValue(col, v)));
    } else if (f.type === 'ilike') {
      clauses.push(`LOWER(COALESCE(${col}, '')) LIKE LOWER(?)`);
      params.push(String(f.value));
    } else if (f.type === 'contains') {
      postContains.push({ column: col, value: f.value });
    }
  }

  return {
    sql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
    postContains,
    impossible: false,
  };
}

function matchesSubset(target: any, subset: Record<string, any>): boolean {
  if (!target || typeof target !== 'object') return false;
  for (const [k, v] of Object.entries(subset)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (!matchesSubset(target[k], v)) return false;
    } else if (target[k] !== v) {
      return false;
    }
  }
  return true;
}

function projectColumns(row: Record<string, any>, ownCols: string[]): Record<string, any> {
  if (ownCols.includes('*')) return row;
  const out: Record<string, any> = {};
  for (const col of ownCols) {
    if (col in row) out[col] = row[col];
  }
  return out;
}

async function attachRelations(
  db: any,
  parentTable: string,
  rows: Record<string, any>[],
  relations: Array<{ name: string; innerSelect: string }>
): Promise<Record<string, any>[]> {
  if (rows.length === 0 || relations.length === 0) return rows;

  for (const rel of relations) {
    const parsedInner = parseSelectString(rel.innerSelect);

    // Many-to-one relations (parent row holds <fk>_id)
    if (
      (parentTable === 'products' && rel.name === 'categories') ||
      (parentTable === 'orders' && rel.name === 'addresses') ||
      (parentTable === 'order_items' && rel.name === 'products') ||
      (parentTable === 'order_items' && rel.name === 'product_variants') ||
      (parentTable === 'reviews' && rel.name === 'products') ||
      (parentTable === 'payments' && rel.name === 'orders')
    ) {
      const fkMap: Record<string, { target: string; fk: string }> = {
        'products:categories': { target: 'categories', fk: 'category_id' },
        'orders:addresses': { target: 'addresses', fk: 'address_id' },
        'order_items:products': { target: 'products', fk: 'product_id' },
        'order_items:product_variants': { target: 'product_variants', fk: 'variant_id' },
        'reviews:products': { target: 'products', fk: 'product_id' },
        'payments:orders': { target: 'orders', fk: 'order_id' },
      };
      const cfg = fkMap[`${parentTable}:${rel.name}`];
      const ids = Array.from(new Set(rows.map((r) => r[cfg.fk]).filter(Boolean)));
      let relatedRows: Record<string, any>[] = [];
      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(', ');
        const res = await db
          .prepare(`SELECT * FROM ${cfg.target} WHERE id IN (${placeholders})`)
          .bind(...ids)
          .all();
        relatedRows = (res.results || []).map((r: any) => deserializeRow(r)!);
        if (parsedInner.relations.length > 0) {
          relatedRows = await attachRelations(db, cfg.target, relatedRows, parsedInner.relations);
        }
      }
      const byId = new Map<string, Record<string, any>>();
      for (const rr of relatedRows) {
        const projected = projectColumns(rr, parsedInner.ownCols);
        for (const sub of parsedInner.relations) {
          projected[sub.name] = rr[sub.name];
        }
        byId.set(rr.id, projected);
      }
      for (const row of rows) {
        const fkVal = row[cfg.fk];
        row[rel.name] = fkVal ? byId.get(fkVal) || null : null;
      }
      continue;
    }

    // One-to-many relations (child table holds <parent>_id)
    if (
      (parentTable === 'products' && rel.name === 'product_images') ||
      (parentTable === 'products' && rel.name === 'product_variants') ||
      (parentTable === 'orders' && rel.name === 'order_items') ||
      (parentTable === 'orders' && rel.name === 'payments')
    ) {
      const childFkMap: Record<string, { target: string; fk: string; orderBy?: string }> = {
        'products:product_images': {
          target: 'product_images',
          fk: 'product_id',
          orderBy: 'ORDER BY is_featured DESC, order_index ASC',
        },
        'products:product_variants': { target: 'product_variants', fk: 'product_id' },
        'orders:order_items': { target: 'order_items', fk: 'order_id' },
        'orders:payments': {
          target: 'payments',
          fk: 'order_id',
          orderBy: 'ORDER BY created_at DESC',
        },
      };
      const cfg = childFkMap[`${parentTable}:${rel.name}`];
      const parentIds = Array.from(new Set(rows.map((r) => r.id).filter(Boolean)));
      let childRows: Record<string, any>[] = [];
      if (parentIds.length > 0) {
        const placeholders = parentIds.map(() => '?').join(', ');
        const res = await db
          .prepare(
            `SELECT * FROM ${cfg.target} WHERE ${cfg.fk} IN (${placeholders}) ${cfg.orderBy || ''}`
          )
          .bind(...parentIds)
          .all();
        childRows = (res.results || []).map((r: any) => deserializeRow(r)!);
        if (parsedInner.relations.length > 0) {
          childRows = await attachRelations(db, cfg.target, childRows, parsedInner.relations);
        }
      }
      const grouped = new Map<string, Record<string, any>[]>();
      for (const cr of childRows) {
        const pid = cr[cfg.fk];
        const projected = projectColumns(cr, parsedInner.ownCols);
        for (const sub of parsedInner.relations) {
          projected[sub.name] = cr[sub.name];
        }
        if (!grouped.has(pid)) grouped.set(pid, []);
        grouped.get(pid)!.push(projected);
      }
      for (const row of rows) {
        row[rel.name] = grouped.get(row.id) || [];
      }
    }
  }

  return rows;
}

export async function executeD1Query(desc: D1QueryDescriptor): Promise<{
  data: any;
  error: { message: string; code?: string } | null;
  count?: number | null;
}> {
  try {
    const db = await getD1Database();
    if (!db) {
      return {
        data: desc.mode === 'single' || desc.mode === 'maybeSingle' ? null : [],
        error: { message: 'D1 database binding is unavailable in this environment' },
        count: 0,
      };
    }

    await ensureD1Seeded(db);

    const table = assertTable(desc.table);

    if (desc.action === 'select') {
      const { sql: whereSql, params, postContains, impossible } = buildWhereClause(desc.filters);
      if (impossible) {
        if (desc.mode === 'single') {
          return { data: null, error: { message: 'Row not found', code: 'PGRST116' }, count: 0 };
        }
        return { data: desc.mode === 'maybeSingle' ? null : [], error: null, count: 0 };
      }

      if (desc.selectOptions?.head && desc.selectOptions?.count === 'exact') {
        const cntRes = await db
          .prepare(`SELECT COUNT(*) AS cnt FROM ${table} ${whereSql}`)
          .bind(...params)
          .first();
        return { data: null, error: null, count: Number(cntRes?.cnt ?? 0) };
      }

      const parsed = parseSelectString(desc.select);
      const orderSql =
        desc.orders && desc.orders.length > 0
          ? `ORDER BY ${desc.orders
              .map((o) => `${assertIdent(o.column)} ${o.ascending ? 'ASC' : 'DESC'}`)
              .join(', ')}`
          : '';
      const limitSql =
        typeof desc.limit === 'number' && desc.limit > 0 && postContains.length === 0
          ? `LIMIT ${Math.floor(desc.limit)}`
          : '';

      const rawRes = await db
        .prepare(`SELECT * FROM ${table} ${whereSql} ${orderSql} ${limitSql}`)
        .bind(...params)
        .all();

      let rows: Record<string, any>[] = (rawRes.results || []).map((r: any) => deserializeRow(r)!);

      if (postContains.length > 0) {
        rows = rows.filter((row: Record<string, any>) =>
          postContains.every((pc) => matchesSubset(row[pc.column], pc.value))
        );
        if (typeof desc.limit === 'number' && desc.limit > 0) {
          rows = rows.slice(0, Math.floor(desc.limit));
        }
      }

      if (parsed.relations.length > 0) {
        rows = await attachRelations(db, table, rows, parsed.relations);
      }

      const finalRows = rows.map((row: Record<string, any>) => {
        const projected = projectColumns(row, parsed.ownCols);
        for (const rel of parsed.relations) {
          projected[rel.name] = row[rel.name];
        }
        return projected;
      });

      if (desc.mode === 'single') {
        if (finalRows.length === 0) {
          return { data: null, error: { message: 'Row not found', code: 'PGRST116' } };
        }
        return { data: finalRows[0], error: null };
      }

      if (desc.mode === 'maybeSingle') {
        return { data: finalRows[0] || null, error: null };
      }

      return {
        data: finalRows,
        error: null,
        count: desc.selectOptions?.count === 'exact' ? finalRows.length : undefined,
      };
    }

    if (desc.action === 'insert' || desc.action === 'upsert') {
      const inputRows = Array.isArray(desc.payload) ? desc.payload : [desc.payload];
      if (inputRows.length === 0) {
        return { data: [], error: null };
      }

      const conflictCol = assertIdent(desc.onConflict || (table === 'settings' ? 'key' : 'id'));
      const insertedIds: string[] = [];
      const stmts: any[] = [];

      for (const rawRow of inputRows) {
        const row: Record<string, any> = { ...rawRow };
        if (table !== 'settings' && !row.id) {
          row.id = crypto.randomUUID();
        }
        if (
          !row.created_at &&
          (table === 'products' ||
            table === 'categories' ||
            table === 'orders' ||
            table === 'payments' ||
            table === 'reviews' ||
            table === 'coupons' ||
            table === 'otp_logs')
        ) {
          row.created_at = new Date().toISOString();
        }
        const pkVal = table === 'settings' ? row.key : row.id;
        insertedIds.push(pkVal);

        const cols = Object.keys(row).map(assertIdent);
        const placeholders = cols.map(() => '?').join(', ');
        const values = cols.map((c) => serializeValue(c, row[c]));

        if (desc.action === 'upsert') {
          const updates = cols
            .filter((c) => c !== conflictCol)
            .map((c) => `${c} = excluded.${c}`)
            .join(', ');
          const sql = updates
            ? `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) ON CONFLICT(${conflictCol}) DO UPDATE SET ${updates}`
            : `INSERT OR IGNORE INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
          stmts.push(db.prepare(sql).bind(...values));
        } else {
          stmts.push(
            db
              .prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`)
              .bind(...values)
          );
        }
      }

      const CHUNK = 80;
      for (let i = 0; i < stmts.length; i += CHUNK) {
        await db.batch(stmts.slice(i, i + CHUNK));
      }

      if (!desc.returning) {
        return { data: null, error: null };
      }

      const pkCol = table === 'settings' ? 'key' : 'id';
      const placeholders = insertedIds.map(() => '?').join(', ');
      const fetched = await db
        .prepare(`SELECT * FROM ${table} WHERE ${pkCol} IN (${placeholders})`)
        .bind(...insertedIds)
        .all();
      const rows = (fetched.results || []).map((r: any) => deserializeRow(r)!);

      if (desc.mode === 'single') {
        return { data: rows[0] || null, error: null };
      }
      if (desc.mode === 'maybeSingle') {
        return { data: rows[0] || null, error: null };
      }
      return { data: rows, error: null };
    }

    if (desc.action === 'update') {
      const { sql: whereSql, params, impossible } = buildWhereClause(desc.filters);
      if (impossible) return { data: [], error: null };

      const patch = desc.payload || {};
      const cols = Object.keys(patch).map(assertIdent);
      if (cols.length === 0) return { data: [], error: null };

      const setSql = cols.map((c) => `${c} = ?`).join(', ');
      const setParams = cols.map((c) => serializeValue(c, patch[c]));

      await db
        .prepare(`UPDATE ${table} SET ${setSql} ${whereSql}`)
        .bind(...setParams, ...params)
        .run();

      if (!desc.returning) {
        return { data: null, error: null };
      }

      const fetched = await db
        .prepare(`SELECT * FROM ${table} ${whereSql}`)
        .bind(...params)
        .all();
      const rows = (fetched.results || []).map((r: any) => deserializeRow(r)!);
      if (desc.mode === 'single') {
        return { data: rows[0] || null, error: null };
      }
      return { data: rows, error: null };
    }

    if (desc.action === 'delete') {
      const { sql: whereSql, params, impossible } = buildWhereClause(desc.filters);
      if (impossible) return { data: null, error: null };

      await db
        .prepare(`DELETE FROM ${table} ${whereSql}`)
        .bind(...params)
        .run();

      return { data: null, error: null };
    }

    return { data: null, error: { message: `Unsupported action: ${desc.action}` } };
  } catch (err: any) {
    console.error('executeD1Query error:', err);
    return {
      data: desc.mode === 'single' || desc.mode === 'maybeSingle' ? null : [],
      error: { message: err?.message || 'Database query failed' },
    };
  }
}

let orderCountsTableReady = false;

/**
 * Tracks unique new visitors per product in Cloudflare D1 and returns the live count.
 */
export async function trackAndGetProductOrderCount(
  productId: string,
  increment: boolean
): Promise<number> {
  const baseCount = getBaseProductOrderCount(productId);
  try {
    const db = await getD1Database();
    if (!db) return baseCount;

    if (!orderCountsTableReady) {
      await db
        .prepare(
          `CREATE TABLE IF NOT EXISTS product_order_counts (
            product_id TEXT PRIMARY KEY,
            order_count INTEGER NOT NULL
          )`
        )
        .run();
      orderCountsTableReady = true;
    }

    if (increment) {
      await db
        .prepare(
          `INSERT INTO product_order_counts (product_id, order_count)
           VALUES (?, ?)
           ON CONFLICT(product_id) DO UPDATE SET order_count = product_order_counts.order_count + 1`
        )
        .bind(productId, baseCount + 1)
        .run();
    } else {
      await db
        .prepare(
          `INSERT OR IGNORE INTO product_order_counts (product_id, order_count)
           VALUES (?, ?)`
        )
        .bind(productId, baseCount)
        .run();
    }

    const row = await db
      .prepare('SELECT order_count FROM product_order_counts WHERE product_id = ?')
      .bind(productId)
      .first();

    const count = Number(row?.order_count);
    return Number.isFinite(count) && count > 0 ? count : baseCount;
  } catch (err) {
    console.warn('trackAndGetProductOrderCount fallback:', err);
    return baseCount;
  }
}
