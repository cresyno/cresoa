import { NextResponse } from 'next/server'
import { supabase } from '../../../../lib/supabaseClient'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import { getPlan, getPlanStatusMessage } from '../../../../lib/planLimits'
import { enforceBetaExpiry } from '../../../../lib/enforceBetaExpiry'

export const dynamic = 'force-dynamic'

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
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const url = new URL(req.url)
    const businessId = url.searchParams.get('business_id')
    if (!businessId) return NextResponse.json({ error: 'business_id is required' }, { status: 400 })
    if (!(await verifyAccess(user, businessId))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    let { data: business } = await supabaseAdmin
      .from('businesses')
      .select('id, plan, plan_status, subscription_expires_at, trial_ends_at, trial_starts_at, beta_expires_at, last_payment_date')
      .eq('id', businessId)
      .single()

    // Enforce beta expiry lazily on read
    business = await enforceBetaExpiry(supabaseAdmin, business)

    const { data: history } = await supabaseAdmin
      .from('subscription_history')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .limit(20)

    const plan = getPlan(business?.plan || 'free')
    const statusInfo = getPlanStatusMessage(business)

    return NextResponse.json({
      success: true,
      business,
      plan,
      status: statusInfo,
      history: history || [],
    })
  } catch (err) {
    console.error('Subscription status error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
