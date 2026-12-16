import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Gavel,
  Github,
  Globe,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  UserCheck,
  Wallet,
} from 'lucide-react'
import {
  DEMO_ACCOUNTS,
  ROLE_LABELS,
  formatGNOT,
  formatUSD,
  loadProfileMeta,
  shortenAddr,
  shortenHash,
  ugnotToUsd,
} from '../lib/vesparClient'
import { computeSubmissionSlots, computeTrustScore } from '../lib/trustScore'
import { ProfileAvatar } from './ProfileSetupModal'

export function ProfilePage({
  connected,
  walletMode,
  walletAddr,
  profileVersion,
  gnotPrice,
  state,
  onBack,
  onConnectAdena,
  onConnectSandbox,
  onSwitchSandboxAccount,
  onDisconnect,
  onSelectBounty,
  onOpenCreateBounty,
  onApplyProtocolOwner,
  onOpenEditProfile,
}) {
  const [activeTab, setActiveTab] = useState('submissions')
  const [copied, setCopied] = useState(false)
  const priceUsd = gnotPrice?.priceUsd || 1.0

  // Re-read profile whenever profileVersion increments
  void profileVersion
  const profile = connected ? loadProfileMeta(walletAddr) : null

  if (!connected) {
    return (
      <section className="flex-1 bg-dot-dark text-white py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full rounded-3xl bg-[#0D0D10] border border-white/15 p-8 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-[#E8FF2A] text-black flex items-center justify-center mx-auto mb-4">
            <Wallet className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Connect Your Wallet</h1>
          <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
            Connect Adena Wallet to view your escrowed bounties, committed SHA-256 bug reports, payouts, and arbitration queue.
          </p>
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={onConnectAdena}
              className="w-full py-3 rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 transition cursor-pointer"
            >
              Connect Adena Wallet
            </button>
            <button
              type="button"
              onClick={onConnectSandbox}
              className="w-full py-3 rounded-full bg-[#E8FF2A] text-black text-xs font-bold hover:bg-[#d7ee1a] transition cursor-pointer"
            >
              Continue with Sandbox Wallet
            </button>
          </div>
        </div>
      </section>
    )
  }

  const isJudge = state.judges.includes(walletAddr)
  const isOwner = profile?.role === 'owner' || state.bounties.some((b) => b.owner === walletAddr)
  const myBounties = state.bounties.filter((b) => b.owner === walletAddr)
  const myReports = state.reports.filter((r) => r.hacker === walletAddr)
  const myDisputes = Object.values(state.disputes).filter(
    (d) => isJudge || d.hacker === walletAddr || myBounties.some((b) => b.id === d.bountyID)
  )

  const totalEarned = state.hackerEarnings[walletAddr] || 0
  const totalEarnedUsd = state.hackerEarningsUsd?.[walletAddr] ?? ugnotToUsd(totalEarned, priceUsd)
  const totalEscrowed = myBounties.reduce((sum, b) => sum + b.lockedAmount, 0)
  const paidOnTime = state.ownerPaidOnTime[walletAddr] || 0
  const paidSubmissions = myReports.filter((r) => r.status === 'Paid' || r.status === 'RESOLVED').length
  const slotStatus = computeSubmissionSlots(walletAddr, state.reports)
  const trustScore = computeTrustScore({
    connected,
    profile,
    validPaidCount: slotStatus.validPaid,
  })

  const handleCopy = () => {
    navigator.clipboard?.writeText(walletAddr)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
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

        {/* Profile Header Card */}
        <div className="rounded-3xl bg-[#0D0D10] border border-white/15 p-6 md:p-8 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <ProfileAvatar profile={profile} address={walletAddr} size="lg" />

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight text-white">
                    {profile?.displayName || shortenAddr(walletAddr)}
                  </h1>
                  {profile?.handle && (
                    <span className="text-xs font-mono text-zinc-400">{profile.handle}</span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {isOwner ? 'Protocol Owner' : ROLE_LABELS[walletAddr] || 'Bug Hunter'}
                  </span>
                  {isJudge && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-200 border border-purple-400/30 inline-flex items-center gap-1">
                      <Gavel className="w-3 h-3" /> Judge
                    </span>
                  )}
                </div>

                {profile?.bio && (
                  <p className="text-xs text-zinc-400 max-w-xl leading-relaxed">{profile.bio}</p>
                )}

                {/* Wallet + Connected Accounts Row */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[11px] font-mono text-zinc-300 transition cursor-pointer"
                  >
                    {shortenAddr(walletAddr)}
                    {copied ? <Check className="w-3 h-3 text-[#E8FF2A]" /> : <Copy className="w-3 h-3 text-zinc-400" />}
                  </button>

                  {profile?.github && (
                    <a
                      href={`https://github.com/${profile.github}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[11px] text-zinc-200 transition"
                    >
                      <Github className="w-3 h-3" /> {profile.github}
                      {profile.githubRepos > 0 && (
                        <span className="text-zinc-500">· {profile.githubRepos} repos</span>
                      )}
                    </a>
                  )}

                  {profile?.xHandle && (
                    <a
                      href={`https://x.com/${profile.xHandle.replace(/^@/, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[11px] text-zinc-200 transition"
                    >
                      X: {profile.xHandle}
                    </a>
                  )}

                  {profile?.portfolioUrl && (
                    <a
                      href={profile.portfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[11px] text-[#E8FF2A] transition"
                    >
                      <Globe className="w-3 h-3" /> Portfolio <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Profile Actions */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenEditProfile}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit Profile
              </button>
              {isOwner ? (
                <button
                  type="button"
                  onClick={onOpenCreateBounty}
                  className="px-4 py-2 rounded-full bg-[#E8FF2A] hover:bg-[#d7ee1a] text-xs font-bold text-black inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Launch Bounty
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onApplyProtocolOwner}
                  className="px-4 py-2 rounded-full bg-[#E8FF2A] hover:bg-[#d7ee1a] text-xs font-bold text-black inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5" /> Apply as Protocol Owner
                </button>
              )}
              <button
                type="button"
                onClick={onDisconnect}
                className="px-4 py-2 rounded-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-xs font-semibold text-red-300 inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Disconnect
              </button>
            </div>
          </div>

          {/* Researcher Rank, Active Slots & Vespar Trust Score Strip */}
          <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <Award className="w-3.5 h-3.5 text-[#E8FF2A]" />
                  Rank: <span className="text-white">{slotStatus.rank}</span>
                </span>
                <span className="text-xs font-extrabold text-[#E8FF2A]">
                  {slotStatus.slotsLeft} / {slotStatus.maxSlots} slots left
                </span>
              </div>
              <div className="flex gap-1.5">
                {Array.from({ length: slotStatus.maxSlots }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 flex-1 rounded-full ${
                      idx < slotStatus.slotsLeft ? 'bg-[#E8FF2A]' : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-zinc-500">
                Confirmed &amp; paid bug reports refund your slot immediately.
                {slotStatus.nextRank
                  ? ` ${slotStatus.bugsToNextRank} more valid finding${slotStatus.bugsToNextRank === 1 ? '' : 's'} to unlock ${slotStatus.nextRank}.`
                  : ' Highest Sentinel slot limit unlocked.'}
              </p>
            </div>

            <div
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-2 ${
                trustScore.meetsThreshold
                  ? 'bg-emerald-500/[0.06] border-emerald-500/25'
                  : 'bg-sky-500/[0.06] border-sky-500/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white">
                  <ShieldCheck
                    className={`w-3.5 h-3.5 ${
                      trustScore.meetsThreshold ? 'text-emerald-400' : 'text-sky-300'
                    }`}
                  />
                  Vespar Trust Score
                  {!trustScore.isGateEnforced && (
                    <span className="text-[10px] font-normal text-zinc-400">(Enforced on Mainnet)</span>
                  )}
                </span>
                <span
                  className={`text-xs font-extrabold ${
                    trustScore.meetsThreshold ? 'text-emerald-300' : 'text-sky-300'
                  }`}
                >
                  {trustScore.score} / {trustScore.minRequired}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    trustScore.meetsThreshold ? 'bg-emerald-400' : 'bg-sky-400'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((trustScore.score / trustScore.minRequired) * 100))}%`,
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-zinc-400">
                  {trustScore.meetsThreshold
                    ? 'Verified identity — ready for Mainnet anti-spam gating.'
                    : 'Link GitHub (+15), X (+10), or Portfolio (+5) to reach 25+.'}
                </span>
                {!trustScore.meetsThreshold && (
                  <button
                    type="button"
                    onClick={onOpenEditProfile}
                    className="inline-flex items-center gap-1 font-bold text-white hover:text-[#E8FF2A] transition cursor-pointer shrink-0"
                  >
                    Add Socials <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sandbox Role Switcher — Bug Hunter FIRST */}
          {walletMode === 'demo' && (
            <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-zinc-500 mr-1 inline-flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5" /> Switch Sandbox Identity:
              </span>
              {[
                { label: 'Bug Hunter (0xKestrel)', addr: DEMO_ACCOUNTS.hacker },
                { label: 'Protocol Owner', addr: DEMO_ACCOUNTS.owner },
                { label: 'Judge #1', addr: DEMO_ACCOUNTS.judge1 },
                { label: 'Judge #2', addr: DEMO_ACCOUNTS.judge2 },
              ].map((acc) => (
                <button
                  key={acc.addr}
                  type="button"
                  onClick={() => onSwitchSandboxAccount(acc.addr)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    walletAddr === acc.addr
                      ? 'bg-white text-black'
                      : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 4 Key Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Total Earned</div>
            <div className="text-xl font-extrabold text-[#E8FF2A] mt-1">
              {formatUSD(totalEarnedUsd)}
            </div>
            <div className="text-[10px] font-mono text-zinc-500 mt-0.5">({formatGNOT(totalEarned)})</div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Escrowed Bounties</div>
            <div className="text-xl font-extrabold text-white mt-1">
              {formatUSD(ugnotToUsd(totalEscrowed, priceUsd))}
            </div>
            <div className="text-[10px] font-mono text-zinc-500 mt-0.5">({formatGNOT(totalEscrowed)})</div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Paid On Time</div>
            <div className="text-xl font-extrabold text-emerald-400 mt-1">{paidOnTime}</div>
          </div>
          <div className="rounded-2xl bg-[#0D0D10] border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Reports Settled</div>
            <div className="text-xl font-extrabold text-purple-300 mt-1">
              {paidSubmissions} / {myReports.length}
            </div>
          </div>
        </div>

        {/* Activity Tabs — Submissions first since Bug Hunter is default */}
        <div className="mt-8">
          <div className="flex flex-wrap gap-2 mb-5">
            {[
              { id: 'submissions', label: `My Submissions (${myReports.length})` },
              { id: 'bounties', label: `My Bounties (${myBounties.length})` },
              { id: 'disputes', label: `${isJudge ? 'Council Queue' : 'Private Mediations'} (${myDisputes.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-white text-black'
                    : 'bg-white/[0.06] text-zinc-300 hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'submissions' && (
            <div className="rounded-3xl bg-[#0D0D10] border border-white/12 overflow-hidden">
              {myReports.length === 0 ? (
                <div className="p-10 text-center text-xs text-zinc-500">
                  No SHA-256 bug reports committed by this address yet. Click any active bounty to submit a proof.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/[0.04] text-[10px] uppercase tracking-wider text-zinc-400 border-b border-white/10">
                      <tr>
                        <th className="py-3 px-4">Report</th>
                        <th className="py-3 px-4">Bounty</th>
                        <th className="py-3 px-4">Commit Hash</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Payout</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {myReports.map((r) => {
                        const b = state.bounties.find((x) => x.id === r.bountyID)
                        return (
                          <tr
                            key={r.id}
                            onClick={() => onSelectBounty(r.bountyID)}
                            className="hover:bg-white/[0.03] transition cursor-pointer"
                          >
                            <td className="py-3.5 px-4 font-mono text-zinc-300">#{r.id}</td>
                            <td className="py-3.5 px-4 font-semibold text-white">{b?.title || `Bounty #${r.bountyID}`}</td>
                            <td className="py-3.5 px-4 font-mono text-zinc-400">{shortenHash(r.commitHash)}</td>
                            <td className="py-3.5 px-4">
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
                            <td className="py-3.5 px-4 text-right font-bold text-[#E8FF2A]">
                              {r.paidAmount > 0
                                ? formatUSD(r.paidAmountUsd ?? ugnotToUsd(r.paidAmount, priceUsd))
                                : 'Pending'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'bounties' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myBounties.length === 0 ? (
                <div className="md:col-span-2 rounded-3xl border border-dashed border-white/15 p-10 text-center">
                  <ShieldCheck className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-zinc-300">No bounties created by this address yet.</p>
                  <button
                    type="button"
                    onClick={isOwner ? onOpenCreateBounty : onApplyProtocolOwner}
                    className="mt-4 px-5 py-2 rounded-full bg-[#E8FF2A] text-black text-xs font-bold cursor-pointer"
                  >
                    {isOwner ? 'Launch a Bounty' : 'Apply as Protocol Owner ($500 min)'}
                  </button>
                </div>
              ) : (
                myBounties.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => onSelectBounty(b.id)}
                    className="rounded-2xl bg-[#0D0D10] border border-white/12 p-5 hover:border-white/30 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Bounty #{b.id} · {b.category}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300">
                        {b.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-1.5">{b.title}</h3>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="text-[#E8FF2A] font-bold">
                        {formatUSD(ugnotToUsd(b.lockedAmount, priceUsd))}{' '}
                        <span className="text-zinc-500 font-mono font-normal">({formatGNOT(b.lockedAmount)})</span>
                      </span>
                      <span className="text-zinc-400">
                        {state.reports.filter((r) => r.bountyID === b.id).length} reports →
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'disputes' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 px-4 py-3 text-xs text-zinc-400 flex items-center justify-between gap-2">
                <span>
                  <strong className="text-white">Private Mediation Channel:</strong> Active mediations are hidden from public feeds and visible only to the submitting researcher, protocol owner, and seated 3-judge council.
                </span>
              </div>
              {myDisputes.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 p-10 text-center text-xs text-zinc-500">
                  No private mediations associated with this address.
                </div>
              ) : (
                myDisputes.map((d) => {
                  const b = state.bounties.find((x) => x.id === d.bountyID)
                  return (
                    <div
                      key={d.reportID}
                      onClick={() => onSelectBounty(d.bountyID)}
                      className="rounded-2xl bg-[#0D0D10] border border-white/12 p-5 hover:border-white/30 transition cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-sm font-bold text-white">
                          {b?.title || `Bounty #${d.bountyID}`} · Report #{d.reportID}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            d.status === 'RESOLVED'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-red-500/15 text-red-300'
                          }`}
                        >
                          {d.status} ({Object.keys(d.votes || {}).length}/3 votes)
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{d.revealedText}</p>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
