import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Gavel,
  History,
  Lock,
  Radio,
  ShieldCheck,
} from 'lucide-react'
import {
  GNOWEB_URL,
  VESPAR_MEDIATOR_ADDRESS,
  formatGNOT,
  formatUSD,
  loadProfileMeta,
  shortenAddr,
  shortenHash,
  ugnotToUsd,
} from '../lib/vesparClient'
import { ProfileAvatar } from './ProfileSetupModal'

export function ActivityView({
  state,
  gnotPrice,
  connected = false,
  walletAddr = '',
  profileVersion = 0,
  onToggleHacktivityPrivacy,
  onBack,
  onSelectBounty,
  onSelectProfile,
}) {
  void profileVersion
  const [tab, setTab] = useState('all') // 'all' | 'payouts' | 'disclosures' | 'council'
  const [copiedJudge, setCopiedJudge] = useState('')
  const priceUsd = gnotPrice?.priceUsd || 1.0
  const myProfile = connected ? loadProfileMeta(walletAddr) : null

  // Build public Hacktivity feed (strictly excludes OPEN / unpatched private disputes to honor Embargo policy)
  const settledReports = state.reports
    .filter((r) => r.status === 'Paid' || r.status === 'RESOLVED')
    .map((r) => {
      const bounty = state.bounties.find((b) => b.id === r.bountyID)
      const hunterMeta = loadProfileMeta(r.hacker)
      const ownerMeta = bounty ? loadProfileMeta(bounty.owner) : null
      const companyName =
        ownerMeta?.displayName && !ownerMeta.displayName.startsWith('Hunter ')
          ? ownerMeta.displayName
          : bounty?.title || `Bounty #${r.bountyID}`
      const payoutUsd = r.paidAmountUsd ?? ugnotToUsd(r.paidAmount, priceUsd)
      const isCoordinatedDisclosure = Boolean(r.revealedText && r.status === 'RESOLVED')
      return {
        id: `rep-${r.id}`,
        reportId: r.id,
        bountyId: r.bountyID,
        bountyTitle: bounty?.title || `Bounty #${r.bountyID}`,
        bountyLogo: bounty?.logoUrl || '',
        companyName,
        category: bounty?.category || 'Protocol',
        hackerAddr: r.hacker,
        hunterMeta,
        hunterName: hunterMeta?.displayName || shortenAddr(r.hacker),
        isAnonymous: Boolean(hunterMeta?.hideFromHacktivity),
        commitHash: r.commitHash,
        status: r.status,
        payoutUgnot: r.paidAmount,
        payoutUsd,
        revealedText: isCoordinatedDisclosure ? r.revealedText : '',
        isCoordinatedDisclosure,
        timestamp: r.paidAt || r.submittedAt,
      }
    })
    .sort((a, b) => b.timestamp - a.timestamp)

  const filteredItems = settledReports.filter((item) => {
    if (tab === 'payouts') return item.status === 'Paid'
    if (tab === 'disclosures') return item.isCoordinatedDisclosure
    return true
  })

  const allDisputes = Object.values(state.disputes || {})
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

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8FF2A]/12 border border-[#E8FF2A]/30 text-[11px] font-semibold text-[#E8FF2A] mb-3">
              <Radio className="w-3.5 h-3.5" /> Live Feed &amp; Coordinated Disclosures
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Hacktivity
            </h1>
            <p className="text-sm text-zinc-400 mt-1.5 max-w-2xl">
              Live feed of verified Gno.land bounty payouts and post-patch coordinated disclosures. Active mediations remain strictly private until resolved.
            </p>
            {connected && onToggleHacktivityPrivacy && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleHacktivityPrivacy}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                    myProfile?.hideFromHacktivity
                      ? 'bg-amber-500/15 text-amber-200 border-amber-400/30 hover:bg-amber-500/25'
                      : 'bg-white/[0.06] text-zinc-200 border-white/15 hover:bg-white/12'
                  }`}
                >
                  {myProfile?.hideFromHacktivity ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Your Hacktivity: Anonymous
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Your Hacktivity: Public
                    </>
                  )}
                </button>
                <span className="text-[11px] text-zinc-500">
                  {myProfile?.hideFromHacktivity
                    ? 'Your findings display as "Discovered by Anonymous".'
                    : 'Your findings link directly to your public profile.'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Activity' },
              { id: 'payouts', label: 'Paid Bounties' },
              { id: 'disclosures', label: 'Disclosed Fixes' },
              { id: 'council', label: 'Security Council' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTab(f.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                  tab === f.id
                    ? 'bg-white text-black'
                    : 'bg-white/[0.06] text-zinc-300 hover:bg-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Security Council & On-Chain Audit Log Tab */}
        {tab === 'council' ? (
          <div className="rounded-3xl bg-[#0D0D10] border border-white/12 p-6 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#E8FF2A]" />
                    Active 2-of-3 Security Council
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      hasOpenDispute
                        ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
                    }`}
                  >
                    <Lock className="w-3 h-3" />
                    {hasOpenDispute ? 'Panel Frozen (Active Case)' : 'Anti-Tamper Lock Armed'}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1.5 max-w-2xl leading-relaxed">
                  Private mediations are ruled by this 3-seat council when a protocol ghosts or underpays a valid vulnerability. Every rotation is permanently logged on-chain and <code className="text-zinc-200">SetJudges</code> freezes automatically whenever any mediation is open.
                </p>
              </div>
              <a
                href={`${GNOWEB_URL}:judges`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black hover:bg-[#E8FF2A] text-xs font-bold transition shrink-0"
              >
                Inspect On-Chain :judges
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {judges.map((addr, idx) => (
                <div
                  key={addr}
                  className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Council Seat #{idx + 1}
                      {addr.toLowerCase() === VESPAR_MEDIATOR_ADDRESS.toLowerCase() ? (
                        <span className="text-[#E8FF2A]"> · Lead Mediator</span>
                      ) : null}{' '}
                      · {voteCountForJudge(addr)} ruling{voteCountForJudge(addr) === 1 ? '' : 's'}
                    </div>
                    <div className="text-xs font-mono text-zinc-200 truncate mt-1" title={addr}>
                      {shortenAddr(addr)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyJudge(addr)}
                    title="Copy council address"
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
              <div className="pt-5 border-t border-white/10">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 mb-2.5">
                  <History className="w-3.5 h-3.5 text-purple-300" />
                  Immutable On-Chain Council Rotation Log ({judgeHistory.length})
                </div>
                <div className="space-y-2">
                  {judgeHistory.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 bg-black/40 rounded-2xl px-4 py-3 border border-white/10"
                    >
                      <span className="text-zinc-200 font-medium">{entry.reason}</span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        By {shortenAddr(entry.changedBy)} · {new Date(entry.changedAt * 1000).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center text-xs text-zinc-500">
            No public disclosures match this filter yet.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                onClick={() => onSelectBounty(item.bountyId)}
                className="group rounded-3xl bg-[#0D0D10] border border-white/12 p-5 sm:p-6 hover:border-white/30 transition cursor-pointer"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <ProfileAvatar
                      profile={{ displayName: item.companyName, avatarDataUrl: item.bountyLogo }}
                      address={item.bountyTitle}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-zinc-200">
                          {item.category}
                        </span>
                        {item.isCoordinatedDisclosure ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/15 text-purple-200 border border-purple-400/30">
                            <Gavel className="w-3 h-3" /> Resolved &amp; Disclosed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                            <CheckCircle2 className="w-3 h-3" /> Paid Privately
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-extrabold text-white group-hover:text-[#E8FF2A] transition flex items-center gap-1.5">
                        <span>{item.bountyTitle}</span>
                        <ArrowUpRight className="w-4 h-4 opacity-50 group-hover:opacity-100" />
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          Discovered by{' '}
                          {item.isAnonymous ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-zinc-300 italic">
                              <EyeOff className="w-3 h-3 text-zinc-500" />
                              Anonymous
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                onSelectProfile?.(item.hackerAddr)
                              }}
                              className="font-bold text-white hover:text-[#E8FF2A] underline decoration-white/25 underline-offset-2 transition cursor-pointer"
                            >
                              {item.hunterName}
                            </button>
                          )}
                        </span>
                        <span>·</span>
                        <span className="font-mono text-[11px] text-zinc-500">
                          Proof {shortenHash(item.commitHash)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                      Bounty Awarded
                    </div>
                    <div className="text-xl font-extrabold text-[#E8FF2A] mt-0.5">
                      {formatUSD(item.payoutUsd)}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500">
                      ({formatGNOT(item.payoutUgnot)})
                    </div>
                  </div>
                </div>

                {item.revealedText ? (
                  <div className="mt-4 rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 text-xs text-zinc-300 leading-relaxed">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 mb-1 flex items-center gap-1">
                      <Award className="w-3 h-3" /> Post-Patch Coordinated Disclosure Summary
                    </div>
                    {item.revealedText}
                  </div>
                ) : (
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-1.5 text-[11px] text-zinc-500">
                    <Lock className="w-3 h-3 text-emerald-400" />
                    Report details remain under private embargo; SHA-256 discovery proof and payout verified on-chain.
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
