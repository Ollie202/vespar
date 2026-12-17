import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Github,
  Globe,
  Lock,
  Trophy,
  Wallet,
  X,
} from 'lucide-react'
import {
  formatGNOT,
  formatUSD,
  hasAdena,
  loadProfileMeta,
  shortenAddr,
  ugnotToUsd,
} from '../lib/vesparClient'
import { computeSubmissionSlots } from '../lib/trustScore'
import { ProfileAvatar } from './ProfileSetupModal'

function XIcon({ className = 'w-3 h-3' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function LeaderboardView({
  state,
  gnotPrice,
  connected = false,
  walletAddr = '',
  walletError = '',
  profileVersion = 0,
  onConnectAdena,
  onTogglePrivacy,
  onBack,
  onSelectBounty,
  onSelectProfile,
}) {
  void profileVersion
  const priceUsd = gnotPrice?.priceUsd || 1.0
  const [tab, setTab] = useState('hunters')
  const [sortBy, setSortBy] = useState('earned') // 'earned' | 'issues'

  const hunterRows = Object.entries(state.hackerEarnings)
    .map(([addr, earned]) => {
      const meta = loadProfileMeta(addr)
      const submitted = state.reports.filter((r) => r.hacker === addr)
      const paid = submitted.filter((r) => r.status === 'Paid' || r.status === 'RESOLVED')
      const earnedUsd = state.hackerEarningsUsd?.[addr] ?? ugnotToUsd(earned, priceUsd)
      const slotInfo = computeSubmissionSlots(addr, state.reports)
      return {
        addr,
        profile: meta,
        name: meta.displayName || shortenAddr(addr),
        handle: meta.handle || '',
        isHidden: Boolean(meta.hideFromLeaderboard),
        rank: slotInfo.rank,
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

  const protocolOwnerSet = new Set([
    ...Object.keys(state.ownerPaidOnTime || {}),
    ...(state.bounties || []).map((b) => b.owner).filter(Boolean),
  ])

  const protocolRows = Array.from(protocolOwnerSet)
    .map((addr) => {
      const paidOnTime = state.ownerPaidOnTime?.[addr] || 0
      const meta = loadProfileMeta(addr)
      const owned = state.bounties.filter((b) => b.owner === addr)
      const locked = owned.reduce((acc, b) => acc + b.lockedAmount, 0)
      return {
        addr,
        profile: {
          ...meta,
          avatarDataUrl: owned[0]?.logoUrl || meta.companyLogoUrl || meta.avatarDataUrl || '',
        },
        name:
          meta.displayName && !meta.displayName.startsWith('Hunter ')
            ? meta.displayName
            : owned[0]?.title || shortenAddr(addr),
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

  const myHunterIdx = connected ? hunterRows.findIndex((r) => r.addr === walletAddr) : -1
  const myProtocolIdx = connected ? protocolRows.findIndex((r) => r.addr === walletAddr) : -1
  const myProfile = connected ? loadProfileMeta(walletAddr) : null
  const mySlotInfo = connected ? computeSubmissionSlots(walletAddr, state.reports) : null
  const myHunterRow = myHunterIdx >= 0 ? hunterRows[myHunterIdx] : null
  const myProtocolRow = myProtocolIdx >= 0 ? protocolRows[myProtocolIdx] : null

  return (
    <section className="relative flex-1 bg-dot-dark text-white py-10 md:py-14 px-4 sm:px-6">
      {/* Blurred Connect Wallet Popup Overlay when disconnected */}
      {!connected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4">
          <div className="relative max-w-md w-full rounded-3xl bg-[#0D0D10] border border-white/15 p-7 sm:p-8 text-center shadow-2xl">
            <button
              type="button"
              onClick={onBack}
              aria-label="Close wallet prompt"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-[#E8FF2A] text-black flex items-center justify-center mx-auto mb-5 shadow-lg">
              <Trophy className="w-7 h-7" />
            </div>

            <div className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
              Connect to Gno.land
            </div>
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              Unlock the Leaderboard
            </h2>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Connect your wallet to see your live rank, top security researchers, verified payout history, and clickable hiring profiles.
            </p>

            <div className="mt-6 space-y-2.5 text-left">
              <button
                type="button"
                onClick={onConnectAdena}
                className="w-full py-3 px-4 rounded-xl bg-[#E8FF2A] text-black text-xs font-extrabold hover:bg-[#d7ee1a] transition flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Wallet className="w-4 h-4" /> Connect Adena Wallet
                </span>
                <span className="text-[10px] font-bold">
                  {hasAdena() ? 'Detected' : 'Gno.land'}
                </span>
              </button>

              {!hasAdena() && (
                <a
                  href="https://adena.app"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-zinc-200 text-xs font-semibold transition flex items-center justify-between"
                >
                  <span>Install Adena Extension</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </a>
              )}
            </div>

            {walletError && (
              <p className="mt-3 text-[11px] text-red-400 leading-snug">{walletError}</p>
            )}

            <p className="mt-4 text-[11px] text-zinc-500 leading-snug">
              Gno.land uses native <span className="font-mono text-zinc-400">g1...</span> addresses via Adena Wallet.
            </p>
          </div>
        </div>
      )}

      <div
        className={`max-w-6xl mx-auto transition duration-200 ${
          !connected ? 'blur-md pointer-events-none select-none opacity-60' : ''
        }`}
      >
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
              <Trophy className="w-3.5 h-3.5" /> On-Chain Reputation &amp; Talent Directory
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Leaderboard
            </h1>
            <p className="text-sm text-zinc-400 mt-1.5 max-w-xl">
              Click any researcher to inspect their verified audit track record, linked X &amp; GitHub profiles, and reach out directly for private audits or security roles.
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
              Total Paid to Researchers
            </div>
            <div className="text-2xl font-extrabold text-[#E8FF2A] mt-1">
              {formatUSD(totalEarnedUsdAll)}
            </div>
            <div className="text-[11px] font-mono text-zinc-500 mt-0.5">({formatGNOT(totalEarnedAll)})</div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
              Ranked Researchers
            </div>
            <div className="text-2xl font-extrabold text-white mt-1">{hunterRows.length}</div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
              Verified Protocols
            </div>
            <div className="text-2xl font-extrabold text-emerald-400 mt-1">{protocolRows.length}</div>
          </div>
        </div>

        {/* Connected User's Live Position Card */}
        {connected && (
          <div className="mb-6 rounded-3xl bg-[#0D0D10] border border-[#E8FF2A]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#E8FF2A] text-black font-extrabold text-sm flex items-center justify-center shrink-0">
              {tab === 'hunters'
                ? myHunterIdx >= 0
                  ? `#${myHunterIdx + 1}`
                  : '—'
                : myProtocolIdx >= 0
                  ? `#${myProtocolIdx + 1}`
                  : '—'}
            </div>
            <ProfileAvatar profile={myProfile} address={walletAddr} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E8FF2A]">
                  Your Position
                </span>
                {mySlotInfo && tab === 'hunters' && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/10 text-zinc-300">
                    {mySlotInfo.rank}
                  </span>
                )}
              </div>
              <div className="text-base font-extrabold text-white truncate">
                {myProfile?.displayName || shortenAddr(walletAddr)}
              </div>
              <div className="text-xs text-zinc-400">
                {tab === 'hunters'
                  ? myHunterRow
                    ? `Ranked #${myHunterIdx + 1} of ${hunterRows.length} · ${myHunterRow.paidReports} valid finding${myHunterRow.paidReports === 1 ? '' : 's'} paid`
                    : 'Unranked yet — submit your first valid bug report to enter the leaderboard.'
                  : myProtocolRow
                    ? `Ranked #${myProtocolIdx + 1} of ${protocolRows.length} · ${myProtocolRow.paidOnTime} paid on time`
                    : 'Not listed as a protocol owner yet.'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
            <div className="sm:text-right">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                {tab === 'hunters' ? 'Your Earnings' : 'Active Escrow'}
              </div>
              <div className="text-lg font-extrabold text-[#E8FF2A]">
                {tab === 'hunters'
                  ? formatUSD(myHunterRow?.earnedUsd || 0)
                  : formatUSD(ugnotToUsd(myProtocolRow?.locked || 0, priceUsd))}
              </div>
            </div>
            {tab === 'hunters' && onTogglePrivacy && (
              <button
                type="button"
                onClick={onTogglePrivacy}
                title="Toggle whether your stats & profile appear publicly on the Leaderboard"
                className={`px-3.5 py-2 rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer border ${
                  myProfile?.hideFromLeaderboard
                    ? 'bg-amber-500/15 text-amber-200 border-amber-400/30 hover:bg-amber-500/25'
                    : 'bg-white/[0.06] text-zinc-300 border-white/15 hover:bg-white/12 hover:text-white'
                }`}
              >
                {myProfile?.hideFromLeaderboard ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" /> Hidden
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" /> Public
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                tab === 'hunters'
                  ? onSelectProfile?.(walletAddr)
                  : myProtocolRow?.firstBountyId
                    ? onSelectBounty?.(myProtocolRow.firstBountyId)
                    : onBack?.()
              }
              className="px-4 py-2 rounded-full bg-white text-black hover:bg-[#E8FF2A] text-xs font-bold transition inline-flex items-center gap-1 cursor-pointer"
            >
              {tab === 'hunters' ? 'Public Profile' : 'View Program'}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        )}

        {/* Table */}
        {tab === 'hunters' ? (
          <div className="rounded-3xl bg-[#0B0B0E] border border-white/12 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.04] text-[10px] uppercase tracking-wider text-zinc-400 border-b border-white/10">
                  <tr>
                    <th className="py-3.5 px-5">Rank</th>
                    <th className="py-3.5 px-5">Researcher</th>
                    <th className="py-3.5 px-5">Socials &amp; Contact</th>
                    <th className="py-3.5 px-5 text-right">Resolved Findings</th>
                    <th className="py-3.5 px-5 text-right">Total Earned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {hunterRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 px-5 text-center text-xs text-zinc-500">
                        No paid findings recorded yet — submit the first verified bug report to claim Rank #1.
                      </td>
                    </tr>
                  ) : (
                  hunterRows.map((row, idx) => {
                    const isMe = connected && row.addr === walletAddr
                    const isMasked = row.isHidden
                    return (
                    <tr
                      key={row.addr}
                      onClick={() => !isMasked && onSelectProfile?.(row.addr)}
                      className={`group transition ${
                        isMasked ? 'cursor-default opacity-80' : 'cursor-pointer'
                      } ${
                        isMe
                          ? 'bg-[#E8FF2A]/[0.07] hover:bg-[#E8FF2A]/[0.11]'
                          : isMasked
                            ? 'bg-white/[0.01]'
                            : 'hover:bg-white/[0.03]'
                      }`}
                    >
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
                          {isMasked ? (
                            <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-zinc-400 shrink-0">
                              <EyeOff className="w-4 h-4" />
                            </div>
                          ) : (
                            <ProfileAvatar profile={row.profile} address={row.addr} size="md" />
                          )}
                          <div>
                            <div
                              className={`font-bold text-sm flex items-center gap-1.5 transition ${
                                isMasked ? 'text-zinc-300' : 'text-white group-hover:text-[#E8FF2A]'
                              }`}
                            >
                              <span>{isMasked ? 'Anonymous Researcher' : row.name}</span>
                              {isMe && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-[#E8FF2A] text-black">
                                  You
                                </span>
                              )}
                              {isMasked ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/10 text-zinc-400">
                                  <Lock className="w-2.5 h-2.5" /> Private
                                </span>
                              ) : (
                                <>
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/10 text-zinc-300">
                                    {row.rank}
                                  </span>
                                  <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition" />
                                </>
                              )}
                            </div>
                            {!isMasked && row.handle && (
                              <div className="text-[11px] text-zinc-500">{row.handle}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5" onClick={(e) => e.stopPropagation()}>
                        {isMasked ? (
                          <span className="text-[11px] text-zinc-500 italic">Hidden on leaderboard</span>
                        ) : (
                        <div className="flex items-center gap-1.5">
                          {row.profile?.xHandle && (
                            <a
                              href={`https://x.com/${row.profile.xHandle.replace(/^@/, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              title={`Reach out on X (${row.profile.xHandle})`}
                              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-zinc-300 flex items-center justify-center transition"
                            >
                              <XIcon className="w-3 h-3" />
                            </a>
                          )}
                          {row.profile?.github && (
                            <a
                              href={`https://github.com/${row.profile.github}`}
                              target="_blank"
                              rel="noreferrer"
                              title={`GitHub: ${row.profile.github}`}
                              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-zinc-300 flex items-center justify-center transition"
                            >
                              <Github className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {row.profile?.portfolioUrl && (
                            <a
                              href={row.profile.portfolioUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Portfolio website"
                              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-[#E8FF2A] hover:text-black text-zinc-300 flex items-center justify-center transition"
                            >
                              <Globe className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right">
                        {isMasked ? (
                          <span className="text-zinc-500 font-mono">•••</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
                            <Award className="w-3 h-3" /> {row.paidReports} paid
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right">
                        {isMasked ? (
                          <span className="text-zinc-500 font-mono">Hidden</span>
                        ) : (
                          <>
                            <div className="font-extrabold text-[#E8FF2A] text-sm">
                              {formatUSD(row.earnedUsd)}
                            </div>
                            <div className="text-[10px] font-mono text-zinc-500">({formatGNOT(row.earned)})</div>
                          </>
                        )}
                      </td>
                    </tr>
                    )
                  })
                  )}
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
                    <th className="py-3.5 px-5">Links</th>
                    <th className="py-3.5 px-5 text-right">Active Escrow</th>
                    <th className="py-3.5 px-5 text-right">Paid On Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {protocolRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 px-5 text-center text-xs text-zinc-500">
                        No verified protocols listed yet.
                      </td>
                    </tr>
                  ) : (
                  protocolRows.map((row, idx) => (
                    <tr
                      key={row.addr}
                      onClick={() => row.firstBountyId && onSelectBounty(row.firstBountyId)}
                      className={`group hover:bg-white/[0.03] transition ${row.firstBountyId ? 'cursor-pointer' : ''}`}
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
                        <div className="flex items-center gap-3">
                          <ProfileAvatar profile={row.profile} address={row.addr} size="md" />
                          <div>
                            <div className="font-bold text-white text-sm group-hover:text-[#E8FF2A] transition">
                              {row.name}
                            </div>
                            <div className="text-[11px] text-zinc-500">
                              {row.bountyCount} active program{row.bountyCount === 1 ? '' : 's'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          {row.profile?.portfolioUrl && (
                            <a
                              href={row.profile.portfolioUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Website"
                              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-zinc-300 flex items-center justify-center transition"
                            >
                              <Globe className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {row.profile?.github && (
                            <a
                              href={`https://github.com/${row.profile.github}`}
                              target="_blank"
                              rel="noreferrer"
                              title="GitHub"
                              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-zinc-300 flex items-center justify-center transition"
                            >
                              <Github className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="font-semibold text-white">
                          {formatUSD(ugnotToUsd(row.locked, priceUsd))}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500">({formatGNOT(row.locked)})</div>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {row.paidOnTime} On Time
                        </span>
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
