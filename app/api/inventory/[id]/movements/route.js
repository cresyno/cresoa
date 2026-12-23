import { NextResponse } from 'next/server'
import { supabase } from '../../../../../lib/supabaseClient'
import { supabaseAdmin } from '../../../../../lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

async function verifyAccess(user, businessId) {
  const { data: membership } = await supabaseAdmin
    .from('business_memberships').select('id')
    .eq('business_id', businessId).eq('user_id', user.id).maybeSingle()
  const { data: business } = await supabaseAdmin
    .from('businesses').select('owner_id').eq('id', businessId).single()
  return membership || business?.owner_id === user.id
}

export async function GET(req, { params }) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = params
    const url = new URL(req.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')

    const { data: item } = await supabaseAdmin
      .from('inventory_items').select('business_id').eq('id', id).single()
    if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    if (!(await verifyAccess(user, item.business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const from = (page - 1) * limit
    const to = from + limit - 1

    const { data: movements, count, error } = await supabaseAdmin
      .from('stock_movements')
      .select('*', { count: 'exact' })
      .eq('item_id', id)
      .order('created_at', { ascending: false })
      .range(from, to)
    if (error) throw new Error(error.message)

    return NextResponse.json({
      success: true,
      movements: movements || [],
      total: count || 0,
      page,
      hasMore: (count || 0) > from + limit,
    })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
