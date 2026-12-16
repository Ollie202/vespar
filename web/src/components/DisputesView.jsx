import React, { useState } from 'react'
import { ArrowLeft, Check, Copy, ExternalLink, Gavel, History, Lock, ShieldAlert, ShieldCheck } from 'lucide-react'
import { GNOWEB_URL, formatGNOT, loadProfileMeta, shortenAddr } from '../lib/vesparClient'

export function DisputesView({ state, onBack, onSelectBounty, onSelectProfile }) {
  const [filter, setFilter] = useState('ALL')
  const [copiedJudge, setCopiedJudge] = useState('')
  const allDisputes = Object.values(state.disputes)
  const filtered = allDisputes.filter((d) => (filter === 'ALL' ? true : d.status === filter))
  const hasOpenDispute = allDisputes.some((d) => d.status === 'OPEN')
  const judges = state.judges || []
  const judgeHistory = state.judgeHistory || []

  const voteCountForJudge = (addr) =>
    allDisputes.reduce((acc, d) => acc + (d.votes && d.votes[addr] ? 1 : 0), 0)

  const handleCopyJudge = (addr) => {
    navigator.clipboard?.writeText(addr)
    setCopiedJudge(addr)
    setTimeout(() => setCopiedJudge(''), 1800)
  }

  return (
    <section className="flex-1 bg-dot-dark text-white py-10 md:py-14 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Bounties
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-400/25 text-[11px] font-semibold text-purple-200 mb-3">
              <Gavel className="w-3.5 h-3.5" /> 2-of-3 Judge Arbitration
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Arbitration & Disputes
            </h1>
            <p className="text-sm text-zinc-400 mt-1.5 max-w-xl">
              Cryptographically verified vulnerability disclosures and 7-day severity escalations ruled by the Vespar 2-of-3 panel.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {['ALL', 'OPEN', 'RESOLVED'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                  filter === f
                    ? 'bg-white text-black'
                    : 'bg-white/[0.06] text-zinc-300 hover:bg-white/10'
                }`}
              >
                {f === 'ALL' ? 'All Cases' : f === 'OPEN' ? 'Open' : 'Resolved'}
              </button>
            ))}
          </div>
        </div>

        {/* Active 3-Judge Registry & Immutable Rotation Log */}
        <div className="mb-8 rounded-3xl bg-[#0D0D10] border border-white/12 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#E8FF2A]" />
                  Active 3-Judge Arbitration Panel
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    hasOpenDispute
                      ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  {hasOpenDispute ? 'Panel Frozen (Active Dispute)' : 'Anti-Tamper Lock Armed'}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Every panel rotation is permanently logged on-chain and <code className="text-zinc-200">SetJudges</code> automatically locks whenever any dispute is open.
              </p>
            </div>
            <a
              href={`${GNOWEB_URL}:judges`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.07] hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition shrink-0"
            >
              Inspect On-Chain :judges
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {judges.map((addr, idx) => (
              <div
                key={addr}
                className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Judge Seat #{idx + 1} · {voteCountForJudge(addr)} vote{voteCountForJudge(addr) === 1 ? '' : 's'}
                  </div>
                  <div className="text-xs font-mono text-zinc-200 truncate mt-0.5" title={addr}>
                    {shortenAddr(addr)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyJudge(addr)}
                  title="Copy judge address"
                  className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/15 flex items-center justify-center text-zinc-300 shrink-0 cursor-pointer"
                >
                  {copiedJudge === addr ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ))}
          </div>

          {judgeHistory.length > 0 && (
            <div className="mt-4 pt-4 border-t border-white/10">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 mb-2">
                <History className="w-3.5 h-3.5 text-purple-300" />
                Immutable Panel Change Log ({judgeHistory.length})
              </div>
              <div className="space-y-1.5">
                {judgeHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 bg-black/40 rounded-xl px-3 py-2 border border-white/5"
                  >
                    <span className="text-zinc-200 font-medium">{entry.reason}</span>
                    <span className="font-mono text-[10px] text-zinc-500">
                      By {shortenAddr(entry.changedBy)} · {new Date(entry.changedAt * 1000).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center">
            <ShieldAlert className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-zinc-300">No disputes match this filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filtered.map((d) => {
              const b = state.bounties.find((x) => x.id === d.bountyID)
              const voteEntries = Object.values(d.votes || {})
              const approvals = voteEntries.filter((v) => v.approve).length
              return (
                <article
                  key={d.reportID}
                  onClick={() => onSelectBounty(d.bountyID)}
                  className="rounded-3xl bg-[#0D0D10] border border-white/12 p-6 hover:border-white/30 transition cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-bold text-white">
                        {b?.title || `Bounty #${d.bountyID}`} · Report #{d.reportID}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          d.status === 'RESOLVED'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                            : 'bg-red-500/15 text-red-300 border border-red-500/25'
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed bg-white/[0.03] border border-white/10 rounded-2xl p-3.5">
                      {d.revealedText}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-zinc-400">
                      Researcher:{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectProfile?.(d.hacker)
                        }}
                        className="font-bold text-zinc-200 hover:text-[#E8FF2A] transition cursor-pointer"
                      >
                        {loadProfileMeta(d.hacker)?.displayName || shortenAddr(d.hacker)}
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-purple-300 font-semibold">{approvals}/3 Approved</span>
                      {d.resolvedPayout > 0 && (
                        <span className="text-[#E8FF2A] font-extrabold">
                          {formatGNOT(d.resolvedPayout)} Paid
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
