import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileCode2,
  Gavel,
  GitCommitHorizontal,
  Github,
  Globe,
  Hash,
  Lock,
  Send,
  ShieldAlert,
  Shuffle,
  X,
} from 'lucide-react'
import {
  DEMO_ACCOUNTS,
  UGNOT_PER_GNOT,
  WITHDRAW_TIMELOCK_SEC,
  formatGNOT,
  sha256Hex,
  shortenAddr,
  shortenHash,
} from '../lib/vesparClient'

const SEVERITIES = [
  { id: 'Critical', cls: 'bg-red-500/20 text-red-300 border-red-500/40' },
  { id: 'High', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  { id: 'Medium', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  { id: 'Low', cls: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/40' },
]

function randomSalt() {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  return 'vespar-' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function realmPathToUrl(realmPath = '') {
  const clean = realmPath.trim().replace(/^https?:\/\//, '')
  if (!clean) return ''
  if (clean.startsWith('gno.land/')) {
    return `https://onyx.testnets.gno.land/${clean.slice('gno.land/'.length)}`
  }
  return `https://onyx.testnets.gno.land/${clean.replace(/^\/+/, '')}`
}

export function BountyDetailModal({
  bounty,
  reports,
  disputes,
  ownerPaidCount,
  walletMode,
  onClose,
  onSubmitHash,
  onApproveAndPay,
  onRevealAndDispute,
  onJudgeVote,
  onRequestWithdraw,
  onExecuteWithdraw,
  onSimFastForward,
}) {
  const [activeTab, setActiveTab] = useState('submit')
  const [feedback, setFeedback] = useState(null)
  const [lastReceipt, setLastReceipt] = useState(null)
  const [copiedReceipt, setCopiedReceipt] = useState(false)

  // Structured Private Vulnerability Report state
  const [severity, setSeverity] = useState('Critical')
  const [bugTitle, setBugTitle] = useState('')
  const [affectedTarget, setAffectedTarget] = useState(bounty.realmTarget || '')
  const [pocText, setPocText] = useState('')
  const [pocLink, setPocLink] = useState('')
  const [secretSalt, setSecretSalt] = useState(() => randomSalt())
  const [computedHash, setComputedHash] = useState('')

  // Approve & Pay state
  const payableReports = reports.filter((r) => r.status === 'COMMITTED' || r.status === 'DISPUTED')
  const [payReportId, setPayReportId] = useState(payableReports[0]?.id || '')
  const [payGnot, setPayGnot] = useState('10')

  // Reveal & Dispute / Severity Escalation state (supports COMMITTED + Paid within 7-day window)
  const disputableReports = reports.filter(
    (r) => !disputes[r.id] && (r.status === 'COMMITTED' || r.status === 'Paid')
  )
  const [disputeReportId, setDisputeReportId] = useState(disputableReports[0]?.id || '')
  const [revealText, setRevealText] = useState('')
  const [revealSalt, setRevealSalt] = useState('')
  const [revealHashPreview, setRevealHashPreview] = useState('')

  // Judge Vote state
  const openDisputes = reports.filter((r) => disputes[r.id]?.status === 'OPEN')
  const [judgeReportId, setJudgeReportId] = useState(openDisputes[0]?.id || '')
  const [selectedJudge, setSelectedJudge] = useState(DEMO_ACCOUNTS.judge1)
  const [judgeApprove, setJudgeApprove] = useState(true)
  const [judgePayoutGnot, setJudgePayoutGnot] = useState('15')

  const packagedReportText =
    bugTitle.trim() && pocText.trim()
      ? `[${severity}] ${bugTitle.trim()} | Target: ${affectedTarget.trim() || bounty.title} | PoC: ${pocText.trim()}${pocLink.trim() ? ` | Ref: ${pocLink.trim()}` : ''}`
      : ''

  useEffect(() => {
    if (!packagedReportText) {
      setComputedHash('')
      return
    }
    let alive = true
    sha256Hex(packagedReportText + secretSalt).then((h) => {
      if (alive) setComputedHash(h)
    })
    return () => {
      alive = false
    }
  }, [packagedReportText, secretSalt])

  useEffect(() => {
    if (!revealText) {
      setRevealHashPreview('')
      return
    }
    let alive = true
    sha256Hex(revealText + revealSalt).then((h) => {
      if (alive) setRevealHashPreview(h)
    })
    return () => {
      alive = false
    }
  }, [revealText, revealSalt])

  useEffect(() => {
    if (payableReports.length > 0 && !payableReports.some((r) => String(r.id) === String(payReportId))) {
      setPayReportId(payableReports[0].id)
    }
  }, [reports])

  useEffect(() => {
    if (disputableReports.length > 0 && !disputableReports.some((r) => String(r.id) === String(disputeReportId))) {
      setDisputeReportId(disputableReports[0].id)
    }
  }, [reports, disputes])

  useEffect(() => {
    if (openDisputes.length > 0 && !openDisputes.some((r) => String(r.id) === String(judgeReportId))) {
      setJudgeReportId(openDisputes[0].id)
    }
  }, [reports, disputes])

  const nowSec = Math.floor(Date.now() / 1000)
  const hasOpenDispute = openDisputes.length > 0
  const withdrawRemaining =
    bounty.withdrawRequestedAt > 0
      ? bounty.withdrawRequestedAt + WITHDRAW_TIMELOCK_SEC - nowSec
      : null

  const runAction = async (fn, successMsg) => {
    setFeedback(null)
    try {
      await fn()
      setFeedback({ type: 'success', text: successMsg })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Action failed' })
    }
  }

  const handleCopyReceipt = () => {
    if (!lastReceipt) return
    const payload = `Vespar Proof Receipt\nBounty: ${bounty.title}\nCommit Hash: ${lastReceipt.hash}\nExact Report Text: ${lastReceipt.text}\nSecret Salt: ${lastReceipt.salt}`
    navigator.clipboard?.writeText(payload)
    setCopiedReceipt(true)
    setTimeout(() => setCopiedReceipt(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 md:p-6">
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#0C0C0F] border border-white/15 p-6 md:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close bounty modal"
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-zinc-200">
            {bounty.category}
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
              bounty.status === 'ACTIVE'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : bounty.status === 'WITHDRAW_PENDING'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'bg-zinc-500/20 text-zinc-400 border border-zinc-500/30'
            }`}
          >
            {bounty.status}
          </span>
          {hasOpenDispute && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/15 text-red-300 border border-red-500/30">
              Active Dispute
            </span>
          )}
        </div>

        <h2 className="text-2xl font-extrabold text-white tracking-tight pr-10">{bounty.title}</h2>

        {/* Targets In Scope Bar — GitHub, Website, Live Realm Code */}
        {(bounty.githubUrl || bounty.websiteUrl || bounty.realmTarget) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {bounty.githubUrl && (
              <a
                href={bounty.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-bold hover:bg-[#E8FF2A] transition"
              >
                <Github className="w-3.5 h-3.5" />
                Audit GitHub Repo
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            )}
            {bounty.websiteUrl && (
              <a
                href={bounty.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
              >
                <Globe className="w-3.5 h-3.5 text-sky-300" />
                Website
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            )}
            {bounty.realmTarget && (
              <a
                href={realmPathToUrl(bounty.realmTarget)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 text-xs font-mono text-zinc-200 transition"
              >
                <FileCode2 className="w-3.5 h-3.5 text-[#E8FF2A]" />
                {bounty.realmTarget}
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            )}
          </div>
        )}

        {/* Key Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Locked Escrow</div>
            <div className="text-lg font-extrabold text-[#E8FF2A] mt-0.5">{formatGNOT(bounty.lockedAmount)}</div>
          </div>
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Protocol Owner</div>
            <div className="text-xs font-mono text-zinc-200 mt-1">{shortenAddr(bounty.owner)}</div>
            <div className="text-[11px] text-emerald-400 mt-0.5">Paid On Time: {ownerPaidCount}</div>
          </div>
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">7-Day Anti-Rug Timelock</div>
            <div className="text-xs text-zinc-200 mt-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              {bounty.status === 'CLOSED'
                ? 'Escrow Closed'
                : bounty.status === 'ACTIVE'
                  ? 'Protected (No withdraw pending)'
                  : hasOpenDispute
                    ? 'Frozen by active dispute'
                    : withdrawRemaining > 0
                      ? `${Math.floor(withdrawRemaining / 86400)}d ${Math.floor((withdrawRemaining % 86400) / 3600)}h left`
                      : '7d elapsed — ready to withdraw'}
            </div>
            {bounty.status !== 'CLOSED' && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {bounty.status === 'ACTIVE' && (
                  <button
                    type="button"
                    onClick={() =>
                      runAction(() => onRequestWithdraw(bounty.id), '7-day withdrawal timelock started.')
                    }
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white transition cursor-pointer"
                  >
                    Request Withdraw
                  </button>
                )}
                {bounty.status === 'WITHDRAW_PENDING' && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(() => onExecuteWithdraw(bounty.id), 'Remaining escrow withdrawn to owner.')
                      }
                      className="px-2.5 py-1 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-[10px] font-semibold text-amber-200 transition cursor-pointer"
                    >
                      Execute Withdraw
                    </button>
                    {walletMode === 'demo' && withdrawRemaining > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(() => onSimFastForward(bounty.id), 'Simulated +7 days elapsed.')
                        }
                        className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-zinc-300 transition cursor-pointer"
                      >
                        +7d Sim
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Scope & Tiers */}
        <div className="mt-5 rounded-2xl bg-white/[0.025] border border-white/10 p-4 space-y-2.5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Severity Tiers</div>
            <div className="text-xs font-medium text-zinc-200 mt-0.5">{bounty.severityTiers}</div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Scope & Rules</div>
            <p className="text-xs text-zinc-300 leading-relaxed mt-0.5">{bounty.rules}</p>
          </div>
        </div>

        {/* Reports Table */}
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2.5">
            Submitted Reports ({reports.length})
          </h3>
          {reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-5 text-center text-xs text-zinc-500">
              No reports committed yet. Submit a private SHA-256 bug report below.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.04] text-[10px] uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="py-2.5 px-3">ID</th>
                    <th className="py-2.5 px-3">Commit Hash</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Payout</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {reports.map((r) => {
                    const disp = disputes[r.id]
                    const voteCount = disp ? Object.keys(disp.votes || {}).length : 0
                    return (
                      <tr key={r.id} className="bg-white/[0.01]">
                        <td className="py-2.5 px-3 font-mono text-zinc-300">#{r.id}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-400" title={r.commitHash}>
                          {shortenHash(r.commitHash)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                        <td className="py-2.5 px-3 font-semibold text-white">
                          {r.paidAmount > 0 ? formatGNOT(r.paidAmount) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-zinc-300 max-w-[220px]">
                          {r.revealedText ? (
                            <div className="space-y-0.5">
                              <p className="text-[11px] leading-snug text-zinc-200">{r.revealedText}</p>
                              {disp && (
                                <span className="text-[10px] text-purple-300">
                                  Judge Votes: {voteCount}/3 ({disp.status})
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-500 italic">Hidden (commit-reveal)</span>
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

        {/* Interactive Actions */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="flex flex-wrap gap-2 mb-4">
            {[
              { id: 'submit', label: 'Submit Bug Report', icon: Hash },
              { id: 'pay', label: 'Approve & Pay', icon: CheckCircle2 },
              { id: 'dispute', label: 'Reveal & Dispute', icon: ShieldAlert },
              { id: 'judge', label: 'Judge Vote', icon: Gavel },
            ].map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id)
                    setFeedback(null)
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-black'
                      : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              )
            })}
          </div>

          {feedback && (
            <div
              className={`mb-4 p-3 rounded-xl text-xs border flex flex-wrap items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                  : 'bg-red-500/15 border-red-500/30 text-red-200'
              }`}
            >
              <span>{feedback.text}</span>
              {feedback.type === 'success' && lastReceipt && activeTab === 'submit' && (
                <button
                  type="button"
                  onClick={handleCopyReceipt}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-black text-[10px] font-bold hover:bg-[#E8FF2A] transition cursor-pointer"
                >
                  {copiedReceipt ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedReceipt ? 'Copied Receipt' : 'Copy Proof Receipt'}
                </button>
              )}
            </div>
          )}

          {/* Tab 1: Structured Private Bug Report (Immunefi / Sherlock style) */}
          {activeTab === 'submit' && (
            <div className="space-y-3 rounded-2xl bg-white/[0.025] border border-white/10 p-4">
              <p className="text-xs text-zinc-400 leading-relaxed">
                <strong className="text-white">Never open a public GitHub PR</strong> — that leaks the exploit. Fill out your vulnerability report below; Vespar hashes it locally with <strong className="text-white">SHA-256</strong> and anchors only the proof on-chain.
              </p>

              {/* Proposed Severity Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mr-1">
                  Proposed Severity:
                </span>
                {SEVERITIES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSeverity(s.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                      severity === s.id
                        ? s.cls
                        : 'bg-white/[0.04] text-zinc-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {s.id}
                  </button>
                ))}
              </div>

              {/* Title + Affected Target */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <Bug className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bugTitle}
                    onChange={(e) => setBugTitle(e.target.value)}
                    placeholder="Vulnerability title *"
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                  />
                </div>
                <div className="relative">
                  <FileCode2 className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={affectedTarget}
                    onChange={(e) => setAffectedTarget(e.target.value)}
                    placeholder="Affected contract / file (e.g. pool.gno)"
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                  />
                </div>
              </div>

              {/* PoC / Reproduction Steps */}
              <textarea
                rows={3}
                value={pocText}
                onChange={(e) => setPocText(e.target.value)}
                placeholder="Proof of Concept & reproduction steps (hashed privately in your browser — never sent in plaintext) *"
                className="w-full p-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
              />

              {/* Optional Private PoC Gist / Commit Ref */}
              <div className="relative">
                <GitCommitHorizontal className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pocLink}
                  onChange={(e) => setPocLink(e.target.value)}
                  placeholder="Optional: Private PoC gist link, commit hash, or patch notes"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
              </div>

              {/* Secret Salt + Commit Button */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <input
                    type="text"
                    value={secretSalt}
                    onChange={(e) => setSecretSalt(e.target.value)}
                    placeholder="Secret salt (save for reveal!)"
                    className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-[#E8FF2A]"
                  />
                  <button
                    type="button"
                    onClick={() => setSecretSalt(randomSalt())}
                    title="Generate random salt"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={!computedHash}
                  onClick={() =>
                    runAction(async () => {
                      const snapshotText = packagedReportText
                      const snapshotSalt = secretSalt
                      const snapshotHash = computedHash
                      await onSubmitHash(bounty.id, snapshotHash)
                      setLastReceipt({ text: snapshotText, salt: snapshotSalt, hash: snapshotHash })
                      setRevealText(snapshotText)
                      setRevealSalt(snapshotSalt)
                      setBugTitle('')
                      setPocText('')
                      setPocLink('')
                      setSecretSalt(randomSalt())
                    }, 'SHA-256 bug proof anchored on-chain! Copy your receipt so you can reveal if needed.')
                  }
                  className="h-10 px-5 rounded-full bg-[#E8FF2A] text-black text-xs font-bold hover:bg-[#d8ef1b] disabled:opacity-40 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" /> Commit SHA-256 Proof
                </button>
              </div>
              {computedHash && (
                <div className="p-2.5 rounded-xl bg-black/70 border border-white/10 font-mono text-[11px] text-[#E8FF2A] break-all">
                  <span className="text-zinc-500 mr-2">SHA-256:</span>
                  {computedHash}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Approve & Pay */}
          {activeTab === 'pay' && (
            <div className="space-y-3 rounded-2xl bg-white/[0.025] border border-white/10 p-4">
              <p className="text-xs text-zinc-400">
                Bounty owners call <code className="text-zinc-200">ApproveAndPay</code> to release GNOT from escrow directly to the bug hunter and increment their &quot;Paid On Time&quot; reputation.
              </p>
              {payableReports.length === 0 ? (
                <div className="text-xs text-zinc-500">No unpaid reports on this bounty right now.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={payReportId}
                    onChange={(e) => setPayReportId(Number(e.target.value))}
                    className="h-10 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
                  >
                    {payableReports.map((r) => (
                      <option key={r.id} value={r.id}>
                        Report #{r.id} ({r.status})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={payGnot}
                    onChange={(e) => setPayGnot(e.target.value)}
                    placeholder="Payout GNOT"
                    className="h-10 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () => onApproveAndPay(Number(payReportId), Math.round(parseFloat(payGnot) * UGNOT_PER_GNOT)),
                        `Paid ${payGnot} GNOT to hacker & incremented Paid On Time count!`
                      )
                    }
                    className="h-10 px-5 rounded-full bg-emerald-400 text-black text-xs font-bold hover:bg-emerald-300 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Approve & Pay
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Reveal & Dispute / 7-Day Anti-Lowball Severity Escalation */}
          {activeTab === 'dispute' && (
            <div className="space-y-3 rounded-2xl bg-white/[0.025] border border-white/10 p-4">
              <p className="text-xs text-zinc-400">
                If a protocol <strong className="text-white">ghosts you</strong> or <strong className="text-white">unfairly lowballs your severity</strong> within 7 days of payout, reveal your exact original report + salt. <code className="text-zinc-200">RevealAndDispute</code> verifies <code className="text-zinc-200">sha256(text + salt)</code> on-chain and escalates to the 3 judges.
              </p>
              {disputableReports.length === 0 ? (
                <div className="text-xs text-zinc-500">No committed or recently paid reports available to dispute on this bounty.</div>
              ) : (
                <>
                  <select
                    value={disputeReportId}
                    onChange={(e) => setDisputeReportId(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
                  >
                    {disputableReports.map((r) => (
                      <option key={r.id} value={r.id}>
                        Report #{r.id} — {r.status === 'Paid' ? `Paid ${formatGNOT(r.paidAmount)} (Escalate Severity)` : shortenHash(r.commitHash)}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={revealText}
                    onChange={(e) => setRevealText(e.target.value)}
                    placeholder="Exact original vulnerability report text..."
                    className="w-full p-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={revealSalt}
                      onChange={(e) => setRevealSalt(e.target.value)}
                      placeholder="Exact original salt"
                      className="h-10 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () => onRevealAndDispute(Number(disputeReportId), revealText, revealSalt),
                          'SHA-256 verified! Dispute opened and escalated to the 3 judges.'
                        )
                      }
                      className="h-10 px-5 rounded-full bg-red-500 text-white text-xs font-bold hover:bg-red-400 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Verify & Open Dispute
                    </button>
                  </div>
                  {revealHashPreview && (
                    <div className="text-[11px] font-mono text-zinc-400 break-all">
                      Computed hash: <span className="text-zinc-200">{revealHashPreview}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Tab 4: Judge Vote */}
          {activeTab === 'judge' && (
            <div className="space-y-3 rounded-2xl bg-white/[0.025] border border-white/10 p-4">
              <p className="text-xs text-zinc-400">
                Trusted judges vote on open disputes. Once <strong className="text-white">2 of 3 judges</strong> approve, <code className="text-zinc-200">JudgeVote</code> automatically pays the hacker from escrow.
              </p>
              {openDisputes.length === 0 ? (
                <div className="text-xs text-zinc-500">No open disputes on this bounty right now.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {disputes[judgeReportId]?.isEscalation && (
                    <div className="sm:col-span-2 rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-200">
                      <strong>Severity Escalation:</strong> Hunter already received{' '}
                      <strong>{formatGNOT(disputes[judgeReportId].priorPaid)}</strong>. Enter the{' '}
                      <strong>total fair award</strong> — Vespar automatically transfers only the unpaid difference.
                    </div>
                  )}
                  <select
                    value={judgeReportId}
                    onChange={(e) => setJudgeReportId(Number(e.target.value))}
                    className="h-10 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
                  >
                    {openDisputes.map((r) => (
                      <option key={r.id} value={r.id}>
                        Dispute on Report #{r.id} ({Object.keys(disputes[r.id]?.votes || {}).length}/3 votes)
                      </option>
                    ))}
                  </select>
                  {walletMode === 'demo' && (
                    <select
                      value={selectedJudge}
                      onChange={(e) => setSelectedJudge(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
                    >
                      <option value={DEMO_ACCOUNTS.judge1}>Act as Judge 1</option>
                      <option value={DEMO_ACCOUNTS.judge2}>Act as Judge 2</option>
                      <option value={DEMO_ACCOUNTS.judge3}>Act as Judge 3</option>
                    </select>
                  )}
                  <select
                    value={judgeApprove ? 'approve' : 'reject'}
                    onChange={(e) => setJudgeApprove(e.target.value === 'approve')}
                    className="h-10 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
                  >
                    <option value="approve">Vote: Approve & Pay</option>
                    <option value="reject">Vote: Reject Dispute</option>
                  </select>
                  {judgeApprove && (
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={judgePayoutGnot}
                      onChange={(e) => setJudgePayoutGnot(e.target.value)}
                      placeholder="Payout GNOT"
                      className="h-10 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () =>
                          onJudgeVote(
                            Number(judgeReportId),
                            judgeApprove,
                            judgeApprove ? Math.round(parseFloat(judgePayoutGnot) * UGNOT_PER_GNOT) : 0,
                            selectedJudge
                          ),
                        'Judge vote recorded on-chain!'
                      )
                    }
                    className="sm:col-span-2 h-10 px-5 rounded-full bg-purple-500 text-white text-xs font-bold hover:bg-purple-400 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Gavel className="w-3.5 h-3.5" /> Cast Judge Vote
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
