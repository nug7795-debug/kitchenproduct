import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

export async function GET() {
  try {
    const [globalRes, upiRes, merchantRes, pixelRes] = await Promise.all([
      supabaseAdmin.from('settings').select('*').eq('key', 'global_settings').maybeSingle(),
      supabaseAdmin.from('settings').select('*').eq('key', 'upi_settings').maybeSingle(),
      supabaseAdmin.from('settings').select('*').eq('key', 'merchant_upi').maybeSingle(),
      supabaseAdmin.from('settings').select('*').eq('key', 'pixel_settings').maybeSingle(),
    ]);

    if (globalRes.error) {
      console.error('Error fetching global settings:', globalRes.error);
      return NextResponse.json(
        { success: false, error: globalRes.error.message || 'Failed to load settings' },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        global_settings: globalRes.data?.value || null,
        upi_settings: upiRes.data?.value || null,
        merchant_upi: merchantRes.data?.value || null,
        pixel_settings: pixelRes.data?.value || null,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('GET /api/settings error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { settings } = body;

    if (!settings) {
      return NextResponse.json(
        { success: false, error: 'Settings payload is required' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const now = new Date().toISOString();
    const payment = settings.payment || {};
    const defaultUpi = (payment.upi || payment.merchantUpiId || '03400C123L@mairtel').trim();
    const upi2 = (payment.upi2 || defaultUpi).trim();
    const upi3 = (payment.upi3 || defaultUpi).trim();
    const payeeName = (payment.payeeName || 'Flipkart Payment').trim();
    const mccCode = (payment.mccCode || '4722').trim();

    const normalizedSettings = {
      ...settings,
      payment: {
        ...payment,
        upi: defaultUpi,
        upi2,
        upi3,
        payeeName,
        mccCode,
      },
    };

    // 1. Save global_settings
    const { error: globalErr } = await supabaseAdmin
      .from('settings')
      .upsert(
        {
          key: 'global_settings',
          value: normalizedSettings,
          updated_at: now,
        },
        { onConflict: 'key' }
      );

    if (globalErr) throw globalErr;

    // 2. Save upi_settings so upi endpoints stay synced
    const upiSettingsValue = {
      upi: defaultUpi,
      upi2,
      upi3,
      Gpay: true,
      Phonepe: true,
      Paytm: true,
      Bhim: true,
      WPay: true,
    };

    const { error: upiErr } = await supabaseAdmin
      .from('settings')
      .upsert(
        {
          key: 'upi_settings',
          value: upiSettingsValue,
          updated_at: now,
        },
        { onConflict: 'key' }
      );

    if (upiErr) throw upiErr;

    // 3. Save merchant_upi
    const merchantUpiValue = {
      mode: 'manual',
      upi_id: defaultUpi,
      merchant_code: mccCode,
      merchant_name: payeeName,
    };

    const { error: merchantErr } = await supabaseAdmin
      .from('settings')
      .upsert(
        {
          key: 'merchant_upi',
          value: merchantUpiValue,
          updated_at: now,
        },
        { onConflict: 'key' }
      );

    if (merchantErr) throw merchantErr;

    return NextResponse.json(
      {
        success: true,
        message: 'Payment and global configuration successfully updated.',
        global_settings: normalizedSettings,
        upi_settings: upiSettingsValue,
        merchant_upi: merchantUpiValue,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('POST /api/settings error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
