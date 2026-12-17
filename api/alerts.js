// Vercel Serverless Function: /api/alerts
// Handles:
//   - action: "subscribe"       -> Saves email to Supabase alert_subscribers + sends welcome alert email
//   - action: "bounty_launched" -> Broadcasts new bounty alert (company, title, $USD + GNOT pool, tiers) to all subscribers
//   - action: "test"            -> Sends a live test alert email to verify Resend delivery

const RESEND_API_URL = 'https://api.resend.com/emails'
const APP_URL = 'https://vespar.vercel.app'

function isValidEmail(email = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildWelcomeEmailHtml(email) {
  return `
  <div style="background:#060607;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:36px 20px;">
    <div style="max-width:560px;margin:0 auto;background:#0d0d10;border:1px solid #27272a;border-radius:20px;padding:32px;">
      <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;margin-bottom:8px;">
        Vespar Security Alerts
      </div>
      <div style="display:inline-block;background:#E8FF2A;color:#000000;font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:20px;">
        Subscribed
      </div>
      <p style="font-size:14px;line-height:1.6;color:#d4d4d8;margin:0 0 16px;">
        You're subscribed (<strong style="color:#ffffff;">${escapeHtml(email)}</strong>) to live Gno.land bug bounty alerts on <strong style="color:#ffffff;">Vespar</strong>.
      </p>
      <p style="font-size:13px;line-height:1.6;color:#a1a1aa;margin:0 0 24px;">
        Whenever a protocol locks a new GNOT escrow pool, you'll receive the exact protocol name, total reward pool ($USD &amp; GNOT), severity tiers, and direct links to audit their GitHub repo and Gno.land realm.
      </p>
      <a href="${APP_URL}" style="display:inline-block;background:#E8FF2A;color:#000000;text-decoration:none;font-weight:800;font-size:13px;padding:12px 22px;border-radius:999px;">
        Explore Active Bounties &rarr;
      </a>
      <hr style="border:none;border-top:1px solid #27272a;margin:28px 0 16px;" />
      <div style="font-size:11px;color:#71717a;">
        Vespar Protocol &middot; Trustless Bug Hunter Escrow on Gno.land
      </div>
    </div>
  </div>`
}

function buildBountyEmailHtml(bounty) {
  const title = escapeHtml(bounty.title || 'New Gno.land Bug Bounty')
  const company = escapeHtml(bounty.companyName || 'Gno.land Protocol')
  const category = escapeHtml(bounty.category || 'Protocol')
  const lockedUsd = escapeHtml(bounty.lockedUsd || '$0')
  const lockedGnot = escapeHtml(bounty.lockedGnot || '')
  const tiers = escapeHtml(bounty.severityTiers || '')
  const githubUrl = bounty.githubUrl ? escapeHtml(bounty.githubUrl) : ''
  const websiteUrl = bounty.websiteUrl ? escapeHtml(bounty.websiteUrl) : ''
  const realmTarget = bounty.realmTarget ? escapeHtml(bounty.realmTarget) : ''

  return `
  <div style="background:#060607;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:36px 20px;">
    <div style="max-width:560px;margin:0 auto;background:#0d0d10;border:1px solid #27272a;border-radius:20px;padding:32px;">
      <div style="display:inline-block;background:#18181b;border:1px solid #3f3f46;color:#E8FF2A;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:14px;">
        New ${category} Escrow Live
      </div>
      <h1 style="font-size:22px;line-height:1.25;font-weight:800;color:#ffffff;margin:0 0 6px;">
        ${title}
      </h1>
      <div style="font-size:13px;color:#a1a1aa;margin-bottom:22px;">
        Launched by <strong style="color:#ffffff;">${company}</strong> &middot; Protected by 7-day anti-rug timelock
      </div>

      <div style="background:#141418;border:1px solid #27272a;border-radius:16px;padding:18px 20px;margin-bottom:20px;">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#71717a;font-weight:700;">
          Locked Bounty Pool
        </div>
        <div style="font-size:28px;font-weight:800;color:#E8FF2A;margin-top:4px;">
          ${lockedUsd}
        </div>
        ${lockedGnot ? `<div style="font-size:12px;font-family:monospace;color:#a1a1aa;margin-top:2px;">(${lockedGnot})</div>` : ''}
        ${tiers ? `<div style="font-size:12px;color:#d4d4d8;margin-top:12px;padding-top:12px;border-top:1px solid #27272a;line-height:1.5;">${tiers}</div>` : ''}
      </div>

      <div style="margin-bottom:24px;">
        <a href="${APP_URL}" style="display:inline-block;background:#E8FF2A;color:#000000;text-decoration:none;font-weight:800;font-size:13px;padding:12px 22px;border-radius:999px;margin-right:8px;">
          View Bounty &amp; Submit Proof &rarr;
        </a>
        ${githubUrl ? `<a href="${githubUrl}" style="display:inline-block;background:#18181b;border:1px solid #3f3f46;color:#ffffff;text-decoration:none;font-weight:700;font-size:12px;padding:11px 16px;border-radius:999px;">Audit GitHub</a>` : ''}
      </div>

      ${websiteUrl || realmTarget ? `
      <div style="font-size:12px;color:#a1a1aa;line-height:1.6;">
        ${websiteUrl ? `<div>Website: <a href="${websiteUrl}" style="color:#38bdf8;">${websiteUrl}</a></div>` : ''}
        ${realmTarget ? `<div>Realm Scope: <code style="color:#e4e4e7;">${realmTarget}</code></div>` : ''}
      </div>` : ''}

      <hr style="border:none;border-top:1px solid #27272a;margin:26px 0 16px;" />
      <div style="font-size:11px;color:#71717a;">
        Vespar Protocol &middot; Trustless Bug Hunter Escrow on Gno.land
      </div>
    </div>
  </div>`
}

async function supabaseFetch(path, options = {}) {
  const baseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim()
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim()
  if (!baseUrl || !key) return null

  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  return res
}

async function sendResendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY || ''
  const from = process.env.ALERT_FROM_EMAIL || 'Vespar Security <onboarding@resend.dev>'
  if (!apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY is not configured yet' }
  }

  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    return { sent: false, reason: data?.message || `Email API HTTP ${res.status}` }
  }
  return { sent: true, id: data?.id || null }
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json')

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      service: 'Vespar Security Alerts API',
      emailProviderConfigured: Boolean(process.env.RESEND_API_KEY),
      from: process.env.ALERT_FROM_EMAIL || 'Vespar Security <onboarding@resend.dev>',
    })
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
  const action = body.action || 'subscribe'

  if (action === 'subscribe') {
    const email = String(body.email || '').trim().toLowerCase()
    if (!isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' })
    }

    let saved = false
    try {
      const sbRes = await supabaseFetch('alert_subscribers?on_conflict=email', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({ email }),
      })
      saved = Boolean(sbRes && sbRes.ok)
    } catch {
      saved = false
    }

    const emailResult = await sendResendEmail({
      to: email,
      subject: 'Subscribed to Vespar Security Alerts',
      html: buildWelcomeEmailHtml(email),
    })

    return res.status(200).json({
      ok: true,
      saved,
      emailSent: emailResult.sent,
      reason: emailResult.reason || null,
    })
  }

  if (action === 'bounty_launched') {
    const bounty = body.bounty || {}
    if (!bounty.title) {
      return res.status(400).json({ ok: false, error: 'Missing bounty title' })
    }

    let subscribers = []
    try {
      const sbRes = await supabaseFetch('alert_subscribers?select=email')
      if (sbRes && sbRes.ok) {
        const rows = await sbRes.json()
        subscribers = rows.map((r) => r.email).filter(isValidEmail)
      }
    } catch {
      subscribers = []
    }

    if (subscribers.length === 0) {
      return res.status(200).json({ ok: true, notified: 0, emailSent: false, reason: 'No subscribers yet' })
    }

    const subject = `New Bounty: ${bounty.companyName || bounty.title} locked ${bounty.lockedUsd || 'GNOT'} on Vespar`
    const html = buildBountyEmailHtml(bounty)

    let sentCount = 0
    let lastReason = null
    for (const to of subscribers) {
      const result = await sendResendEmail({ to, subject, html })
      if (result.sent) sentCount++
      else lastReason = result.reason
    }

    return res.status(200).json({
      ok: true,
      notified: sentCount,
      totalSubscribers: subscribers.length,
      emailSent: sentCount > 0,
      reason: lastReason,
    })
  }

  if (action === 'test') {
    const to = String(body.email || '').trim().toLowerCase()
    if (!isValidEmail(to)) {
      return res.status(400).json({ ok: false, error: 'Valid target email required' })
    }
    const sampleBounty = body.bounty || {
      title: 'Kestrel Margin & Lending Vaults',
      companyName: 'Kestrel Finance',
      category: 'Lending',
      lockedUsd: '$100,000',
      lockedGnot: '2,335,000 GNOT',
      severityTiers:
        'Critical: $10,000 (4 slots) | High: $2,500 (12 slots) | Medium: $500 (40 slots) | Low: $100 (100 slots)',
      githubUrl: 'https://github.com/Ollie202/vespar',
      websiteUrl: 'https://kestrel.finance',
      realmTarget: 'gno.land/r/kestrel/vaults',
    }
    const result = await sendResendEmail({
      to,
      subject: `New Bounty: ${sampleBounty.companyName} locked ${sampleBounty.lockedUsd} on Vespar`,
      html: buildBountyEmailHtml(sampleBounty),
    })
    return res.status(result.sent ? 200 : 200).json({
      ok: true,
      emailSent: result.sent,
      id: result.id || null,
      reason: result.reason || null,
    })
  }

  return res.status(400).json({ ok: false, error: 'Unknown action' })
}
