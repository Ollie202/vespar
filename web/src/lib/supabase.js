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
        hide_from_leaderboard: Boolean(meta.hideFromLeaderboard),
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
      hideFromLeaderboard: Boolean(data.hide_from_leaderboard),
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

export async function sendAlertRequest(payload) {
  try {
    const res = await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchVesparStateFromSupabase() {
  if (!supabase) return null
  try {
    const [bRes, rRes, dRes, pRes] = await Promise.all([
      supabase.from('bounties').select('*').order('id', { ascending: false }),
      supabase.from('reports').select('*').order('id', { ascending: true }),
      supabase.from('disputes').select('*'),
      supabase.from('profiles').select('*'),
    ])

    const bounties = (bRes.data || []).map((row) => ({
      id: Number(row.id),
      owner: row.owner_address,
      title: row.title,
      category: row.category || 'DEX',
      theme: row.theme || 'orange',
      logoUrl: row.logo_url || '',
      websiteUrl: row.website_url || '',
      githubUrl: row.github_url || '',
      realmTarget: row.realm_target || '',
      rules: row.rules,
      severityTiers: row.severity_tiers,
      lockedAmount: Number(row.locked_ugnot || 0),
      initialAmount: Number(row.initial_ugnot || row.locked_ugnot || 0),
      withdrawRequestedAt: Number(row.withdraw_requested_at || 0),
      createdAt: Math.floor(new Date(row.created_at).getTime() / 1000) || Math.floor(Date.now() / 1000),
      status: row.status || 'ACTIVE',
    }))

    const reports = (rRes.data || []).map((row) => ({
      id: Number(row.id),
      bountyID: Number(row.bounty_id),
      hacker: row.hacker_address,
      commitHash: row.commit_hash,
      status: row.status || 'COMMITTED',
      revealedText: row.revealed_text || '',
      paidAmount: Number(row.paid_ugnot || 0),
      paidAmountUsd: Number(row.paid_usd || 0),
      submittedAt: Math.floor(new Date(row.submitted_at).getTime() / 1000) || Math.floor(Date.now() / 1000),
    }))

    const disputes = {}
    for (const row of dRes.data || []) {
      disputes[Number(row.report_id)] = {
        reportID: Number(row.report_id),
        bountyID: Number(row.bounty_id),
        hacker: row.hacker_address,
        revealedText: row.revealed_text,
        status: row.status || 'OPEN',
        resolvedPayout: Number(row.resolved_payout_ugnot || 0),
        votes: row.votes || {},
      }
    }

    const profiles = {}
    for (const row of pRes.data || []) {
      profiles[row.wallet_address] = {
        displayName: row.display_name,
        handle: row.handle || '',
        role: row.role || 'hunter',
        bio: row.bio || '',
        portfolioUrl: row.portfolio_url || '',
        github: row.github || '',
        githubConnected: Boolean(row.github),
        xHandle: row.x_handle || '',
        xConnected: Boolean(row.x_handle),
        avatarDataUrl: row.avatar_data_url || '',
        companyLogoUrl: row.company_logo_url || '',
        hideFromLeaderboard: Boolean(row.hide_from_leaderboard),
      }
    }

    return { bounties, reports, disputes, profiles }
  } catch {
    return null
  }
}
