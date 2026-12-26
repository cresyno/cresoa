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
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '15');
    
    if (!businessId) return NextResponse.json({ error: 'business_id is required' }, { status: 400 });

    // ─── VERIFY ACCESS ───
    const { data: membership } = await supabaseAdmin.from('business_memberships').select('id').eq('business_id', businessId).eq('user_id', user.id).maybeSingle();
    const { data: business } = await supabaseAdmin.from('businesses').select('owner_id').eq('id', businessId).single();
    
    if (!membership && business?.owner_id !== user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Calculate offset for pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // ─── 1. Fetch Manual Orders ───
    const { data: manualOrders, error: manualError } = await supabaseAdmin
      .from('orders')
      .select(`*, customers (id, name, phone)`)
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (manualError) throw new Error(manualError.message);

    const formattedManualOrders = (manualOrders || []).map(o => ({
      ...o,
      source: o.source === 'website' ? 'website' : 'manual' 
    }));

    // ─── 2. Fetch Website Orders ───
    const { data: websiteOrders, error: websiteError } = await supabaseAdmin
      .from('public_orders')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (websiteError) throw new Error(websiteError.message);

    const formattedWebsiteOrders = (websiteOrders || []).map(o => {
      let title = 'Website Order';
      if (o.items && Array.isArray(o.items) && o.items.length > 0) {
        title = o.items[0].name;
        if (o.items.length > 1) title += ` +${o.items.length - 1} more`;
      }
      return {
        id: o.id,
        title: title,
        price: o.total_amount || 0,
        amount_paid: 0,
        current_status: o.status === 'new' ? 'Order placed' : o.status,
        created_at: o.created_at,
        source: 'website',
        customers: { name: o.customer_name || 'Guest Customer', phone: o.customer_phone || '' }
      };
    });

    // ─── 3. Merge & Sort ───
    const allOrders = [...formattedManualOrders, ...formattedWebsiteOrders].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    const hasMore = (manualOrders?.length === limit) || (websiteOrders?.length === limit);

    return NextResponse.json({ success: true, orders: allOrders, hasMore });
  } catch (err) {
    console.error('Orders API error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// ─── POST (Manual creation) ───
export async function POST(req) {
  try {
    const { getPlanLimits, getPlan } = await import('../../../lib/planLimits');
    const { enforceBetaExpiry } = await import('../../../lib/enforceBetaExpiry');

    const authHeader = req.headers.get('authorization');
    if (!authHeader) return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 });
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { business_id, customer_id, customer_name, customer_phone, customer_email, title, price, amount_paid, due_date, current_status, notes, category, quantity, fabric, fitting_date, event_date, measurements } = body;

    if (!business_id || !title || price === undefined) return NextResponse.json({ error: 'Business ID, title, and price are required' }, { status: 400 });

    const { data: membership } = await supabaseAdmin.from('business_memberships').select('id').eq('business_id', business_id).eq('user_id', user.id).maybeSingle();
    let { data: business } = await supabaseAdmin.from('businesses').select('id, owner_id, plan, beta_expires_at').eq('id', business_id).single();
    if (!membership && business?.owner_id !== user.id) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    business = await enforceBetaExpiry(supabaseAdmin, business);

    const planId = business?.plan || 'free';
    const limit = getPlanLimits(planId).orders;
    if (isFinite(limit)) {
      const { count } = await supabaseAdmin
        .from('orders').select('*', { count: 'exact', head: true })
        .eq('business_id', business_id);
      if ((count || 0) >= limit) {
        return NextResponse.json({
          error: `You've reached the ${limit}-order limit on the ${getPlan(planId).name} plan. Upgrade to add more.`,
          code: 'LIMIT_REACHED',
          resource: 'orders',
          limit,
          current: count || 0,
          plan: planId,
        }, { status: 403 });
      }
    }

    let finalCustomerId = customer_id || null;
    if (!customer_id && customer_name) {
      const { data: newCustomer, error: custError } = await supabaseAdmin.from('customers').insert({ business_id, name: customer_name, phone: customer_phone || null, email: customer_email || null }).select().single();
      if (custError) return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
      finalCustomerId = newCustomer.id;
    }

    const { data: order, error: insertError } = await supabaseAdmin.from('orders').insert({
      business_id, customer_id: finalCustomerId, title, price: parseFloat(price) || 0, amount_paid: parseFloat(amount_paid) || 0, due_date: due_date || null, current_status: current_status || 'Order placed', notes: notes || null, category: category || null, quantity: parseInt(quantity) || 1, fabric: fabric || null, fitting_date: fitting_date || null, event_date: event_date || null, measurements: measurements || null, source: 'manual'
    }).select().single();

    if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

    await supabaseAdmin.from('business_activity_logs').insert({ business_id, performed_by: user.id, action: 'order_created', details: { title, order_id: order.id } });

    return NextResponse.json({ success: true, order });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
