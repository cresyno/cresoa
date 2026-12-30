import { NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

const DEFAULT_FLAGS = {
  tessa_ai: true,
  homepage_banner: true,
};

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('platform_config')
      .select('value')
      .eq('key', 'feature_flags')
      .maybeSingle();

    const flags = (data && data.value && typeof data.value === 'object')
      ? { ...DEFAULT_FLAGS, ...data.value }
      : { ...DEFAULT_FLAGS };

    if (error) console.warn('platform_config read error:', error.message);

    return NextResponse.json(
      { success: true, flags },
      { headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } }
    );
  } catch (err) {
    return NextResponse.json(
      { success: true, flags: { ...DEFAULT_FLAGS }, _fallback: true },
      { status: 200, headers: { 'Cache-Control': 'public, max-age=60' } }
    );
  }
}
