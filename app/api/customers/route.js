import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabaseClient';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';

// ─── GET: Fetch paginated customers with their order stats ───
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

    // Verify access
    const { data: membership } = await supabaseAdmin.from('business_memberships').select('id').eq('business_id', businessId).eq('user_id', user.id).maybeSingle();
    const { data: business } = await supabaseAdmin.from('businesses').select('owner_id').eq('id', businessId).single();
    if (!membership && business?.owner_id !== user.id) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    // Calculate offset
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // 1. Fetch paginated customers
    const { data: customers, error: fetchError } = await supabaseAdmin
      .from('customers')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (fetchError) throw new Error(fetchError.message);

    if (!customers || customers.length === 0) {
      return NextResponse.json({ success: true, customers: [], hasMore: false });
    }

    // 2. N+1 Fix: Fetch orders for ONLY these 15 customers in a single query
    const customerIds = customers.map(c => c.id);
    const { data: orders } = await supabaseAdmin
      .from('orders')
      .select('customer_id, price, amount_paid, created_at')
      .in('customer_id', customerIds);

    // 3. Aggregate stats in memory
    const now = new Date();
    const ninetyDaysAgo = new Date(now.setDate(now.getDate() - 90));

    const customersWithStats = customers.map(customer => {
      const customerOrders = orders?.filter(o => o.customer_id === customer.id) || [];
      
      let totalSpent = 0;
      let totalOwing = 0;
      let hasRecentOrder = false;

      customerOrders.forEach(o => {
        totalSpent += Number(o.amount_paid || 0);
        totalOwing += Math.max(0, Number(o.price || 0) - Number(o.amount_paid || 0));
        if (new Date(o.created_at) >= ninetyDaysAgo) hasRecentOrder = true;
      });

      const isActive = hasRecentOrder || totalOwing > 0;

      return {
        ...customer,
        orderCount: customerOrders.length,
        totalSpent,
        totalOwing,
        isActive
      };
    });

    return NextResponse.json({ 
      success: true, 
      customers: customersWithStats, 
      hasMore: customers.length === limit 
    });

  } catch (err) {
    console.error('GET customers error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// ─── POST: Create a new customer ───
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
    const { business_id, name, phone, email } = body;

    if (!business_id || !name || !phone) {
      return NextResponse.json({ error: 'Business ID, name, and phone are required' }, { status: 400 });
    }

    const { data: membership } = await supabaseAdmin.from('business_memberships').select('id').eq('business_id', business_id).eq('user_id', user.id).maybeSingle();
    let { data: business } = await supabaseAdmin.from('businesses').select('id, owner_id, plan, beta_expires_at').eq('id', business_id).single();
    if (!membership && business?.owner_id !== user.id) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    business = await enforceBetaExpiry(supabaseAdmin, business);

    const planId = business?.plan || 'free';
    const limit = getPlanLimits(planId).customers;
    if (isFinite(limit)) {
      const { count } = await supabaseAdmin
        .from('customers').select('*', { count: 'exact', head: true })
        .eq('business_id', business_id);
      if ((count || 0) >= limit) {
        return NextResponse.json({
          error: `You've reached the ${limit}-customer limit on the ${getPlan(planId).name} plan. Upgrade to add more.`,
          code: 'LIMIT_REACHED',
          resource: 'customers',
          limit,
          current: count || 0,
          plan: planId,
        }, { status: 403 });
      }
    }

    const names = name.trim().split(/\s+/);
    const firstName = names.shift() || '';
    const lastName = names.join(' ') || firstName;

    const { data: customer, error: insertError } = await supabaseAdmin
      .from('customers')
      .insert({
        business_id,
        name: name.trim(),
        first_name: firstName,
        last_name: lastName,
        phone: phone.replace(/\D/g, '').slice(0, 11),
        email: email || null,
        measurements: {}
      })
      .select()
      .single();

    if (insertError) throw new Error(insertError.message);

    await supabaseAdmin.from('business_activity_logs').insert({
      business_id,
      performed_by: user.id,
      action: 'customer_created',
      details: { name: name.trim(), customer_id: customer.id }
    });

    return NextResponse.json({ success: true, customer });
  } catch (err) {
    console.error('POST customer error:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
