// app/api/paystack/initiate/route.js

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { PLANS } from '../../../../lib/planLimits'

export const dynamic = 'force-dynamic'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  try {
    // Auth
    const authHeader = request.headers.get('authorization')
    if (!authHeader) {
      return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    }
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { businessId, planId, email } = await request.json()

    if (!businessId || !planId) {
      return NextResponse.json({ error: 'Missing required fields: businessId, planId' }, { status: 400 })
    }

    const plan = PLANS[planId]
    if (!plan) {
      return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 })
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY
    if (!secretKey) {
      return NextResponse.json({ error: 'Payment initiation failed – server configuration error' }, { status: 500 })
    }

    // Fetch business + verify ownership
    const { data: business, error: bizError } = await supabaseAdmin
      .from('businesses')
      .select('id, owner_id, plan, sector')
      .eq('id', businessId)
      .single()

    if (bizError || !business) {
      console.error('❌ Business not found for ID:', businessId, bizError)
      return NextResponse.json({ error: 'Business account not found. Please complete onboarding.' }, { status: 400 })
    }

    if (business.owner_id !== user.id) {
      const { data: membership } = await supabaseAdmin
        .from('business_memberships').select('id')
        .eq('business_id', businessId).eq('user_id', user.id).maybeSingle()
      if (!membership) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 })
      }
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL
    if (!appUrl) {
      return NextResponse.json({ error: 'App URL not configured' }, { status: 500 })
    }

    const sector = (business.sector || 'fashion').toLowerCase()

    const { data: historyRecord, error: insertError } = await supabaseAdmin
      .from('subscription_history')
      .insert({
        business_id: businessId,
        old_plan: business.plan || 'free',
        new_plan: planId,
        status: 'pending',
        amount_paid: plan.price,
        notes: `Payment initiated for ${plan.name} plan`,
      })
      .select()
      .single()

    if (insertError) {
      console.error('Failed to create subscription history:', insertError)
      return NextResponse.json({ error: 'Failed to initialize payment record' }, { status: 500 })
    }

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email || user.email,
        amount: plan.price * 100,
        currency: 'NGN',
        metadata: {
          business_id: businessId,
          plan: planId,
          plan_name: plan.name,
          platform: 'cresoa',
          history_id: historyRecord.id,
        },
        callback_url: `${appUrl}/dashboard/${sector}/billing`,
      }),
    })

    const data = await response.json()

    if (!data.status) {
      console.error('Paystack error:', data.message)
      await supabaseAdmin.from('subscription_history').delete().eq('id', historyRecord.id)
      return NextResponse.json({ error: data.message || 'Payment initiation failed' }, { status: 400 })
    }

    await supabaseAdmin
      .from('subscription_history')
      .update({ paystack_transaction_ref: data.data.reference })
      .eq('id', historyRecord.id)

    return NextResponse.json({
      status: 'success',
      authorization_url: data.data.authorization_url,
      reference: data.data.reference,
    })

  } catch (error) {
    console.error('Paystack initiate error:', error)
    return NextResponse.json({ error: 'Payment initiation failed: ' + error.message }, { status: 500 })
  }
}
