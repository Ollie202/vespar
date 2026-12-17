import React, { useRef, useState } from 'react'
import { Building2, Check, FileCode2, Github, Globe, Lock, Trash2, X } from 'lucide-react'
import {
  MIN_BOUNTY_USD,
  PLATFORM_FEE_BPS,
  UGNOT_PER_GNOT,
  calculatePlatformFee,
  formatGNOT,
  formatUSD,
} from '../lib/vesparClient'
import { BANNER_THEMES, BountyCardVisual } from './BountyCardVisual'

const CATEGORIES = ['DEX', 'DAO', 'Bridge', 'Lending', 'Staking', 'Wallet', 'Infra']
const QUICK_POOLS = [500, 1000, 2500, 5000, 10000]

// Per-finding payout caps (so a single pool can reward MANY researchers, not just 3!)
const PAYOUT_POLICIES = [
  {
    id: 'multi',
    label: 'Multi-Winner',
    desc: 'Up to 25% per critical · funds many hunters',
    ratios: { critical: 25, high: 10, medium: 5, low: 2 },
  },
  {
    id: 'impact',
    label: 'High-Impact',
    desc: 'Up to 50% per critical · balanced pool',
    ratios: { critical: 50, high: 20, medium: 8, low: 2 },
  },
  {
    id: 'headline',
    label: 'Max Critical',
    desc: 'Up to 80% for catastrophic exploits',
    ratios: { critical: 80, high: 25, medium: 10, low: 3 },
  },
]

export function CreateBountyModal({
  isProtocolApplication = false,
  gnotPrice,
  onClose,
  onCreate,
}) {
  const [title, setTitle] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [realmTarget, setRealmTarget] = useState('')
  const [category, setCategory] = useState('DEX')
  const [theme, setTheme] = useState('orange')
  const [usdAmount, setUsdAmount] = useState('2500')
  const [isCustomPool, setIsCustomPool] = useState(false)
  const [policyId, setPolicyId] = useState('multi')
  const [customTiers, setCustomTiers] = useState(null)
  const [rules, setRules] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const logoInputRef = useRef(null)
  const customUsdInputRef = useRef(null)

  const priceUsd = gnotPrice?.priceUsd || 1.0
  const parsedUsd = Math.max(0, parseFloat(usdAmount) || 0)
  const escrowUgnot = Math.round((parsedUsd / priceUsd) * UGNOT_PER_GNOT)
  const feeUgnot = calculatePlatformFee(escrowUgnot)
  const feeUsd = (feeUgnot / UGNOT_PER_GNOT) * priceUsd
  const totalUgnot = escrowUgnot + feeUgnot
  const totalUsd = parsedUsd + feeUsd

  const activePolicy = PAYOUT_POLICIES.find((p) => p.id === policyId) || PAYOUT_POLICIES[0]
  const activeTheme = BANNER_THEMES.find((t) => t.id === theme) || BANNER_THEMES[0]

  const parseTierNum = (raw, fallback) => {
    if (raw === undefined || raw === null) return fallback
    const n = parseFloat(String(raw))
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0
  }

  const presetCritical = Math.round((parsedUsd * activePolicy.ratios.critical) / 100)
  const presetHigh = Math.round((parsedUsd * activePolicy.ratios.high) / 100)
  const presetMedium = Math.round((parsedUsd * activePolicy.ratios.medium) / 100)
  const presetLow = Math.round((parsedUsd * activePolicy.ratios.low) / 100)

  const criticalUsd = parseTierNum(customTiers?.critical, presetCritical)
  const highUsd = parseTierNum(customTiers?.high, presetHigh)
  const mediumUsd = parseTierNum(customTiers?.medium, presetMedium)
  const lowUsd = parseTierNum(customTiers?.low, presetLow)

  const poolTooLow = parsedUsd < MIN_BOUNTY_USD
  const tierExceedsPool =
    criticalUsd > parsedUsd || highUsd > parsedUsd || mediumUsd > parsedUsd || lowUsd > parsedUsd

  const handleQuickPool = (amt) => {
    setIsCustomPool(false)
    setUsdAmount(String(amt))
    setCustomTiers(null)
  }

  const handleCustomPoolClick = () => {
    setIsCustomPool(true)
    setTimeout(() => customUsdInputRef.current?.focus(), 20)
  }

  const handleUsdInput = (val) => {
    setUsdAmount(val)
    setIsCustomPool(!QUICK_POOLS.includes(Number(val)))
  }

  const updateTierValue = (key, rawVal) => {
    // Allow clearing/typing freely without jumping back to 0 mid-keystroke
    const cleaned = rawVal.replace(/[^0-9]/g, '')
    setCustomTiers((prev) => ({
      critical: prev?.critical ?? String(presetCritical),
      high: prev?.high ?? String(presetHigh),
      medium: prev?.medium ?? String(presetMedium),
      low: prev?.low ?? String(presetLow),
      [key]: cleaned,
    }))
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setError('Company logo must be smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result)
        setError('')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!title.trim()) {
      setError('Enter your protocol or bounty name in Section 1.')
      return
    }
    if (!rules.trim()) {
      setError('Add short bounty rules in Section 3 (or click "Use Sample Rules").')
      return
    }
    if (!githubUrl.trim() && !realmTarget.trim()) {
      setError('Add a GitHub repo link or smart contract path in Section 3 so hunters know what to audit.')
      return
    }
    if (parsedUsd < MIN_BOUNTY_USD) {
      setError(`Minimum bounty pool is $${MIN_BOUNTY_USD} USD worth of GNOT to launch a campaign.`)
      return
    }
    if (tierExceedsPool) {
      setError(`No single severity payout can exceed your total ${formatUSD(parsedUsd)} locked pool.`)
      return
    }
    if (criticalUsd <= 0 && highUsd <= 0 && mediumUsd <= 0 && lowUsd <= 0) {
      setError('Set at least one positive severity payout amount.')
      return
    }
    if (isProtocolApplication && !logoUrl) {
      setError('Please upload your company logo.')
      return
    }

    const normalizeUrl = (u) => {
      const t = u.trim()
      if (!t) return ''
      return t.startsWith('http://') || t.startsWith('https://') ? t : `https://${t}`
    }

    const estSlots = (reward, share) =>
      reward > 0 ? Math.max(1, Math.floor((parsedUsd * share) / reward)) : 1
    const formattedTiers = `Critical: ${formatUSD(criticalUsd)} (${estSlots(criticalUsd, 0.4)} slots) | High: ${formatUSD(highUsd)} (${estSlots(highUsd, 0.3)} slots) | Medium: ${formatUSD(mediumUsd)} (${estSlots(mediumUsd, 0.2)} slots) | Low: ${formatUSD(lowUsd)} (${estSlots(lowUsd, 0.1)} slots)`

    setSubmitting(true)
    try {
      await onCreate({
        title: title.trim(),
        websiteUrl: normalizeUrl(websiteUrl),
        githubUrl: normalizeUrl(githubUrl),
        realmTarget: realmTarget.trim(),
        category,
        theme,
        logoUrl,
        rules: rules.trim(),
        severityTiers: formattedTiers,
        lockedAmount: escrowUgnot,
        platformFeeUgnot: feeUgnot,
        upgradeToOwner: isProtocolApplication,
      })
      onClose()
    } catch (err) {
      setError(err?.message || 'Failed to launch bounty')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-3xl bg-[#0D0D10] border border-white/15 p-6 md:p-7 shadow-2xl text-white my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Clean Header */}
        <div className="flex items-center gap-2.5 mb-1 pr-8">
          <div className="w-8 h-8 rounded-xl bg-[#E8FF2A] text-black flex items-center justify-center shrink-0">
            {isProtocolApplication ? <Building2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">
            {isProtocolApplication ? 'Apply as Protocol Owner' : 'Launch a Bounty'}
          </h2>
        </div>
        <p className="text-xs text-zinc-400 mb-5">
          Fund your bounty pool (min <strong className="text-white">${MIN_BOUNTY_USD}</strong>) to get verified and start receiving bug reports. {PLATFORM_FEE_BPS / 100}% platform fee.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* SECTION 1: Brand & Real Live Card Preview */}
          <div className="rounded-2xl bg-white/[0.025] border border-white/10 p-4 space-y-4">
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              1. Protocol Identity & Live Card Preview
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Real BountyCardVisual Live Preview */}
              <div className="sm:col-span-5">
                <BountyCardVisual theme={theme} category={category} logoUrl={logoUrl} />
              </div>

              <div className="sm:col-span-7 space-y-2.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Protocol or Bounty Name *"
                  className="w-full h-10 px-3.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-full bg-white text-black text-[11px] font-bold hover:bg-zinc-200 transition cursor-pointer"
                  >
                    {logoUrl ? 'Change Logo' : `Upload Logo${isProtocolApplication ? ' *' : ''}`}
                  </button>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className="px-2.5 py-1.5 rounded-full bg-white/10 text-zinc-300 text-[11px] hover:bg-red-500/20 hover:text-red-300 transition inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-zinc-500">
                  Leave empty to use the default 3D artwork, or upload your logo to display it centered on the card.
                </p>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Category Pills */}
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Category
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                      category === cat
                        ? 'bg-white text-black'
                        : 'bg-white/[0.05] text-zinc-300 hover:bg-white/12'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Banner Accent Swatches */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Card Banner Style
                </span>
                <span className="text-[11px] text-zinc-300 font-medium">{activeTheme.label}</span>
              </div>
              <div className="grid grid-cols-8 gap-2">
                {BANNER_THEMES.map((t) => {
                  const selected = theme === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      title={t.label}
                      className={`h-8 rounded-xl bg-gradient-to-br ${t.gradient} border transition flex items-center justify-center cursor-pointer ${
                        selected
                          ? 'border-white ring-2 ring-white/80 scale-105'
                          : 'border-white/15 opacity-80 hover:opacity-100'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* SECTION 2: Shared Bounty Pool & Per-Finding Caps */}
          <div className="rounded-2xl bg-white/[0.025] border border-white/10 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                2. Shared Bounty Pool & Per-Bug Caps
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                1 GNOT ≈ ${priceUsd.toFixed(2)} ({gnotPrice?.isLive ? gnotPrice.source : 'Ref'})
              </span>
            </div>

            {/* Quick Pool Chips + Custom Chip + Input */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_POOLS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickPool(amt)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-mono font-semibold transition cursor-pointer ${
                      !isCustomPool && parsedUsd === amt
                        ? 'bg-[#E8FF2A] text-black'
                        : 'bg-white/[0.05] text-zinc-300 hover:bg-white/12'
                    }`}
                  >
                    ${amt.toLocaleString()}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleCustomPoolClick}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    isCustomPool
                      ? 'bg-white text-black'
                      : 'bg-white/[0.05] text-zinc-300 hover:bg-white/12'
                  }`}
                >
                  Custom
                </button>
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 font-bold">$</span>
                <input
                  ref={customUsdInputRef}
                  type="number"
                  step="50"
                  min={MIN_BOUNTY_USD}
                  value={usdAmount}
                  onChange={(e) => handleUsdInput(e.target.value)}
                  placeholder="Enter custom USD pool (min $500)"
                  className={`w-full h-10 pl-7 pr-28 rounded-xl bg-black/50 border text-sm font-mono font-bold text-white focus:outline-none ${
                    poolTooLow
                      ? 'border-red-500/70 focus:border-red-400'
                      : 'border-white/15 focus:border-[#E8FF2A]'
                  }`}
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-zinc-400">
                  {formatGNOT(escrowUgnot)}
                </span>
              </div>
              {poolTooLow && (
                <div className="text-[11px] text-red-300 font-semibold">
                  Minimum lock is ${MIN_BOUNTY_USD} USD worth of GNOT ({formatGNOT(Math.round((MIN_BOUNTY_USD / priceUsd) * UGNOT_PER_GNOT))}) to launch a verified campaign.
                </div>
              )}
            </div>

            {/* Per-Finding Cap Policy Presets + 4 Editable Severity Boxes */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Manual Payout Per Criticality {customTiers ? '· Custom' : ''}
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {PAYOUT_POLICIES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPolicyId(p.id)
                        setCustomTiers(null)
                      }}
                      title={p.desc}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                        !customTiers && policyId === p.id
                          ? 'bg-white text-black'
                          : 'bg-white/[0.06] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  {customTiers && (
                    <button
                      type="button"
                      onClick={() => setCustomTiers(null)}
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8FF2A]/15 text-[#E8FF2A] hover:bg-[#E8FF2A]/25 transition cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  {
                    key: 'critical',
                    label: 'Critical',
                    raw: customTiers ? customTiers.critical : String(criticalUsd),
                    num: criticalUsd,
                    badge: 'text-red-300',
                  },
                  {
                    key: 'high',
                    label: 'High',
                    raw: customTiers ? customTiers.high : String(highUsd),
                    num: highUsd,
                    badge: 'text-amber-300',
                  },
                  {
                    key: 'medium',
                    label: 'Medium',
                    raw: customTiers ? customTiers.medium : String(mediumUsd),
                    num: mediumUsd,
                    badge: 'text-sky-300',
                  },
                  {
                    key: 'low',
                    label: 'Low',
                    raw: customTiers ? customTiers.low : String(lowUsd),
                    num: lowUsd,
                    badge: 'text-zinc-300',
                  },
                ].map((tier) => {
                  const tooHigh = tier.num > parsedUsd
                  const tierGnot = Math.round((tier.num / priceUsd) * UGNOT_PER_GNOT)
                  return (
                    <div
                      key={tier.key}
                      className={`rounded-xl bg-black/50 border p-2.5 ${
                        tooHigh ? 'border-red-500/60' : 'border-white/10'
                      }`}
                    >
                      <div className={`text-[10px] font-bold uppercase tracking-wider ${tier.badge} mb-1`}>
                        {tier.label}
                      </div>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-zinc-500 font-bold">$</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={tier.raw}
                          onChange={(e) => updateTierValue(tier.key, e.target.value)}
                          placeholder="0"
                          className="w-full h-8 pl-5 pr-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-mono font-bold text-white focus:outline-none focus:border-[#E8FF2A]"
                        />
                      </div>
                      <div className={`text-[9px] font-mono mt-1 truncate ${tooHigh ? 'text-red-300' : 'text-zinc-500'}`}>
                        {tooHigh ? 'Exceeds pool' : formatGNOT(tierGnot)}
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="text-[10px] text-zinc-500 mt-2">
                Type any exact dollar amount per criticality above, or click a preset. Funds pay out multiple winners from your {formatUSD(parsedUsd)} escrow until exhausted.
              </p>
            </div>

            {/* Compact Atomic Escrow + Fee Breakdown */}
            <div className="pt-2.5 border-t border-white/10 space-y-1 text-xs">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Locked into r/vespar Escrow (100% refundable after 7d timelock)</span>
                <span className="font-mono text-zinc-200">{formatGNOT(escrowUgnot)}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Platform Fee ({PLATFORM_FEE_BPS / 100}% atomic transfer)</span>
                <span className="font-mono text-zinc-200">
                  {formatUSD(feeUsd)} ({formatGNOT(feeUgnot)})
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/5">
                <span className="text-zinc-300 font-semibold">Total On-Chain Adena Lock</span>
                <span className="font-mono font-bold text-[#E8FF2A]">
                  {formatUSD(totalUsd)} ({formatGNOT(totalUgnot)})
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 3: Code Links & Bounty Rules */}
          <div className="rounded-2xl bg-white/[0.025] border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                3. Code Links &amp; Bounty Rules
              </span>
              <button
                type="button"
                onClick={() =>
                  setRules(
                    'In-scope: smart contract escrow, swap/vault logic, and access controls. Out-of-scope: UI typos, third-party RPC downtime, or already known issues.'
                  )
                }
                className="px-2.5 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/15 text-[10px] font-semibold text-[#E8FF2A] transition cursor-pointer"
              >
                Use Sample Rules
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <Github className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="Code Repo Link (GitHub) *"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
              </div>

              <div className="relative">
                <Globe className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="Website Link (optional)"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
              </div>
            </div>

            <div className="relative">
              <FileCode2 className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={realmTarget}
                onChange={(e) => setRealmTarget(e.target.value)}
                placeholder="Smart Contract / Realm Path (optional, e.g. gno.land/r/yourapp/vault)"
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
              />
            </div>

            <textarea
              rows={3}
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              placeholder="What bugs qualify and what is out of scope? (e.g. In-scope: smart contracts. Out-of-scope: UI typos or off-chain downtime.) *"
              className="w-full p-3.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] resize-none"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-zinc-500">
              Wallet: <strong className="text-zinc-300">Adena (Gno.land)</strong>
            </span>
            <button
              type="submit"
              disabled={submitting || poolTooLow || tierExceedsPool}
              className="px-6 py-2.5 rounded-full bg-[#E8FF2A] text-black text-xs font-bold tracking-wide hover:bg-[#d7ee1a] disabled:opacity-40 transition cursor-pointer"
            >
              {submitting
                ? 'Locking in Adena...'
                : poolTooLow
                  ? `Min $${MIN_BOUNTY_USD} Required`
                  : isProtocolApplication
                    ? `Lock ${formatUSD(totalUsd)} & Verify`
                    : `Lock ${formatUSD(totalUsd)} & Launch`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
