import React, { useState } from 'react'
import { Lock, X } from 'lucide-react'
import { UGNOT_PER_GNOT } from '../lib/parleyClient'

export function CreateBountyModal({ onClose, onCreate, walletMode }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('DEX')
  const [theme, setTheme] = useState('orange')
  const [gnotAmount, setGnotAmount] = useState('25')
  const [tiers, setTiers] = useState('Critical: 15 GNOT | High: 7 GNOT | Medium: 3 GNOT')
  const [rules, setRules] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const parsed = parseFloat(gnotAmount)
    if (!title.trim() || !rules.trim() || !tiers.trim()) {
      setError('Please fill in title, rules, and severity tiers.')
      return
    }
    if (Number.isNaN(parsed) || parsed <= 0) {
      setError('Locked GNOT amount must be greater than 0.')
      return
    }
    setSubmitting(true)
    try {
      await onCreate({
        title: title.trim(),
        category,
        theme,
        rules: rules.trim(),
        severityTiers: tiers.trim(),
        lockedAmount: Math.round(parsed * UGNOT_PER_GNOT),
      })
      onClose()
    } catch (err) {
      setError(err?.message || 'Failed to create bounty')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg rounded-3xl bg-[#0D0D10] border border-white/15 p-6 md:p-7 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-xl bg-[#E8FF2A] text-black flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">Launch a Bounty</h2>
        </div>
        <p className="text-xs text-zinc-400 mb-5">
          Lock native GNOT into <code className="text-zinc-200">r/parley</code> escrow with a mandatory 7-day anti-rug withdrawal timelock.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Bounty Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. PrismLend Margin Vault"
              className="w-full h-11 px-4 rounded-xl bg-white/[0.04] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Lock GNOT
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={gnotAmount}
                onChange={(e) => setGnotAmount(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white/[0.04] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-[#E8FF2A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#151519] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E8FF2A]"
              >
                <option value="DEX">DEX</option>
                <option value="DAO">DAO</option>
                <option value="Bridge">Bridge</option>
                <option value="Lending">Lending</option>
                <option value="Staking">Staking</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Card Style
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#151519] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E8FF2A]"
              >
                <option value="orange">Neon Orange</option>
                <option value="purple">Electric Purple</option>
                <option value="metallic">Dark Metallic</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Severity Tiers
            </label>
            <input
              type="text"
              value={tiers}
              onChange={(e) => setTiers(e.target.value)}
              className="w-full h-11 px-4 rounded-xl bg-white/[0.04] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E8FF2A]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Scope & Rules
            </label>
            <textarea
              rows={3}
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              placeholder="Describe in-scope realms, invariants, and out-of-scope findings..."
              className="w-full p-3.5 rounded-xl bg-white/[0.04] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] resize-none"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-zinc-500">
              Mode: <strong className="text-zinc-300">{walletMode === 'adena' ? 'Adena Wallet' : 'Demo Mode'}</strong>
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#E8FF2A] text-black text-xs font-bold tracking-wide hover:bg-[#d7ee1a] disabled:opacity-50 transition cursor-pointer"
            >
              {submitting ? 'Locking Escrow...' : `Lock ${gnotAmount || 0} GNOT & Create`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
