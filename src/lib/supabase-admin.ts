import { createD1SupabaseClient } from './d1-client';
import { getD1Database } from './d1-engine';

export const supabaseAdmin = createD1SupabaseClient();

/**
 * Store uploaded media bytes inside Cloudflare D1 `media_files` (5 GB free, unlimited egress)
 * and return a clean cached `/api/media/<id>` URL.
 */
export const uploadFile = async (
  bucket: string,
  path: string,
  fileBuffer: Buffer | ArrayBuffer | Uint8Array,
  contentType: string
) => {
  try {
    const db = await getD1Database();
    if (!db) {
      throw new Error('D1 database binding unavailable');
    }

    const bytes =
      fileBuffer instanceof Uint8Array
        ? fileBuffer
        : new Uint8Array(fileBuffer as ArrayBuffer);
    const base64 = Buffer.from(bytes).toString('base64');
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    await db
      .prepare(
        'INSERT INTO media_files (id, bucket, path, content_type, data_base64) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(id, bucket || 'kitchenproduct', path || id, contentType || 'image/jpeg', base64)
      .run();

    return `/api/media/${id}`;
  } catch (err: any) {
    console.warn('D1 media upload fallback:', err?.message || err);
    return '/uploads/product_ready_placeholder.png';
  }
};
