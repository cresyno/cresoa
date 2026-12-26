import { NextResponse } from 'next/server'
import { supabase } from '../../../../lib/supabaseClient'
import { paystack } from '../../../../lib/payments'

export const dynamic = 'force-dynamic'

export async function GET(req) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const url = new URL(req.url)
    const accountNumber = url.searchParams.get('account_number')
    const bankCode = url.searchParams.get('bank_code')

    if (!accountNumber || !/^\d{10}$/.test(accountNumber)) {
      return NextResponse.json({ error: 'Account number must be 10 digits' }, { status: 400 })
    }
    if (!bankCode) {
      return NextResponse.json({ error: 'Bank code is required' }, { status: 400 })
    }

    const r = await paystack(`/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`)

    if (!r.ok || !r.json?.data?.account_name) {
      return NextResponse.json(
        { error: r.json?.message || 'Could not resolve account name. Check bank and number.' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      account_name: r.json.data.account_name,
      account_number: r.json.data.account_number,
    })
  } catch (err) {
    console.error('Resolve-account error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
