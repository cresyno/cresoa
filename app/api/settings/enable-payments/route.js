import { NextResponse } from 'next/server'
import { supabase } from '../../../../lib/supabaseClient'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import { getUsablePayout, paystack } from '../../../../lib/payments'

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

export async function POST(req) {
  try {
    const auth = await getAuthUser(req)
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status })
    const user = auth.user

    const body = await req.json()
    const { business_id, bank_code, account_number, bank_name, payment_terms } = body

    if (!business_id) return NextResponse.json({ error: 'business_id is required' }, { status: 400 })
    if (!(await verifyAccess(user, business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    if (!bank_code) return NextResponse.json({ error: 'bank_code is required' }, { status: 400 })
    if (!account_number || !/^\d{10}$/.test(account_number)) {
      return NextResponse.json({ error: 'Valid 10-digit account number is required' }, { status: 400 })
    }
    if (!bank_name) return NextResponse.json({ error: 'bank_name is required' }, { status: 400 })

    // ─── Server-side re-resolve — authoritative name from Paystack ───
    // Protects against tampered requests + stale client data
    const r = await paystack(`/bank/resolve?account_number=${encodeURIComponent(account_number)}&bank_code=${encodeURIComponent(bank_code)}`)
    if (!r.ok || !r.json?.data?.account_name) {
      return NextResponse.json({
        error: r.json?.message || 'Account could not be verified with your bank. Check bank and account number.',
      }, { status: 400 })
    }
    const resolvedAccountName = r.json.data.account_name

    // 1. Save bank details to businesses
    const bizUpdate = {
      bank_name: bank_name.trim(),
      account_number: account_number.trim(),
      account_name: resolvedAccountName,
    }
    if (payment_terms !== undefined) bizUpdate.payment_terms = payment_terms?.trim() || null

    const { error: bizErr } = await supabaseAdmin
      .from('businesses').update(bizUpdate).eq('id', business_id)
    if (bizErr) throw new Error(bizErr.message)

    // 2. Upsert merchant_payout_accounts
    const { data: existing } = await supabaseAdmin
      .from('merchant_payout_accounts').select('*').eq('business_id', business_id).maybeSingle()

    const isDifferentBank = existing && (
      existing.bank_code !== bank_code.trim() ||
      existing.account_number !== account_number.trim()
    )

    if (existing) {
      const payoutUpdate = {
        bank_code: bank_code.trim(),
        account_number: account_number.trim(),
        status: 'active',
        payout_mode: 'direct',
        updated_at: new Date().toISOString(),
      }
      if (isDifferentBank) {
        payoutUpdate.key_fingerprint = null
        payoutUpdate.paystack_subaccount_code = null
      }
      const { error: updErr } = await supabaseAdmin
        .from('merchant_payout_accounts').update(payoutUpdate).eq('business_id', business_id)
      if (updErr) throw new Error(updErr.message)
    } else {
      const { error: insErr } = await supabaseAdmin
        .from('merchant_payout_accounts').insert({
          business_id,
          bank_code: bank_code.trim(),
          account_number: account_number.trim(),
          status: 'active',
          payout_mode: 'direct',
        })
      if (insErr) throw new Error(insErr.message)
    }

    // 3. Trigger Paystack subaccount
    const payout = await getUsablePayout(business_id)
    if (!payout || !payout.paystack_subaccount_code) {
      return NextResponse.json({
        error: 'Paystack rejected the subaccount creation. Verify bank details and try again.',
      }, { status: 502 })
    }

    return NextResponse.json({
      success: true,
      subaccount_code: payout.paystack_subaccount_code,
      bank_code: payout.bank_code,
      account_number: payout.account_number,
      account_name: resolvedAccountName,
      payment_enabled: true,
    })
  } catch (err) {
    console.error('Enable payments error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
