import { FEATURE_FLAGS } from '../config'

export const SCOUT_MAX_SLOTS = 3
export const RESEARCHER_MAX_SLOTS = 5
export const SENTINEL_MAX_SLOTS = 10

/**
 * Computes a bug hunter's Vespar Trust Score (0-100, target 25+) from connected socials & track record.
 * When FEATURE_FLAGS.ENFORCE_TRUST_SCORE_GATE is false (Testnet preview), score & prompts are shown
 * with "(Enforced on Mainnet)" without blocking submissions. Flip the switch to enforce hard gating.
 */
export function computeTrustScore({ connected = false, profile = null, validPaidCount = 0 } = {}) {
  const hasWallet = Boolean(connected)
  const hasProfileBio = hasWallet && Boolean(profile?.displayName?.trim() && profile?.bio?.trim())
  const hasGithub = hasWallet && Boolean(profile?.github?.trim())
  const hasX = hasWallet && Boolean(profile?.xHandle?.trim())
  const hasPortfolio = hasWallet && Boolean(profile?.portfolioUrl?.trim())
  const hasPaidHistory = hasWallet && validPaidCount > 0

  const stamps = [
    { id: 'wallet', label: 'Gno Wallet', points: 5, earned: hasWallet },
    { id: 'bio', label: 'Name & Bio', points: 5, earned: hasProfileBio },
    { id: 'github', label: 'GitHub', points: 15, earned: hasGithub },
    { id: 'x', label: 'X (Twitter)', points: 10, earned: hasX },
    { id: 'portfolio', label: 'Portfolio', points: 5, earned: hasPortfolio },
    ...(hasPaidHistory
      ? [{ id: 'paid', label: 'Paid Bug', points: 10, earned: true }]
      : []),
  ]

  const score = Math.min(
    100,
    stamps.reduce((sum, s) => sum + (s.earned ? s.points : 0), 0)
  )
  const minRequired = FEATURE_FLAGS.MIN_TRUST_SCORE
  const meetsThreshold = score >= minRequired
  const isGateEnforced = Boolean(FEATURE_FLAGS.ENFORCE_TRUST_SCORE_GATE)

  return {
    score,
    minRequired,
    meetsThreshold,
    isGateEnforced,
    isBlocked: isGateEnforced && !meetsThreshold,
    stamps,
    missingStamps: stamps.filter((s) => !s.earned && s.id !== 'wallet'),
  }
}

/**
 * Mirrors r/vespar's on-chain GetHackerSlotStatus(hacker):
 * - Scout (0 valid bugs): 3 active pending slots
 * - Researcher (1-2 valid bugs): 5 active pending slots
 * - Sentinel (3+ valid bugs): 10 active pending slots
 * Valid Paid / Resolved reports immediately refund their slot and count toward rank progression.
 */
export function computeSubmissionSlots(address, reports = []) {
  let activePending = 0
  let validPaid = 0

  if (address) {
    for (const r of reports) {
      if (r.hacker !== address) continue
      if (r.status === 'COMMITTED' || r.status === 'DISPUTED') {
        activePending++
      } else if (r.status === 'Paid' || r.status === 'RESOLVED') {
        validPaid++
      }
    }
  }

  let rank = 'Scout'
  let maxSlots = SCOUT_MAX_SLOTS
  let nextRank = 'Researcher'
  let bugsToNextRank = Math.max(0, 1 - validPaid)

  if (validPaid >= 3) {
    rank = 'Sentinel'
    maxSlots = SENTINEL_MAX_SLOTS
    nextRank = null
    bugsToNextRank = 0
  } else if (validPaid >= 1) {
    rank = 'Researcher'
    maxSlots = RESEARCHER_MAX_SLOTS
    nextRank = 'Sentinel'
    bugsToNextRank = Math.max(0, 3 - validPaid)
  }

  const slotsLeft = Math.max(0, maxSlots - activePending)

  return {
    activePending,
    maxSlots,
    slotsLeft,
    validPaid,
    rank,
    nextRank,
    bugsToNextRank,
  }
}

const TIER_STYLES = {
  critical: {
    label: 'Critical',
    headerBg: 'bg-rose-500/20 text-rose-200 border-b border-rose-500/30',
    border: 'border-rose-500/30',
    valueText: 'text-rose-200',
    dot: 'bg-rose-400',
  },
  high: {
    label: 'High',
    headerBg: 'bg-amber-500/20 text-amber-200 border-b border-amber-500/30',
    border: 'border-amber-500/30',
    valueText: 'text-amber-200',
    dot: 'bg-amber-400',
  },
  medium: {
    label: 'Medium',
    headerBg: 'bg-sky-500/20 text-sky-200 border-b border-sky-500/30',
    border: 'border-sky-500/30',
    valueText: 'text-sky-200',
    dot: 'bg-sky-400',
  },
  low: {
    label: 'Low',
    headerBg: 'bg-emerald-500/20 text-emerald-200 border-b border-emerald-500/30',
    border: 'border-emerald-500/30',
    valueText: 'text-emerald-200',
    dot: 'bg-emerald-400',
  },
}

/**
 * Parses a severityTiers string (e.g.
 * "Critical: $10,000 (4 slots) | High: $2,500 (12 slots) | Medium: $500 (40 slots) | Low: $100 (100 slots)")
 * into color-coded threat-level reward cards with per-bug payout + multi-winner capacity.
 */
export function parseSeverityTiers(tiersStr = '') {
  if (!tiersStr || typeof tiersStr !== 'string') return []
  const parts = tiersStr
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean)

  const parsed = []
  for (const part of parts) {
    const colonIdx = part.indexOf(':')
    if (colonIdx === -1) continue
    const rawLevel = part.slice(0, colonIdx).trim()
    const rawVal = part.slice(colonIdx + 1).trim()
    if (!rawLevel || !rawVal) continue

    const slotMatch = rawVal.match(/\(([^)]+)\)/)
    const amount = rawVal.replace(/\s*\([^)]+\)\s*/, '').trim()
    let slotsLabel = 'Per valid finding'
    if (slotMatch && slotMatch[1]) {
      const inner = slotMatch[1].trim()
      const numMatch = inner.match(/^(\d+)\s*slots?$/i)
      slotsLabel = numMatch ? `Up to ${numMatch[1]} payouts` : inner
    }

    const key = rawLevel.toLowerCase()
    const style = TIER_STYLES[key] || {
      label: rawLevel,
      headerBg: 'bg-white/10 text-zinc-200 border-b border-white/15',
      border: 'border-white/15',
      valueText: 'text-white',
      dot: 'bg-zinc-400',
    }
    parsed.push({
      level: style.label,
      amount,
      slotsLabel,
      ...style,
    })
  }
  return parsed
}
