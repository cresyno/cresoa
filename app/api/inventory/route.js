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
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '15')
    const search = url.searchParams.get('search') || ''
    const status = url.searchParams.get('status') || 'all'
    const category = url.searchParams.get('category') || ''
    const supplier = url.searchParams.get('supplier') || ''
    const sort = url.searchParams.get('sort') || 'recent'

    if (!businessId) return NextResponse.json({ error: 'business_id is required' }, { status: 400 })
    if (!(await verifyAccess(user, businessId))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const { data: allItems, error: fetchError } = await supabaseAdmin
      .from('inventory_items').select('*').eq('business_id', businessId)
    if (fetchError) throw new Error(fetchError.message)

    const items = allItems || []

    // Stats across ALL items
    const stats = { total: items.length, low: 0, out: 0, value: 0 }
    items.forEach(i => {
      const qty = Number(i.quantity_on_hand || 0)
      const threshold = Number(i.reorder_level ?? 20)
      if (qty <= 0) stats.out++
      else if (qty <= threshold) stats.low++
      stats.value += qty * Number(i.unit_cost || 0)
    })

    // Filter
    let filtered = items
    if (search) {
      const q = search.toLowerCase()
      filtered = filtered.filter(i =>
        i.item_name?.toLowerCase().includes(q) ||
        i.sku?.toLowerCase().includes(q) ||
        i.supplier?.toLowerCase().includes(q)
      )
    }
    if (category) filtered = filtered.filter(i => i.category === category)
    if (supplier) filtered = filtered.filter(i => i.supplier === supplier)
    if (status === 'low') {
      filtered = filtered.filter(i => {
        const qty = Number(i.quantity_on_hand || 0)
        const th = Number(i.reorder_level ?? 20)
        return qty > 0 && qty <= th
      })
    } else if (status === 'out') {
      filtered = filtered.filter(i => Number(i.quantity_on_hand || 0) <= 0)
    }

    // Sort
    if (sort === 'name') filtered.sort((a, b) => (a.item_name || '').localeCompare(b.item_name || ''))
    else if (sort === 'low_first') filtered.sort((a, b) => Number(a.quantity_on_hand) - Number(b.quantity_on_hand))
    else if (sort === 'value') filtered.sort((a, b) => Number(b.unit_cost) - Number(a.unit_cost))
    else filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

    const total = filtered.length
    const from = (page - 1) * limit
    const slice = filtered.slice(from, from + limit)

    return NextResponse.json({
      success: true,
      items: slice,
      stats,
      total,
      page,
      hasMore: from + limit < total,
    })
  } catch (err) {
    console.error('Inventory GET error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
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
    const {
      business_id, item_name, item_type = 'material', category, sku, unit = 'pieces',
      quantity_on_hand, unit_cost, selling_price, reorder_level,
      supplier, notes, image_url,
    } = body

    if (!business_id || !item_name || !category) {
      return NextResponse.json({ error: 'business_id, item_name, category required' }, { status: 400 })
    }
    if (!(await verifyAccess(user, business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    let finalSku = sku?.trim() || null
    if (!finalSku) {
      const prefix = item_type === 'product' ? 'PRD' : 'MAT'
      const rand = Math.random().toString(36).substring(2, 6).toUpperCase()
      finalSku = `${prefix}-${rand}`
    }

    const { data: item, error: insertError } = await supabaseAdmin
      .from('inventory_items')
      .insert({
        business_id,
        item_name: item_name.trim(),
        item_type,
        category,
        sku: finalSku,
        unit,
        quantity_on_hand: Number(quantity_on_hand) || 0,
        unit_cost: Number(unit_cost) || 0,
        selling_price: selling_price ? Number(selling_price) : null,
        reorder_level: reorder_level !== undefined && reorder_level !== null ? Number(reorder_level) : null,
        supplier: supplier?.trim() || null,
        notes: notes?.trim() || null,
        image_url: image_url || null,
      })
      .select().single()
    if (insertError) throw new Error(insertError.message)

    if (Number(quantity_on_hand) > 0) {
      await supabaseAdmin.from('stock_movements').insert({
        business_id,
        item_id: item.id,
        movement_type: 'in',
        quantity_change: Number(quantity_on_hand),
        quantity_before: 0,
        quantity_after: Number(quantity_on_hand),
        reason: 'Initial stock',
        notes: 'Added with item creation',
        performed_by: user.id,
      })
    }

    return NextResponse.json({ success: true, item })
  } catch (err) {
    console.error('Inventory POST error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
