import { NextRequest, NextResponse } from 'next/server';
import { executeD1Query, D1QueryDescriptor } from '@/lib/d1-engine';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as D1QueryDescriptor;
    if (!body || !body.table || !body.action) {
      return NextResponse.json(
        { data: null, error: { message: 'Invalid query descriptor' } },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const result = await executeD1Query(body);
    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err: any) {
    console.error('POST /api/db error:', err);
    return NextResponse.json(
      { data: null, error: { message: err?.message || 'Database error' } },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
