import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  try {
    // 1. Get the token from the frontend request headers
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized: No token provided.' }, { status: 401 })
    }
    
    const token = authHeader.split(' ')[1]

    // 2. Create the admin client
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )

    // 3. Verify the user using the token
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized: Invalid token.' }, { status: 401 })
    }

    // 4. Get the data from the frontend form
    const body = await req.json()
    const { businessName, industry, description, salesType, state, city, features } = body

    // 5. Insert new business record
    const newBusiness = {
      owner_id: user.id,
      name: businessName,
      location: `${city}, ${state}, Nigeria`,
      sector: industry,
      business_type: salesType,
      description: description,
      features: features, 
      onboarding_completed: true,
      plan: 'free',
      plan_status: 'active',
      trial_starts_at: new Date().toISOString(),
      trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      is_active: true,
    }

    const { data: inserted, error } = await supabaseAdmin
      .from('businesses')
      .insert(newBusiness)
      .select()
      .single()

    if (error) {
      console.error('SUPABASE INSERT ERROR:', error)
      return NextResponse.json({ error: error.message, details: error.details }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Business created successfully',
      business: inserted,
    })

  } catch (error) {
    console.error('SERVER ERROR:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
