import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function GET(req) {
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const token = authHeader.split(' ')[1]

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { data: business, error: bizError } = await supabaseAdmin
      .from('businesses')
      .select('id, name')
      .eq('owner_id', user.id)
      .single()

    if (bizError || !business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    const businessId = business.id
    const today = new Date().toISOString().split('T')[0]
    const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
    const firstOfLastMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString()
    const endOfLastMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 0).toISOString()
    
    // Calculate date 6 days ago for the chart
    const sixDaysAgo = new Date();
    sixDaysAgo.setDate(sixDaysAgo.getDate() - 6);
    sixDaysAgo.setHours(0, 0, 0, 0);

    const [
      salesThisMonthRes,
      salesLastMonthRes,
      outstandingRes,
      ordersCountRes,
      overdueRes,
      productionRes,
      latestOrderRes,
      chartDataRes
    ] = await Promise.all([
      supabaseAdmin.from('orders').select('amount_paid').eq('business_id', businessId).gte('created_at', firstOfMonth),
      supabaseAdmin.from('orders').select('amount_paid').eq('business_id', businessId).gte('created_at', firstOfLastMonth).lte('created_at', endOfLastMonth),
      supabaseAdmin.from('orders').select('price, amount_paid').eq('business_id', businessId).neq('current_status', 'Delivered'),
      supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('business_id', businessId),
      supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('business_id', businessId).lt('due_date', today).neq('current_status', 'Delivered'),
      supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('business_id', businessId).in('current_status', ['Order placed', 'Cutting', 'Sewing', 'Ready']),
      supabaseAdmin.from('orders').select(`id, title, current_status, price, amount_paid, created_at, due_date, customers(name)`).eq('business_id', businessId).not('current_status', 'in', '("Delivered","Completed","draft")').order('created_at', { ascending: false }).limit(1).single(),
      // Query for the real 7-day chart
      supabaseAdmin.from('orders').select('created_at, amount_paid').eq('business_id', businessId).gte('created_at', sixDaysAgo.toISOString())
    ])

    const salesThisMonth = salesThisMonthRes.data?.reduce((sum, order) => sum + Number(order.amount_paid || 0), 0) || 0;
    const salesLastMonth = salesLastMonthRes.data?.reduce((sum, order) => sum + Number(order.amount_paid || 0), 0) || 0;
    
    let growth = 0;
    if (salesLastMonth > 0) {
      growth = ((salesThisMonth - salesLastMonth) / salesLastMonth) * 100;
    } else if (salesThisMonth > 0) {
      growth = 100; 
    }

    const totalOutstanding = outstandingRes.data?.reduce((sum, order) => sum + (Number(order.price || 0) - Number(order.amount_paid || 0)), 0) || 0;

    // Process the 7-day chart data
    const chartData = [0, 0, 0, 0, 0, 0, 0]; // 7 days
    const todayDate = new Date();
    
    chartDataRes.data?.forEach(order => {
      const orderDate = new Date(order.created_at);
      orderDate.setHours(0, 0, 0, 0);
      
      const diffTime = Math.abs(todayDate - orderDate);
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      // If the order was in the last 7 days, add it to the correct day bucket (6 days ago = index 0, today = index 6)
      if (diffDays >= 0 && diffDays < 7) {
        const index = 6 - diffDays;
        chartData[index] += Number(order.amount_paid || 0);
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        businessName: business.name,
        sales: salesThisMonth,
        growth: Math.round(growth),
        outstanding: totalOutstanding,
        totalOrders: ordersCountRes.count || 0,
        overdueCount: overdueRes.count || 0,
        productionCount: productionRes.count || 0,
        latestOrder: latestOrderRes.data || null,
        chartData: chartData // Array of 7 numbers
      }
    })

  } catch (error) {
    console.error('Dashboard API Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
