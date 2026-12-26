import { NextResponse } from 'next/server'
import { supabase } from '../../../../lib/supabaseClient'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'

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
      'bank_name', 'account_number', 'account_name',
      'cac_number', 'tin_number', 'payment_terms',
    ]

    const update = {}
    updatable.forEach(field => {
      if (body[field] !== undefined) {
        update[field] = typeof body[field] === 'string' ? body[field].trim() || null : body[field]
      }
    })

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
    }

    if (update.account_number !== undefined && update.account_number) {
      if (!/^\d{10}$/.test(update.account_number)) {
        return NextResponse.json({ error: 'Account number must be 10 digits' }, { status: 400 })
      }
    }

    const { data: updated, error } = await supabaseAdmin
      .from('businesses').update(update).eq('id', business_id).select().single()
    if (error) throw new Error(error.message)

    return NextResponse.json({ success: true, business: updated })
  } catch (err) {
    console.error('Bank PATCH error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
