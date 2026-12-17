import { createClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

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
        hide_from_hacktivity: Boolean(meta.hideFromHacktivity),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'wallet_address' }
    )
    if (error) {
      console.warn('Supabase profile sync:', error.message)
      return { ok: false, error: error.message }
    }
    return { ok: true, error: null }
  } catch (err) {
    console.warn('Supabase profile sync error:', err)
    return { ok: false, error: err?.message || 'Profile sync error' }
  }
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
      hideFromHacktivity: Boolean(data.hide_from_hacktivity),
    }
  } catch {
    return null
  }
}

export async function upsertBountyToSupabase(bounty) {
  if (!supabase || !bounty) return
  try {
    const { error } = await supabase.from('bounties').upsert(
      {
        id: bounty.id,
        on_chain_id: bounty.onChainId ?? bounty.id,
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
    if (error) console.warn('Supabase bounty upsert:', error.message)
  } catch {
    // non-blocking
  }
}

export async function upsertReportToSupabase(report) {
  if (!supabase || !report) return
  try {
    const { error } = await supabase.from('reports').upsert(
      {
        id: report.id,
        on_chain_id: report.onChainId ?? report.id,
        bounty_id: report.bountyID,
        hacker_address: report.hacker,
        commit_hash: report.commitHash,
        status: report.status,
        revealed_text: report.revealedText || '',
        paid_ugnot: report.paidAmount || 0,
        paid_usd: report.paidAmountUsd || 0,
        paid_at: report.paidAt || 0,
      },
      { onConflict: 'id' }
    )
    if (error) console.warn('Supabase report upsert:', error.message)
  } catch {
    // non-blocking
  }
}

export async function upsertDisputeToSupabase(dispute) {
  if (!supabase || !dispute) return
  try {
    const { error } = await supabase.from('disputes').upsert(
      {
        report_id: dispute.reportID,
        bounty_id: dispute.bountyID,
        hacker_address: dispute.hacker,
        revealed_text: dispute.revealedText,
        status: dispute.status,
        resolved_payout_ugnot: dispute.resolvedPayout || 0,
        prior_paid_ugnot: dispute.priorPaid || 0,
        is_escalation: Boolean(dispute.isEscalation),
        votes: dispute.votes || {},
      },
      { onConflict: 'report_id' }
    )
    if (error) console.warn('Supabase dispute upsert:', error.message)
  } catch {
    // non-blocking
  }
}

export function normalizeHandle(displayName = '') {
  const slug = String(displayName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 18)
  return slug ? `@${slug}` : ''
}

const RESERVED_HANDLES = new Map([
  ['@0xkestrel', 'g1qy5pzlu4j34cxkc06mzc7e29qq3x043pmpw4wu'],
  ['@vespera', 'g1k9v4m8x2n7p5q3r8t1w6y4z2a9c5e7h3j8m2n4'],
  ['@vesperasec', 'g1k9v4m8x2n7p5q3r8t1w6y4z2a9c5e7h3j8m2n4'],
  ['@nullbyte', 'g1x7c3v5b9n2m4k6j8h1g3f5d7s9a2p4o6i8u1y3'],
  ['@nullbyte_gno', 'g1x7c3v5b9n2m4k6j8h1g3f5d7s9a2p4o6i8u1y3'],
  ['@ciphervalkyrie', 'g1v9l4k7r2y5c8p3h6n1m4q7w2z5x8b3d6f9j2t5'],
  ['@zerodaygno', 'g1z0d4y7g2n5o8s3e6c1r4u7t2y5w8h3i6t9e2h5'],
  ['@zeroday_gno', 'g1z0d4y7g2n5o8s3e6c1r4u7t2y5w8h3i6t9e2h5'],
  ['@fluxlabs', 'g147re0s6qu3pa0j3fvr5dwen3cn6hxa4l2e3f3r'],
  ['@fluxlabssecurity', 'g147re0s6qu3pa0j3fvr5dwen3cn6hxa4l2e3f3r'],
  ['@kestrelfi', 'g1z8x6c4v2b9n7m5k3j1h8g6f4d2s9a7p5o3i1u9'],
  ['@kestrelfinance', 'g1z8x6c4v2b9n7m5k3j1h8g6f4d2s9a7p5o3i1u9'],
  ['@atlasbridge', 'g1a8t4l2s6b9r3d5g7e1x4c2v8n6m0p3q5w7y9k2'],
  ['@meridianliquid', 'g1m3r7d9n2l5q8s4t6k1p9v3w5x7z2c4b6n8h0f4'],
  ['@agoradao', 'g1g9r2d4o6t8r3s5u7y1p2w4q6e8r0t2y4u6i8o0'],
  ['@aegissafe', 'g1e7g5s3m1l9t7s5g3w1l9t7k5y3p1r9n7b5v3c1'],
  ['@vespar', 'reserved'],
  ['@admin', 'reserved'],
])

export async function checkUsernameAvailability(displayName, currentAddress = '') {
  const handle = normalizeHandle(displayName)
  if (!handle || handle.length < 3) {
    return { available: false, handle, reason: 'Name must have at least 2 letters or numbers.' }
  }

  // 1. Check built-in showcase / reserved handles
  const reservedOwner = RESERVED_HANDLES.get(handle)
  if (reservedOwner && reservedOwner !== currentAddress) {
    return { available: false, handle, reason: `${handle} is already taken.` }
  }

  // 2. Check other locally cached wallet profiles on this browser
  if (typeof window !== 'undefined') {
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i)
        if (!k || !k.startsWith('vespar_profile_v1_')) continue
        const ownerAddr = k.slice('vespar_profile_v1_'.length)
        if (ownerAddr === currentAddress) continue
        const parsed = JSON.parse(window.localStorage.getItem(k) || '{}')
        const existingHandle = (parsed.handle || normalizeHandle(parsed.displayName || '')).toLowerCase()
        if (existingHandle && existingHandle === handle) {
          return { available: false, handle, reason: `${handle} is already taken.` }
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  // 3. Check live Supabase profiles table (case-insensitive)
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('wallet_address, handle')
        .ilike('handle', handle)
        .limit(3)
      if (!error && Array.isArray(data)) {
        const takenByOther = data.some((row) => row.wallet_address !== currentAddress)
        if (takenByOther) {
          return { available: false, handle, reason: `${handle} is already taken.` }
        }
      }
    } catch {
      // non-blocking fallback if offline
    }
  }

  return { available: true, handle, reason: '' }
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
      onChainId: row.on_chain_id != null ? Number(row.on_chain_id) : Number(row.id),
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
      onChainId: row.on_chain_id != null ? Number(row.on_chain_id) : Number(row.id),
      bountyID: Number(row.bounty_id),
      hacker: row.hacker_address,
      commitHash: row.commit_hash,
      status: row.status || 'COMMITTED',
      revealedText: row.revealed_text || '',
      paidAmount: Number(row.paid_ugnot || 0),
      paidAmountUsd: Number(row.paid_usd || 0),
      paidAt: Number(row.paid_at || 0),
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
        priorPaid: Number(row.prior_paid_ugnot || 0),
        isEscalation: Boolean(row.is_escalation),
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
        hideFromHacktivity: Boolean(row.hide_from_hacktivity),
      }
    }

    return { bounties, reports, disputes, profiles }
  } catch {
    return null
  }
}

// --- Support Tickets, 3-Way Mediation Rooms & AI Assistant ---

export async function askVesparSupportAI(messages, context = {}) {
  const res = await fetch('/api/support', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, context }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || `Support assistant error (HTTP ${res.status})`)
  }
  return data
}

export async function fetchSupportTickets(walletAddr, isMediator = false) {
  if (!supabase) return []
  try {
    let query = supabase
      .from('support_tickets')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(50)

    if (!isMediator) {
      if (!walletAddr) return []
      query = query.or(
        `created_by.eq.${walletAddr},hunter_address.eq.${walletAddr},protocol_address.eq.${walletAddr}`
      )
    }

    const { data, error } = await query
    if (error) {
      console.warn('Supabase fetchSupportTickets:', error.message)
      return []
    }
    return data || []
  } catch {
    return []
  }
}

export async function findMediationTicketForReport(reportId) {
  if (!supabase || !reportId) return null
  try {
    const { data, error } = await supabase
      .from('support_tickets')
      .select('*')
      .eq('type', 'mediation')
      .eq('report_id', Number(reportId))
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) return null
    return data || null
  } catch {
    return null
  }
}

export async function fetchTicketMessages(ticketId) {
  if (!supabase || !ticketId) return []
  try {
    const { data, error } = await supabase
      .from('support_messages')
      .select('*')
      .eq('ticket_id', Number(ticketId))
      .order('created_at', { ascending: true })
    if (error) return []
    return data || []
  } catch {
    return []
  }
}

export async function createSupportTicket({
  type = 'human_support',
  subject,
  createdBy,
  hunterAddress = '',
  protocolAddress = '',
  bountyId = null,
  reportId = null,
  initialMessage = '',
  senderRole = 'user',
  senderName = '',
}) {
  if (!supabase) {
    throw new Error('Supabase is not configured — cannot create persistent support ticket.')
  }
  const nowIso = new Date().toISOString()
  const { data: ticket, error } = await supabase
    .from('support_tickets')
    .insert({
      type,
      status: 'OPEN',
      subject: String(subject || 'Support Request').slice(0, 140),
      created_by: createdBy || 'guest',
      hunter_address: hunterAddress || '',
      protocol_address: protocolAddress || '',
      bounty_id: bountyId ? Number(bountyId) : null,
      report_id: reportId ? Number(reportId) : null,
      updated_at: nowIso,
    })
    .select('*')
    .single()

  if (error || !ticket) {
    throw new Error(error?.message || 'Failed to create support ticket')
  }

  if (initialMessage && initialMessage.trim()) {
    await supabase.from('support_messages').insert({
      ticket_id: ticket.id,
      sender_address: createdBy || 'guest',
      sender_role: senderRole,
      sender_name: senderName || 'User',
      body: initialMessage.trim(),
    })
  }

  return ticket
}

export async function sendSupportMessage(
  ticketId,
  { senderAddress, senderRole = 'user', senderName = 'User', body }
) {
  if (!supabase || !ticketId || !body?.trim()) {
    throw new Error('Message cannot be empty')
  }
  const { data, error } = await supabase
    .from('support_messages')
    .insert({
      ticket_id: Number(ticketId),
      sender_address: senderAddress || 'guest',
      sender_role: senderRole,
      sender_name: senderName || 'User',
      body: body.trim(),
    })
    .select('*')
    .single()

  if (error) throw new Error(error.message || 'Failed to send message')

  await supabase
    .from('support_tickets')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', Number(ticketId))

  return data
}

export async function updateSupportTicketStatus(ticketId, status) {
  if (!supabase || !ticketId) return null
  const { data, error } = await supabase
    .from('support_tickets')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', Number(ticketId))
    .select('*')
    .single()
  if (error) throw new Error(error.message || 'Failed to update ticket status')
  return data
}
