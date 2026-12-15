import React, { useState } from 'react'
import { ArrowLeft, Gavel, ShieldAlert } from 'lucide-react'
import { formatGNOT, shortenAddr } from '../lib/vesparClient'

export function DisputesView({ state, onBack, onSelectBounty }) {
  const [filter, setFilter] = useState('ALL')
  const allDisputes = Object.values(state.disputes)
  const filtered = allDisputes.filter((d) => (filter === 'ALL' ? true : d.status === filter))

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
              Cryptographically verified vulnerability disclosures escalated to the Vespar arbitration panel. Two approving votes trigger automatic payout from escrow.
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
                        {b?.title || `Bounty #${d.bountyID}`} Â· Report #{d.reportID}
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
                      Researcher: <span className="font-mono text-zinc-200">{shortenAddr(d.hacker)}</span>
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
