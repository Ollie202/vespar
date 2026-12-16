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
  walletMode,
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

  const criticalUsd =
    customTiers?.critical != null
      ? customTiers.critical
      : Math.round((parsedUsd * activePolicy.ratios.critical) / 100)
  const highUsd =
    customTiers?.high != null
      ? customTiers.high
      : Math.round((parsedUsd * activePolicy.ratios.high) / 100)
  const mediumUsd =
    customTiers?.medium != null
      ? customTiers.medium
      : Math.round((parsedUsd * activePolicy.ratios.medium) / 100)
  const lowUsd =
    customTiers?.low != null
      ? customTiers.low
      : Math.round((parsedUsd * activePolicy.ratios.low) / 100)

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
    setCustomTiers(null)
  }

  const updateTierValue = (key, rawVal) => {
    const num = Math.max(0, Math.min(parsedUsd, parseInt(rawVal || '0', 10) || 0))
    setCustomTiers({
      critical: key === 'critical' ? num : criticalUsd,
      high: key === 'high' ? num : highUsd,
      medium: key === 'medium' ? num : mediumUsd,
      low: key === 'low' ? num : lowUsd,
    })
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

    if (!title.trim() || !rules.trim()) {
      setError('Please enter a protocol title and scope rules.')
      return
    }
    if (!githubUrl.trim() && !realmTarget.trim()) {
      setError('Please provide at least a GitHub repo URL or Gno.land realm path so hunters know what to audit.')
      return
    }
    if (parsedUsd < MIN_BOUNTY_USD) {
      setError(`Minimum bounty pool is $${MIN_BOUNTY_USD} USD.`)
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
                  className="w-full h-10 pl-7 pr-24 rounded-xl bg-black/50 border border-white/15 text-sm font-mono font-bold text-white focus:outline-none focus:border-[#E8FF2A]"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-zinc-400">
                  {formatGNOT(escrowUgnot)}
                </span>
              </div>
            </div>

            {/* Per-Finding Cap Policy Presets + 4 Editable Severity Boxes */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Max Payout Per Valid Bug (Multi-Winner Pool)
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
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { key: 'critical', label: 'Critical', val: criticalUsd, badge: 'text-red-300' },
                  { key: 'high', label: 'High', val: highUsd, badge: 'text-amber-300' },
                  { key: 'medium', label: 'Medium', val: mediumUsd, badge: 'text-sky-300' },
                  { key: 'low', label: 'Low', val: lowUsd, badge: 'text-zinc-300' },
                ].map((tier) => (
                  <div key={tier.key} className="rounded-xl bg-black/50 border border-white/10 p-2.5">
                    <div className={`text-[10px] font-bold uppercase tracking-wider ${tier.badge} mb-1`}>
                      {tier.label}
                    </div>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-zinc-500 font-bold">$</span>
                      <input
                        type="number"
                        min="0"
                        max={parsedUsd}
                        value={tier.val}
                        onChange={(e) => updateTierValue(tier.key, e.target.value)}
                        className="w-full h-8 pl-5 pr-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-mono font-bold text-white focus:outline-none focus:border-[#E8FF2A]"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-zinc-500 mt-2">
                Each severity is a per-finding cap, not a one-time split — multiple hunters get paid from your {formatUSD(parsedUsd)} pool until it runs out.
              </p>
            </div>

            {/* Compact Fee Summary */}
            <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-zinc-400">
                Pool + {PLATFORM_FEE_BPS / 100}% Platform Fee ({formatUSD(feeUsd)})
              </span>
              <span className="font-mono font-bold text-[#E8FF2A]">
                {formatUSD(totalUsd)} ({formatGNOT(totalUgnot)})
              </span>
            </div>
          </div>

          {/* SECTION 3: Targets In Scope & Rules */}
          <div className="rounded-2xl bg-white/[0.025] border border-white/10 p-4 space-y-3">
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              3. Targets In Scope & Rules
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <Github className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="GitHub Repo URL *"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
              </div>

              <div className="relative">
                <Globe className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="Protocol Website (https://...)"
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
                placeholder="Gno.land Realm Path (e.g. gno.land/r/yourprotocol/vault)"
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
              />
            </div>

            <textarea
              rows={3}
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              placeholder="List in-scope contracts/files, core invariants, and out-of-scope items... *"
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
              Wallet: <strong className="text-zinc-300">{walletMode === 'adena' ? 'Adena' : 'Sandbox'}</strong>
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#E8FF2A] text-black text-xs font-bold tracking-wide hover:bg-[#d7ee1a] disabled:opacity-50 transition cursor-pointer"
            >
              {submitting
                ? 'Locking...'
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
