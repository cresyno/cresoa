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
    if (!businessId) return NextResponse.json({ error: 'business_id is required' }, { status: 400 });

    const { data: membership } = await supabaseAdmin.from('business_memberships').select('id').eq('business_id', businessId).eq('user_id', user.id).maybeSingle();
    const { data: business } = await supabaseAdmin.from('businesses').select('owner_id').eq('id', businessId).single();
    if (!membership && business?.owner_id !== user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const [payRes, ordRes, custRes] = await Promise.all([
      supabaseAdmin.from('payment_records').select('amount, created_at, order_id').eq('business_id', businessId),
      supabaseAdmin.from('orders').select('id, current_status, price, amount_paid, customer_id, created_at').eq('business_id', businessId),
      supabaseAdmin.from('customers').select('id, name, created_at').eq('business_id', businessId),
    ]);

    const payments = payRes.data || [];
    const orders = ordRes.data || [];
    const customers = custRes.data || [];

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    let totalRevenue = 0, monthRevenue = 0;
    for (const p of payments) {
      const amt = Number(p.amount || 0);
      totalRevenue += amt;
      if (new Date(p.created_at).getTime() >= monthStart) monthRevenue += amt;
    }

    const totalOrders = orders.length;
    let completedOrders = 0, inProgressOrders = 0, pendingOrders = 0;
    const statusCounts = {};
    for (const o of orders) {
      const s = o.current_status || 'unknown';
      statusCounts[s] = (statusCounts[s] || 0) + 1;
      const sl = s.toLowerCase();
      if (sl === 'completed' || sl === 'delivered') completedOrders++;
      else if (sl === 'draft' || sl === 'pending') pendingOrders++;
      else inProgressOrders++;
    }
    const orderStatus = Object.entries(statusCounts)
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count);

    const totalPrice = orders.reduce((sum, o) => sum + Number(o.price || 0), 0);
    const avgOrderValue = totalOrders > 0 ? Math.round(totalPrice / totalOrders) : 0;

    const trendMap = {};
    const monthLabels = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-NG', { month: 'short' });
      trendMap[key] = 0;
      monthLabels.push({ key, label });
    }
    for (const p of payments) {
      const d = new Date(p.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (key in trendMap) trendMap[key] += Number(p.amount || 0);
    }
    const monthlyTrend = monthLabels.map(m => ({ month: m.key, label: m.label, revenue: trendMap[m.key] }));

    const custSpend = {};
    for (const o of orders) {
      if (!o.customer_id) continue;
      custSpend[o.customer_id] = (custSpend[o.customer_id] || 0) + Number(o.amount_paid || 0);
    }
    const custMap = Object.fromEntries(customers.map(c => [c.id, c.name]));
    const topCustomers = Object.entries(custSpend)
      .map(([id, total]) => ({
        id,
        name: custMap[id] || 'Unknown',
        total_spent: total,
        orders_count: orders.filter(o => o.customer_id === id).length,
      }))
      .sort((a, b) => b.total_spent - a.total_spent)
      .slice(0, 5);

    let newCustomersMonth = 0;
    for (const c of customers) {
      if (new Date(c.created_at).getTime() >= monthStart) newCustomersMonth++;
    }

    return NextResponse.json({
      success: true,
      stats: {
        total_revenue: totalRevenue,
        month_revenue: monthRevenue,
        total_orders: totalOrders,
        completed_orders: completedOrders,
        in_progress_orders: inProgressOrders,
        pending_orders: pendingOrders,
        total_customers: customers.length,
        new_customers_month: newCustomersMonth,
        avg_order_value: avgOrderValue,
      },
      order_status: orderStatus,
      monthly_trend: monthlyTrend,
      top_customers: topCustomers,
    });
  } catch (err) {
    console.error('Analytics API error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
