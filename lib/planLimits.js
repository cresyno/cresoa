export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    currency: 'NGN',

    limits: {
      customers: 25,
      orders: 50,
      groups: false,
      maxGroupMembers: 0,
      tracking_links: 3,          // 3 per month — soft taste of killer feature
      whatsapp_reminders: 10,     // 10 per month
      automatic_reminders: false,
      basic_analytics: false,
      advanced_reports: false,
      priority_support: false,
      bulk_actions: false,
      staff_accounts: 0,
      custom_branding: false,
      custom_brand_name: false,
      data_export: false,
      api_access: false,
    },

    features: [
      'Up to 25 customers',
      'Up to 50 orders',
      '3 tracking links per month',
      '10 WhatsApp reminders per month',
      'Basic order + payment tracking',
      'Customer measurements (Fashion)',
      'Production tracking',
    ],

    badge: null,
  },

  starter: {
    id: 'starter',
    name: 'Starter',
    price: 3500,
    currency: 'NGN',

    limits: {
      customers: Infinity,
      orders: Infinity,
      groups: true,
      maxGroupMembers: 30,
      tracking_links: Infinity,
      whatsapp_reminders: 100,     // 100 per month
      automatic_reminders: true,
      basic_analytics: true,
      advanced_reports: false,
      priority_support: false,
      bulk_actions: false,
      staff_accounts: 2,
      custom_branding: false,
      custom_brand_name: true,
      data_export: false,
      api_access: false,
    },

    features: [
      'Everything in Free',
      'Unlimited customers & orders',
      'Unlimited tracking links',
      '100 WhatsApp reminders per month',
      'Group orders (Aso-Ebi) — 30 members',
      'Basic analytics',
      'Custom brand name on tracking page',
      '2 staff accounts',
    ],

    badge: 'Popular',
  },

  pro: {
    id: 'pro',
    name: 'Pro',
    price: 9500,
    currency: 'NGN',

    limits: {
      customers: Infinity,
      orders: Infinity,
      groups: true,
      maxGroupMembers: 50,
      tracking_links: Infinity,
      whatsapp_reminders: 500,     // 500 per month soft cap
      automatic_reminders: true,
      basic_analytics: true,
      advanced_reports: true,
      priority_support: true,
      bulk_actions: true,
      staff_accounts: 10,
      custom_branding: true,
      custom_brand_name: true,
      data_export: true,
      api_access: false,           // cut — Nigerian SMEs don't buy for API
    },

    features: [
      'Everything in Starter',
      'Up to 500 WhatsApp reminders/month',
      'Group orders — 50 members',
      'Advanced analytics',
      'Bulk actions',
      'Custom branding (colors + logo)',
      'Data export (Excel + PDF)',
      '10 staff accounts',
      'Priority support',
    ],

    badge: 'Best Value',
  },

  beta: {
    id: 'beta',
    name: 'Beta Tester',
    price: 0,
    currency: 'NGN',

    limits: {
      customers: 100,
      orders: 200,
      groups: true,
      maxGroupMembers: 30,
      tracking_links: 50,          // 50 per month — capped so beta doesn't burn costs
      whatsapp_reminders: 50,      // 50 per month — main cost protection
      automatic_reminders: true,
      basic_analytics: true,
      advanced_reports: true,
      priority_support: true,
      bulk_actions: true,
      staff_accounts: 5,
      custom_branding: true,
      custom_brand_name: true,
      data_export: true,
      api_access: false,
    },

    features: [
      'All Pro features (30-day beta)',
      '100 customers • 200 orders',
      '50 WhatsApp reminders/month',
      '50 tracking links/month',
      'Priority feedback channel',
    ],

    badge: 'Beta',
  },
}

export const FREE_TRIAL_DAYS = 14
export const BETA_EXPIRY_DAYS = 30

export function getPlanLimits(planId = 'free') {
  return PLANS[planId]?.limits || PLANS.free.limits
}

export function getPlan(planId) {
  return PLANS[planId] || PLANS.free
}

export function isFeatureAvailable(planId, feature) {
  const plan = getPlan(planId)
  const value = plan.limits[feature]
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value > 0
  return false
}

export function canAddMore(planId, resource, currentCount) {
  const limits = getPlanLimits(planId)
  const limit = limits[resource]
  if (typeof limit === 'boolean') return limit === true
  if (typeof limit !== 'number') return true
  if (!isFinite(limit)) return true
  return currentCount < limit
}

export function getUpgradeMessage(resource, currentCount, planId = 'free') {
  const limits = getPlanLimits(planId)
  const limit = limits[resource]

  if (limit === false || limit === 0) {
    return {
      title: '🔒 Feature not available',
      message: `This feature requires an upgrade to Starter or Pro.`,
      showUpgrade: true,
    }
  }
  if (limit === Infinity || limit === true) {
    return { title: null, message: null, showUpgrade: false }
  }
  if (typeof limit !== 'number') {
    return { title: null, message: null, showUpgrade: false }
  }

  const remaining = limit - currentCount
  if (remaining <= 0) {
    return {
      title: '🛑 Limit Reached',
      message: `You've used all ${limit} ${resource} on your ${getPlan(planId).name} plan.`,
      showUpgrade: true,
    }
  }
  if (remaining <= 2 && planId === 'free') {
    return {
      title: '⚠️ Almost at limit',
      message: `${remaining} ${resource} remaining on your Free plan.`,
      showUpgrade: true,
    }
  }
  return { title: null, message: null, showUpgrade: false }
}

export function getAvailablePlans(currentPlan) {
  const allPlans = ['free', 'starter', 'pro']
  if (currentPlan === 'beta') return allPlans
  return allPlans.filter((plan) => plan !== currentPlan)
}

export function getStaffLimit(planId = 'free') {
  const limits = getPlanLimits(planId)
  return limits.staff_accounts || 0
}

export function getPlanStatusMessage(business) {
  const planId = business?.plan || 'free'
  const plan = getPlan(planId)
  const trialEndsAt = business?.trial_ends_at

  // Beta plan — show days left based on beta_expires_at
  if (planId === 'beta') {
    const betaEndsAt = business?.beta_expires_at
    if (betaEndsAt) {
      const daysLeft = Math.ceil((new Date(betaEndsAt) - new Date()) / (1000 * 60 * 60 * 24))
      if (daysLeft > 0) {
        return {
          status: 'beta',
          message: `Beta • ${daysLeft} day${daysLeft > 1 ? 's' : ''} left`,
          color: '#1E3A5F',
        }
      }
      return {
        status: 'beta-expired',
        message: 'Beta expired',
        color: '#D9534F',
      }
    }
    return {
      status: 'beta',
      message: 'Beta plan (Free)',
      color: '#1E3A5F',
    }
  }

  // Trial
  if (trialEndsAt) {
    const trialEnd = new Date(trialEndsAt)
    const now = new Date()
    const daysLeft = Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24))
    if (daysLeft > 0) {
      return {
        status: 'trial',
        message: `${daysLeft} day${daysLeft > 1 ? 's' : ''} left in trial`,
        color: '#C79A2B',
      }
    }
  }

  // Paid plan
  if (planId !== 'free') {
    return {
      status: 'active',
      message: `${plan.name} plan • Active`,
      color: '#4C7A5E',
    }
  }

  // Free plan
  return {
    status: 'free',
    message: 'Free plan',
    color: '#6B6255',
  }
}
