import { NextResponse } from 'next/server'
import { supabase } from '../../../lib/supabaseClient'
import { supabaseAdmin } from '../../../lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

const DEFAULT_UNITS = ['Pieces','Metres','Rolls','Boxes','Yards','Kg','Litres','Packs']

async function verifyAccess(user, businessId) {
  const { data: membership } = await supabaseAdmin
    .from('business_memberships').select('id')
    .eq('business_id', businessId).eq('user_id', user.id).maybeSingle()
  const { data: business } = await supabaseAdmin
    .from('businesses').select('owner_id').eq('id', businessId).single()
  return membership || business?.owner_id === user.id
}

export async function GET(req) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const url = new URL(req.url)
    const businessId = url.searchParams.get('business_id')
    if (!businessId) return NextResponse.json({ error: 'business_id is required' }, { status: 400 })
    if (!(await verifyAccess(user, businessId))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const { data: settings } = await supabaseAdmin
      .from('inventory_settings').select('*').eq('business_id', businessId).maybeSingle()

    return NextResponse.json({
      success: true,
      settings: settings || { default_threshold: 20, units: DEFAULT_UNITS },
    })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 })
  }
}

export async function PATCH(req) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { business_id, default_threshold, units } = body
    if (!business_id) return NextResponse.json({ error: 'business_id is required' }, { status: 400 })
    if (!(await verifyAccess(user, business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const upsertData = {
      business_id,
      updated_at: new Date().toISOString(),
    }
    if (default_threshold !== undefined) upsertData.default_threshold = Number(default_threshold)
    if (units !== undefined) upsertData.units = units

    const { data, error } = await supabaseAdmin
      .from('inventory_settings').upsert(upsertData, { onConflict: 'business_id' }).select().single()
    if (error) throw new Error(error.message)

    return NextResponse.json({ success: true, settings: data })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 })
  }
}
