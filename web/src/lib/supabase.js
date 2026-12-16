import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null

export function isSupabaseConfigured() {
  return Boolean(supabase)
}

export async function syncProfileToSupabase(address, meta) {
  if (!supabase || !address) return null
  try {
    const { error } = await supabase.from('profiles').upsert(
      {
        wallet_address: address,
        display_name: meta.displayName || '',
        handle: meta.handle || '',
        role: meta.role || 'hunter',
        bio: meta.bio || '',
        portfolio_url: meta.portfolioUrl || '',
        github: meta.github || '',
        x_handle: meta.xHandle || '',
        avatar_data_url: meta.avatarDataUrl || '',
        company_logo_url: meta.companyLogoUrl || '',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'wallet_address' }
    )
    if (error) console.warn('Supabase profile sync:', error.message)
  } catch (err) {
    console.warn('Supabase profile sync error:', err)
  }
  return null
}

export async function fetchProfileFromSupabase(address) {
  if (!supabase || !address) return null
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('wallet_address', address)
      .maybeSingle()
    if (error || !data) return null
    return {
      displayName: data.display_name,
      handle: data.handle || '',
      role: data.role || 'hunter',
      bio: data.bio || '',
      portfolioUrl: data.portfolio_url || '',
      github: data.github || '',
      githubConnected: Boolean(data.github),
      xHandle: data.x_handle || '',
      xConnected: Boolean(data.x_handle),
      avatarDataUrl: data.avatar_data_url || '',
      companyLogoUrl: data.company_logo_url || '',
    }
  } catch {
    return null
  }
}

export async function upsertBountyToSupabase(bounty) {
  if (!supabase || !bounty) return
  try {
    await supabase.from('bounties').upsert(
      {
        id: bounty.id,
        owner_address: bounty.owner,
        title: bounty.title,
        category: bounty.category || 'DEX',
        theme: bounty.theme || 'orange',
        logo_url: bounty.logoUrl || '',
        website_url: bounty.websiteUrl || '',
        github_url: bounty.githubUrl || '',
        realm_target: bounty.realmTarget || '',
        rules: bounty.rules,
        severity_tiers: bounty.severityTiers,
        locked_ugnot: bounty.lockedAmount,
        initial_ugnot: bounty.initialAmount || bounty.lockedAmount,
        withdraw_requested_at: bounty.withdrawRequestedAt || 0,
        status: bounty.status,
      },
      { onConflict: 'id' }
    )
  } catch {
    // non-blocking
  }
}

export async function upsertReportToSupabase(report) {
  if (!supabase || !report) return
  try {
    await supabase.from('reports').upsert(
      {
        id: report.id,
        bounty_id: report.bountyID,
        hacker_address: report.hacker,
        commit_hash: report.commitHash,
        status: report.status,
        revealed_text: report.revealedText || '',
        paid_ugnot: report.paidAmount || 0,
        paid_usd: report.paidAmountUsd || 0,
      },
      { onConflict: 'id' }
    )
  } catch {
    // non-blocking
  }
}

export async function upsertDisputeToSupabase(dispute) {
  if (!supabase || !dispute) return
  try {
    await supabase.from('disputes').upsert(
      {
        report_id: dispute.reportID,
        bounty_id: dispute.bountyID,
        hacker_address: dispute.hacker,
        revealed_text: dispute.revealedText,
        status: dispute.status,
        resolved_payout_ugnot: dispute.resolvedPayout || 0,
        votes: dispute.votes || {},
      },
      { onConflict: 'report_id' }
    )
  } catch {
    // non-blocking
  }
}

export async function subscribeAlertEmail(email) {
  if (!supabase || !email) return
  try {
    await supabase.from('alert_subscribers').upsert({ email: email.trim().toLowerCase() }, { onConflict: 'email' })
  } catch {
    // non-blocking
  }
}
