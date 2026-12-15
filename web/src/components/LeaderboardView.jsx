import React, { useState } from 'react'
import { ArrowLeft, Award, CheckCircle2, Shield, Trophy } from 'lucide-react'
import { formatGNOT, formatUSD, loadProfileMeta, shortenAddr, ugnotToUsd } from '../lib/vesparClient'
import { ProfileAvatar } from './ProfileSetupModal'

export function LeaderboardView({ state, gnotPrice, onBack, onSelectBounty }) {
  const priceUsd = gnotPrice?.priceUsd || 1.0
  const [tab, setTab] = useState('hunters')
  const [sortBy, setSortBy] = useState('earned') // 'earned' | 'issues'

  const hunterRows = Object.entries(state.hackerEarnings)
    .map(([addr, earned]) => {
      const meta = loadProfileMeta(addr)
      const submitted = state.reports.filter((r) => r.hacker === addr)
      const paid = submitted.filter((r) => r.status === 'Paid' || r.status === 'RESOLVED')
      const earnedUsd = state.hackerEarningsUsd?.[addr] ?? ugnotToUsd(earned, priceUsd)
      return {
        addr,
        profile: meta,
        name: meta.displayName || shortenAddr(addr),
        handle: meta.handle || '',
        earned,
        earnedUsd,
        totalReports: submitted.length,
        paidReports: paid.length,
      }
    })
    .sort((a, b) =>
      sortBy === 'issues'
        ? b.paidReports - a.paidReports || b.earnedUsd - a.earnedUsd
        : b.earnedUsd - a.earnedUsd || b.paidReports - a.paidReports
    )

  const protocolRows = Object.entries(state.ownerPaidOnTime)
    .map(([addr, paidOnTime]) => {
      const meta = loadProfileMeta(addr)
      const owned = state.bounties.filter((b) => b.owner === addr)
      const locked = owned.reduce((acc, b) => acc + b.lockedAmount, 0)
      return {
        addr,
        name: meta.displayName || shortenAddr(addr),
        handle: meta.handle || '',
        paidOnTime,
        bountyCount: owned.length,
        locked,
        firstBountyId: owned[0]?.id || null,
      }
    })
    .sort((a, b) => b.paidOnTime - a.paidOnTime || b.locked - a.locked)

  const totalEarnedAll = hunterRows.reduce((sum, r) => sum + r.earned, 0)
  const totalEarnedUsdAll = hunterRows.reduce((sum, r) => sum + r.earnedUsd, 0)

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

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-semibold text-[#E8FF2A] mb-3">
              <Trophy className="w-3.5 h-3.5" /> On-Chain Reputation
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Leaderboard
            </h1>
            <p className="text-sm text-zinc-400 mt-1.5 max-w-xl">
              Verified rankings computed directly from settled payouts and on-time protocol disbursements on <code className="text-zinc-200">r/vespar</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('hunters')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                tab === 'hunters'
                  ? 'bg-white text-black'
                  : 'bg-white/[0.06] text-zinc-300 hover:bg-white/10'
              }`}
            >
              Top Bug Hunters
            </button>
            <button
              type="button"
              onClick={() => setTab('protocols')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                tab === 'protocols'
                  ? 'bg-white text-black'
                  : 'bg-white/[0.06] text-zinc-300 hover:bg-white/10'
              }`}
            >
              Trusted Protocols
            </button>
            {tab === 'hunters' && (
              <div className="inline-flex items-center rounded-full bg-white/[0.05] border border-white/10 p-0.5 ml-1">
                <button
                  type="button"
                  onClick={() => setSortBy('earned')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    sortBy === 'earned' ? 'bg-[#E8FF2A] text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  By Earnings
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('issues')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    sortBy === 'issues' ? 'bg-[#E8FF2A] text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  By Issues Solved
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">Total Paid to Researchers</div>
            <div className="text-2xl font-extrabold text-[#E8FF2A] mt-1">
              {formatUSD(totalEarnedUsdAll)}
            </div>
            <div className="text-[11px] font-mono text-zinc-500 mt-0.5">({formatGNOT(totalEarnedAll)})</div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">Ranked Researchers</div>
            <div className="text-2xl font-extrabold text-white mt-1">{hunterRows.length}</div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">Verified Protocols</div>
            <div className="text-2xl font-extrabold text-emerald-400 mt-1">{protocolRows.length}</div>
          </div>
        </div>

        {/* Table */}
        {tab === 'hunters' ? (
          <div className="rounded-3xl bg-[#0B0B0E] border border-white/12 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.04] text-[10px] uppercase tracking-wider text-zinc-400 border-b border-white/10">
                  <tr>
                    <th className="py-3.5 px-5">Rank</th>
                    <th className="py-3.5 px-5">Researcher</th>
                    <th className="py-3.5 px-5">Address</th>
                    <th className="py-3.5 px-5 text-right">Resolved Findings</th>
                    <th className="py-3.5 px-5 text-right">Total Earned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {hunterRows.map((row, idx) => (
                    <tr key={row.addr} className="hover:bg-white/[0.02] transition">
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-extrabold ${
                            idx === 0
                              ? 'bg-[#E8FF2A] text-black'
                              : idx === 1
                                ? 'bg-zinc-200 text-black'
                                : idx === 2
                                  ? 'bg-amber-500/80 text-black'
                                  : 'bg-white/10 text-zinc-300'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <ProfileAvatar profile={row.profile} address={row.addr} size="md" />
                          <div>
                            <div className="font-bold text-white text-sm">{row.name}</div>
                            {row.handle && <div className="text-[11px] text-zinc-500">{row.handle}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5 font-mono text-zinc-400">{shortenAddr(row.addr)}</td>
                      <td className="py-4 px-5 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
                          <Award className="w-3 h-3" /> {row.paidReports} paid
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="font-extrabold text-[#E8FF2A] text-sm">
                          {formatUSD(row.earnedUsd)}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500">({formatGNOT(row.earned)})</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-[#0B0B0E] border border-white/12 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.04] text-[10px] uppercase tracking-wider text-zinc-400 border-b border-white/10">
                  <tr>
                    <th className="py-3.5 px-5">Rank</th>
                    <th className="py-3.5 px-5">Protocol</th>
                    <th className="py-3.5 px-5">Owner Address</th>
                    <th className="py-3.5 px-5 text-right">Active Escrow</th>
                    <th className="py-3.5 px-5 text-right">Paid On Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {protocolRows.map((row, idx) => (
                    <tr
                      key={row.addr}
                      onClick={() => row.firstBountyId && onSelectBounty(row.firstBountyId)}
                      className={`hover:bg-white/[0.03] transition ${row.firstBountyId ? 'cursor-pointer' : ''}`}
                    >
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-extrabold ${
                            idx === 0 ? 'bg-emerald-400 text-black' : 'bg-white/10 text-zinc-300'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <div className="font-bold text-white text-sm flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-purple-400" />
                          {row.name}
                        </div>
                        <div className="text-[11px] text-zinc-500">{row.bountyCount} active program(s)</div>
                      </td>
                      <td className="py-4 px-5 font-mono text-zinc-400">{shortenAddr(row.addr)}</td>
                      <td className="py-4 px-5 text-right">
                        <div className="font-semibold text-white">{formatUSD(ugnotToUsd(row.locked, priceUsd))}</div>
                        <div className="text-[10px] font-mono text-zinc-500">({formatGNOT(row.locked)})</div>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {row.paidOnTime} On Time
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
