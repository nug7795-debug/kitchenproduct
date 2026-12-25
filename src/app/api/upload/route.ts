import { NextRequest, NextResponse } from 'next/server';
import { uploadFile } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const filename = formData.get('filename') as string;
    const bucket = (formData.get('bucket') as string) || 'kitchenproduct';
    const folder = (formData.get('folder') as string) || '';

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    // D1 row payload limit is ~1 MB; keep base64 safely under 1 MB (~700 KB binary)
    if (file.size > 720 * 1024) {
      return NextResponse.json(
        { success: false, error: 'Image too large for free D1 storage (max ~700 KB).' },
        { status: 413 }
      );
    }

    const targetFilename =
      filename || `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const targetPath = folder ? `${folder}/${targetFilename}` : targetFilename;

    const buffer = Buffer.from(await file.arrayBuffer());
    const rawVariant400 = formData.get('variant400');
    let variant400: { buffer: Buffer; contentType: string } | undefined;
    if (rawVariant400 instanceof File && rawVariant400.size > 0 && rawVariant400.size <= 720 * 1024) {
      variant400 = {
        buffer: Buffer.from(await rawVariant400.arrayBuffer()),
        contentType: rawVariant400.type || 'image/webp',
      };
    }

    const publicUrl = await uploadFile(
      bucket,
      targetPath,
      buffer,
      file.type || 'image/jpeg',
      variant400
    );

    return NextResponse.json({
      success: true,
      publicUrl,
    });
  } catch (err: any) {
    console.error('Upload API Error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
