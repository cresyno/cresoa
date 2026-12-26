// lib/enforceBetaExpiry.js
// Server-only helper — call with supabaseAdmin after fetching a business row.
// If the business is on beta plan and beta_expires_at is in the past,
// silently downgrade plan to 'free' and return the updated row.

export async function enforceBetaExpiry(supabaseAdmin, business) {
  if (!business) return business;
  if (business.plan !== 'beta') return business;
  if (!business.beta_expires_at) return business;

  const expiresAt = new Date(business.beta_expires_at);
  if (expiresAt > new Date()) return business;

  // Beta expired — downgrade to free
  const { data: updated } = await supabaseAdmin
    .from('businesses')
    .update({ plan: 'free' })
    .eq('id', business.id)
    .select('id, owner_id, plan, beta_expires_at')
    .single();

  return updated || { ...business, plan: 'free' };
}
