import React, { useState } from 'react'
import {
  ArrowLeft,
  Award,
  Check,
  Copy,
  ExternalLink,
  Gavel,
  Github,
  Globe,
  ShieldCheck,
  Trophy,
} from 'lucide-react'
import {
  formatGNOT,
  formatUSD,
  loadProfileMeta,
  shortenAddr,
  shortenHash,
  ugnotToUsd,
} from '../lib/vesparClient'
import { computeSubmissionSlots, computeTrustScore } from '../lib/trustScore'
import { ProfileAvatar } from './ProfileSetupModal'

function XIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function PublicProfileView({
  address,
  state,
  gnotPrice,
  profileVersion = 0,
  onBack,
  onSelectBounty,
}) {
  void profileVersion
  const [copied, setCopied] = useState(false)
  const priceUsd = gnotPrice?.priceUsd || 1.0
  const profile = loadProfileMeta(address)

  const reports = state.reports.filter((r) => r.hacker === address)
  const paidReports = reports.filter((r) => r.status === 'Paid' || r.status === 'RESOLVED')
  const disputesWon = reports.filter((r) => r.status === 'RESOLVED').length
  const totalEarned = state.hackerEarnings[address] || 0
  const totalEarnedUsd =
    state.hackerEarningsUsd?.[address] ?? ugnotToUsd(totalEarned, priceUsd)

  const slotStatus = computeSubmissionSlots(address, state.reports)
  const trustScore = computeTrustScore({
    connected: true,
    profile,
    validPaidCount: slotStatus.validPaid,
  })
  const accuracyPct =
    reports.length > 0 ? Math.round((paidReports.length / reports.length) * 100) : 100

  const handleCopy = () => {
    navigator.clipboard?.writeText(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <section className="flex-1 bg-dot-dark text-white py-10 md:py-14 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Leaderboard
        </button>

        {/* Researcher Public Hero Card */}
        <div className="rounded-3xl bg-[#0D0D10] border border-white/14 p-6 md:p-8 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <ProfileAvatar profile={profile} address={address} size="lg" />

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    {profile?.displayName || shortenAddr(address)}
                  </h1>
                  {profile?.handle && (
                    <span className="text-xs font-mono text-zinc-400">{profile.handle}</span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#E8FF2A]/15 text-[#E8FF2A] border border-[#E8FF2A]/30">
                    <Award className="w-3 h-3" /> {slotStatus.rank}
                  </span>
                  {trustScore.meetsThreshold && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <ShieldCheck className="w-3 h-3" /> Verified ({trustScore.score})
                    </span>
                  )}
                </div>

                <p className="text-sm text-zinc-300 max-w-2xl leading-relaxed">
                  {profile?.bio || 'Independent security researcher auditing Gno.land smart contracts on Vespar.'}
                </p>

                {/* Reach Out / Hiring Social Links */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {profile?.xHandle && (
                    <a
                      href={`https://x.com/${profile.xHandle.replace(/^@/, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-[#E8FF2A] transition"
                    >
                      <XIcon className="w-3 h-3" />
                      Reach Out on X ({profile.xHandle})
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>
                  )}
                  {profile?.github && (
                    <a
                      href={`https://github.com/${profile.github}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
                    >
                      <Github className="w-3.5 h-3.5" />
                      {profile.github}
                      {profile.githubRepos > 0 && (
                        <span className="text-zinc-400">· {profile.githubRepos} repos</span>
                      )}
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>
                  )}
                  {profile?.portfolioUrl && (
                    <a
                      href={profile.portfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 text-xs font-semibold text-[#E8FF2A] transition"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Portfolio
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[11px] font-mono text-zinc-400 transition cursor-pointer"
                  >
                    {shortenAddr(address)}
                    {copied ? <Check className="w-3 h-3 text-[#E8FF2A]" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Verified Track-Record Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              Total Bounty Earnings
            </div>
            <div className="text-2xl font-extrabold text-[#E8FF2A] mt-1">
              {formatUSD(totalEarnedUsd)}
            </div>
            <div className="text-[10px] font-mono text-zinc-500 mt-0.5">({formatGNOT(totalEarned)})</div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              Valid Findings Paid
            </div>
            <div className="text-2xl font-extrabold text-emerald-400 mt-1 flex items-center gap-1.5">
              <Trophy className="w-5 h-5" /> {paidReports.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              Disputes Won
            </div>
            <div className="text-2xl font-extrabold text-purple-300 mt-1 flex items-center gap-1.5">
              <Gavel className="w-5 h-5" /> {disputesWon}
            </div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              Signal Rate
            </div>
            <div className="text-2xl font-extrabold text-white mt-1">{accuracyPct}%</div>
            <div className="text-[10px] text-zinc-500 mt-0.5">{reports.length} total committed</div>
          </div>
        </div>

        {/* Verified On-Chain Findings Track Record */}
        <div className="mt-8">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-400 mb-3">
            Verified Audit &amp; Payout History ({reports.length})
          </h2>

          <div className="rounded-3xl bg-[#0D0D10] border border-white/12 overflow-hidden">
            {reports.length === 0 ? (
              <div className="p-10 text-center text-xs text-zinc-500">
                No public findings recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.04] text-[10px] uppercase tracking-wider text-zinc-400 border-b border-white/10">
                    <tr>
                      <th className="py-3.5 px-5">Protocol Audited</th>
                      <th className="py-3.5 px-5">On-Chain Proof</th>
                      <th className="py-3.5 px-5">Outcome</th>
                      <th className="py-3.5 px-5 text-right">Reward</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {reports.map((r) => {
                      const bounty = state.bounties.find((b) => b.id === r.bountyID)
                      return (
                        <tr
                          key={r.id}
                          onClick={() => onSelectBounty(r.bountyID)}
                          className="hover:bg-white/[0.03] transition cursor-pointer"
                        >
                          <td className="py-4 px-5">
                            <div className="font-bold text-white text-sm">
                              {bounty?.title || `Bounty #${r.bountyID}`}
                            </div>
                            {r.revealedText && (
                              <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 max-w-md">
                                {r.revealedText}
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-5 font-mono text-zinc-400">
                            {shortenHash(r.commitHash)}
                          </td>
                          <td className="py-4 px-5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                r.status === 'Paid' || r.status === 'RESOLVED'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : r.status === 'DISPUTED'
                                    ? 'bg-red-500/15 text-red-300'
                                    : 'bg-blue-500/15 text-blue-300'
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right">
                            {r.paidAmount > 0 ? (
                              <>
                                <div className="font-extrabold text-[#E8FF2A] text-sm">
                                  {formatUSD(r.paidAmountUsd ?? ugnotToUsd(r.paidAmount, priceUsd))}
                                </div>
                                <div className="text-[10px] font-mono text-zinc-500">
                                  ({formatGNOT(r.paidAmount)})
                                </div>
                              </>
                            ) : (
                              <span className="text-zinc-500">Pending</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
