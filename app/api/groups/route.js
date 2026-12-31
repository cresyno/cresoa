import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabaseClient';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';
import { isFeatureAvailable } from '../../../lib/planLimits';

const fail = (error, status) => NextResponse.json({ error }, { status });

export async function GET(req) {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) return fail('Unauthorized', 401);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return fail('Unauthorized', 401);

    let { data: business } = await supabaseAdmin
      .from('businesses').select('id, plan').eq('owner_id', user.id).limit(1).maybeSingle();
    if (!business) {
      const { data: member } = await supabaseAdmin
        .from('business_memberships').select('business_id').eq('user_id', user.id).limit(1).maybeSingle();
      if (member) {
        ({ data: business } = await supabaseAdmin
          .from('businesses').select('id, plan').eq('id', member.business_id).maybeSingle());
      }
    }
    if (!business) return fail('Business not found', 404);
    if (!isFeatureAvailable(business.plan || 'free', 'groups')) return fail('PLAN_LOCKED', 403);

    const id = new URL(req.url).searchParams.get('id');
    if (id) {
      const { data: group } = await supabaseAdmin
        .from('group_orders')
        .select('id, group_name, due_date, coordinator:coordinator_customer_id(name, phone)')
        .eq('id', id).eq('business_id', business.id).maybeSingle();
      if (!group) return fail('Group not found', 404);
      const { data: members, error: membersError } = await supabaseAdmin
        .from('orders')
        .select('id, title, price, amount_paid, current_status, customer:customer_id(name, phone)')
        .eq('group_order_id', id).eq('business_id', business.id)
        .order('created_at', { ascending: false });
      if (membersError) throw membersError;
      return NextResponse.json({ success: true, group, members });
    }

    const { data: groups, error } = await supabaseAdmin
      .from('group_orders')
      .select('id, group_name, due_date, status, created_at, coordinator:coordinator_customer_id(name, phone)')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false });
    if (error) throw error;

    const orders = [];
    for (let from = 0; ; from += 1000) {
      const { data, error: ordersError } = await supabaseAdmin
        .from('orders')
        .select('id, group_order_id, price, amount_paid, current_status')
        .eq('business_id', business.id)
        .not('group_order_id', 'is', null)
        .order('id')
        .range(from, from + 999);
      if (ordersError) throw ordersError;
      orders.push(...data);
      if (data.length < 1000) break;
    }

    const result = groups.map((g) => {
      const rows = orders.filter((o) => o.group_order_id === g.id);
      const delivered = rows.filter((o) => ['delivered', 'completed'].includes(String(o.current_status).toLowerCase())).length;
      const balance = rows.reduce((t, o) => t + Math.max(0, Number(o.price || 0) - Number(o.amount_paid || 0)), 0);
      let stage = 'Collecting Measurements';
      if (rows.length) stage = delivered === rows.length ? 'Completed' : delivered ? 'Sewing/Ready' : 'In Production';
      return { ...g, members: rows.length, delivered, balance, stage };
    });

    return NextResponse.json({ success: true, groups: result });
  } catch (err) {
    console.error('GET groups error:', err);
    return fail('Internal server error', 500);
  }
}
