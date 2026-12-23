import { NextResponse } from 'next/server'
import { supabase } from '../../../lib/supabaseClient'
import { supabaseAdmin } from '../../../lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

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

    const { data: categories, error } = await supabaseAdmin
      .from('inventory_categories').select('*')
      .eq('business_id', businessId)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })
    if (error) throw new Error(error.message)

    return NextResponse.json({ success: true, categories: categories || [] })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 })
  }
}

export async function POST(req) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { business_id, name } = body
    if (!business_id || !name?.trim()) return NextResponse.json({ error: 'business_id and name required' }, { status: 400 })
    if (!(await verifyAccess(user, business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const { data: category, error } = await supabaseAdmin
      .from('inventory_categories')
      .insert({ business_id, name: name.trim() })
      .select().single()
    if (error) {
      if (error.code === '23505') return NextResponse.json({ error: 'Category already exists' }, { status: 409 })
      throw new Error(error.message)
    }

    return NextResponse.json({ success: true, category })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 })
  }
}
