import { NextResponse } from 'next/server'
import { supabase } from '../../../../lib/supabaseClient'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'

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
    const { data: item, error } = await supabaseAdmin
      .from('inventory_items').select('*').eq('id', id).single()
    if (error || !item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    if (!(await verifyAccess(user, item.business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const { data: recentMovements } = await supabaseAdmin
      .from('stock_movements').select('*')
      .eq('item_id', id)
      .order('created_at', { ascending: false })
      .limit(5)

    return NextResponse.json({
      success: true,
      item,
      recentMovements: recentMovements || [],
    })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(req, { params }) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = params
    const { data: item, error: fetchError } = await supabaseAdmin
      .from('inventory_items').select('business_id').eq('id', id).single()
    if (fetchError || !item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    if (!(await verifyAccess(user, item.business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const body = await req.json()
    const updateData = {}
    if (body.item_name !== undefined) updateData.item_name = body.item_name.trim()
    if (body.item_type !== undefined) updateData.item_type = body.item_type
    if (body.category !== undefined) updateData.category = body.category
    if (body.sku !== undefined) updateData.sku = body.sku?.trim() || null
    if (body.unit !== undefined) updateData.unit = body.unit
    if (body.unit_cost !== undefined) updateData.unit_cost = Number(body.unit_cost) || 0
    if (body.selling_price !== undefined) updateData.selling_price = body.selling_price ? Number(body.selling_price) : null
    if (body.reorder_level !== undefined) updateData.reorder_level = body.reorder_level !== null ? Number(body.reorder_level) : null
    if (body.supplier !== undefined) updateData.supplier = body.supplier?.trim() || null
    if (body.notes !== undefined) updateData.notes = body.notes?.trim() || null
    if (body.image_url !== undefined) updateData.image_url = body.image_url || null

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from('inventory_items').update(updateData).eq('id', id).select().single()
    if (updateError) throw new Error(updateError.message)

    return NextResponse.json({ success: true, item: updated })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(req, { params }) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = params
    const { data: item, error: fetchError } = await supabaseAdmin
      .from('inventory_items').select('business_id').eq('id', id).single()
    if (fetchError || !item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    if (!(await verifyAccess(user, item.business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const { error: deleteError } = await supabaseAdmin
      .from('inventory_items').delete().eq('id', id)
    if (deleteError) throw new Error(deleteError.message)

    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
