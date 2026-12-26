import { NextResponse } from 'next/server'
import { supabase } from '../../../lib/supabaseClient'
import { supabaseAdmin } from '../../../lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

async function getAuthUser(req) {
  const authHeader = req.headers.get('authorization')
  if (!authHeader) return { error: 'Missing authorization header', status: 401 }
  const token = authHeader.replace('Bearer ', '')
  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return { error: 'Unauthorized', status: 401 }
  return { user }
}

async function verifyAccess(user, businessId) {
  const { data: membership } = await supabaseAdmin
    .from('business_memberships').select('id')
    .eq('business_id', businessId).eq('user_id', user.id).maybeSingle()
  const { data: business } = await supabaseAdmin
    .from('businesses').select('owner_id').eq('id', businessId).single()
  return !!(membership || business?.owner_id === user.id)
}

export async function GET(req) {
  try {
    const auth = await getAuthUser(req)
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status })
    const user = auth.user

    const url = new URL(req.url)
    const businessId = url.searchParams.get('business_id')
    if (!businessId) return NextResponse.json({ error: 'business_id is required' }, { status: 400 })
    if (!(await verifyAccess(user, businessId))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const { data: business, error: bizErr } = await supabaseAdmin
      .from('businesses').select('*').eq('id', businessId).single()
    if (bizErr || !business) return NextResponse.json({ error: 'Business not found' }, { status: 404 })

    const { data: payout } = await supabaseAdmin
      .from('merchant_payout_accounts').select('*').eq('business_id', businessId).maybeSingle()

    const paymentEnabled = payout?.status === 'active' && !!payout?.paystack_subaccount_code

    return NextResponse.json({
      success: true,
      business,
      payout: payout ? {
        status: payout.status,
        bank_code: payout.bank_code,
        account_number: payout.account_number,
        paystack_subaccount_code: payout.paystack_subaccount_code,
        payout_mode: payout.payout_mode,
      } : null,
      payment_enabled: paymentEnabled,
    })
  } catch (err) {
    console.error('Settings GET error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(req) {
  try {
    const auth = await getAuthUser(req)
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status })
    const user = auth.user

    const body = await req.json()
    const { business_id } = body
    if (!business_id) return NextResponse.json({ error: 'business_id is required' }, { status: 400 })
    if (!(await verifyAccess(user, business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const updatable = [
      'name', 'phone', 'whatsapp', 'email', 'address', 'description', 'logo_url',
      'facebook', 'instagram', 'tiktok', 'youtube', 'linkedin', 'google_business',
      'tracking_primary_color', 'tracking_bg_color', 'tracking_logo_url',
      'tracking_welcome_message', 'tracking_footer_message',
    ]

    const update = {}
    updatable.forEach(field => {
      if (body[field] !== undefined) {
        update[field] = typeof body[field] === 'string' ? body[field].trim() || null : body[field]
      }
    })

    if (update.name !== undefined && (!update.name || !update.name.trim())) {
      return NextResponse.json({ error: 'Business name cannot be empty' }, { status: 400 })
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from('businesses').update(update).eq('id', business_id).select().single()
    if (updateError) throw new Error(updateError.message)

    return NextResponse.json({ success: true, business: updated })
  } catch (err) {
    console.error('Settings PATCH error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
