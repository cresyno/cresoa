import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabaseClient';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';

export async function GET(req) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 });
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const url = new URL(req.url);
    const businessId = url.searchParams.get('business_id');
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '15', 10)));
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');

    if (!businessId) return NextResponse.json({ error: 'business_id is required' }, { status: 400 });

    const { data: membership } = await supabaseAdmin.from('business_memberships').select('id').eq('business_id', businessId).eq('user_id', user.id).maybeSingle();
    const { data: business } = await supabaseAdmin.from('businesses').select('owner_id').eq('id', businessId).single();
    if (!membership && business?.owner_id !== user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    let listQuery = supabaseAdmin.from('payment_records').select('*').eq('business_id', businessId);
    if (from) listQuery = listQuery.gte('created_at', from);
    if (to) listQuery = listQuery.lte('created_at', to);
    const start = (page - 1) * limit;
    const { data: records, error: listErr } = await listQuery
      .order('created_at', { ascending: false })
      .range(start, start + limit - 1);
    if (listErr) return NextResponse.json({ error: listErr.message }, { status: 500 });

    const hasMore = (records?.length || 0) === limit;

    const orderIds = [...new Set((records || []).map(r => r.order_id).filter(Boolean))];
    let orders = [];
    if (orderIds.length) {
      const { data: o } = await supabaseAdmin.from('orders').select('id, title, customer_id').in('id', orderIds);
      orders = o || [];
    }
    const customerIds = [...new Set(orders.map(o => o.customer_id).filter(Boolean))];
    let customers = [];
    if (customerIds.length) {
      const { data: c } = await supabaseAdmin.from('customers').select('id, name').in('id', customerIds);
      customers = c || [];
    }
    const orderMap = Object.fromEntries(orders.map(o => [o.id, o]));
    const customerMap = Object.fromEntries(customers.map(c => [c.id, c]));

    const payments = (records || []).map(r => {
      const order = orderMap[r.order_id];
      const cust = order ? customerMap[order.customer_id] : null;
      return { ...r, order_title: order?.title || null, customer_name: cust?.name || null };
    });

    const { data: allRows } = await supabaseAdmin.from('payment_records').select('amount, created_at').eq('business_id', businessId);
    let total = 0, thisMonth = 0, count = 0;
    if (allRows) {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      for (const row of allRows) {
        const amt = Number(row.amount || 0);
        total += amt; count += 1;
        if (new Date(row.created_at).getTime() >= monthStart) thisMonth += amt;
      }
    }

    return NextResponse.json({ success: true, payments, hasMore, stats: { total, this_month: thisMonth, count } });
  } catch (err) {
    console.error('Payments API error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
