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

export async function POST(req, { params }) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = params
    const { data: item, error: fetchError } = await supabaseAdmin
      .from('inventory_items').select('*').eq('id', id).single()
    if (fetchError || !item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    if (!(await verifyAccess(user, item.business_id))) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const body = await req.json()
    const { movement_type, quantity, reason, notes } = body

    if (!movement_type || !['in', 'out', 'adjustment'].includes(movement_type)) {
      return NextResponse.json({ error: 'Invalid movement type' }, { status: 400 })
    }
    const qty = Number(quantity)
    if (!Number.isFinite(qty) || qty <= 0) {
      return NextResponse.json({ error: 'Quantity must be a positive number' }, { status: 400 })
    }
    if (!reason) return NextResponse.json({ error: 'Reason is required' }, { status: 400 })

    const quantityBefore = Number(item.quantity_on_hand || 0)
    let quantityChange, quantityAfter

    if (movement_type === 'in') {
      quantityChange = qty
      quantityAfter = quantityBefore + qty
    } else if (movement_type === 'out') {
      if (qty > quantityBefore) {
        return NextResponse.json({ error: 'Cannot remove more than available stock' }, { status: 400 })
      }
      quantityChange = -qty
      quantityAfter = quantityBefore - qty
    } else {
      quantityChange = qty - quantityBefore
      quantityAfter = qty
    }

    const { data: movement, error: movError } = await supabaseAdmin
      .from('stock_movements')
      .insert({
        business_id: item.business_id,
        item_id: id,
        movement_type,
        quantity_change: quantityChange,
        quantity_before: quantityBefore,
        quantity_after: quantityAfter,
        reason,
        notes: notes?.trim() || null,
        performed_by: user.id,
      })
      .select().single()
    if (movError) throw new Error(movError.message)

    const { error: updateError } = await supabaseAdmin
      .from('inventory_items').update({ quantity_on_hand: quantityAfter }).eq('id', id)
    if (updateError) throw new Error(updateError.message)

    return NextResponse.json({
      success: true,
      movement,
      quantity_after: quantityAfter,
    })
  } catch (err) {
    console.error('Adjust POST error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
