import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Gavel,
  GitCommitHorizontal,
  Github,
  Globe,
  Hash,
  Lock,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Wallet,
} from 'lucide-react'
import {
  DEMO_ACCOUNTS,
  GNOWEB_BASE_URL,
  UGNOT_PER_GNOT,
  WITHDRAW_TIMELOCK_SEC,
  formatGNOT,
  formatUSD,
  loadProfileMeta,
  sha256Hex,
  shortenHash,
  ugnotToUsd,
} from '../lib/vesparClient'
import {
  computeSubmissionSlots,
  computeTrustScore,
  parseSeverityTiers,
} from '../lib/trustScore'
import { ProfileAvatar } from './ProfileSetupModal'

const SEVERITIES = [
  { id: 'Critical', cls: 'bg-rose-500/20 text-rose-200 border-rose-500/40' },
  { id: 'High', cls: 'bg-amber-500/20 text-amber-200 border-amber-500/40' },
  { id: 'Medium', cls: 'bg-sky-500/20 text-sky-200 border-sky-500/40' },
  { id: 'Low', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40' },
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
    return `${GNOWEB_BASE_URL}/${clean.slice('gno.land/'.length)}`
  }
  return `${GNOWEB_BASE_URL}/${clean.replace(/^\/+/, '')}`
}

export function BountyDetailModal({
  bounty,
  reports,
  allReports = [],
  disputes,
  ownerPaidCount,
  connected = false,
  walletAddr = '',
  currentProfile = null,
  gnotPrice = null,
  onClose,
  onOpenEditProfile,
  onConnectPrompt,
  onSelectProfile,
  onSubmitHash,
  onApproveAndPay,
  onRevealAndDispute,
  onJudgeVote,
  onPauseBounty,
  onResumeBounty,
  onRequestWithdraw,
  onCancelWithdraw,
  onExecuteWithdraw,
  onTopUpBounty,
  onOpenMediationChat,
}) {
  const [activeTab, setActiveTab] = useState('submit')
  const [feedback, setFeedback] = useState(null)
  const [lastReceipt, setLastReceipt] = useState(null)
  const [copiedReceipt, setCopiedReceipt] = useState(false)

  // Structured Private Vulnerability Report state (Immunefi & HackerOne standard)
  const [severity, setSeverity] = useState('Critical')
  const [bugTitle, setBugTitle] = useState('')
  const [affectedTarget, setAffectedTarget] = useState(bounty.realmTarget || '')
  const [impactText, setImpactText] = useState('')
  const [pocText, setPocText] = useState('')
  const [fixText, setFixText] = useState('')
  const [pocLink, setPocLink] = useState('')
  const [secretSalt, setSecretSalt] = useState(() => randomSalt())
  const [computedHash, setComputedHash] = useState('')
  const [showSeverityGuide, setShowSeverityGuide] = useState(false)
  const [agreedEmbargo, setAgreedEmbargo] = useState(true)

  // Approve & Pay state (strictly pending COMMITTED reports — disputed cases settle via Council Review)
  const payableReports = reports.filter((r) => r.status === 'COMMITTED')
  const [payReportId, setPayReportId] = useState(payableReports[0]?.id || '')
  const [payGnot, setPayGnot] = useState('100')
  const [topUpGnot, setTopUpGnot] = useState('')

  // Reveal & Dispute / 7-Day Severity Escalation state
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
  const [judgeApprove, setJudgeApprove] = useState(true)
  const [judgePayoutGnot, setJudgePayoutGnot] = useState('15')

  useEffect(() => {
    setAffectedTarget(bounty.realmTarget || '')
    setFeedback(null)
  }, [bounty.id, bounty.realmTarget])

  const packagedReportText =
    bugTitle.trim() && impactText.trim() && pocText.trim()
      ? `[${severity}] ${bugTitle.trim()} | Asset: ${affectedTarget.trim() || bounty.title} | Impact: ${impactText.trim()} | PoC: ${pocText.trim()}${fixText.trim() ? ` | Fix: ${fixText.trim()}` : ''}${pocLink.trim() ? ` | Ref: ${pocLink.trim()}` : ''}`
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
  const priceUsd = gnotPrice?.priceUsd || 1.0
  const hasOpenDispute = openDisputes.length > 0
  const withdrawRemaining =
    bounty.withdrawRequestedAt > 0
      ? bounty.withdrawRequestedAt + WITHDRAW_TIMELOCK_SEC - nowSec
      : null

  // Protocol Owner branding (Company Name & PFP/Logo — never raw wallet hash)
  const ownerMeta = loadProfileMeta(bounty.owner)
  const ownerCompanyName =
    ownerMeta?.displayName && !ownerMeta.displayName.startsWith('Hunter ')
      ? ownerMeta.displayName
      : bounty.title.split(' ')[0] + ' Protocol'
  const ownerAvatarProfile = {
    displayName: ownerCompanyName,
    avatarDataUrl: bounty.logoUrl || ownerMeta?.companyLogoUrl || ownerMeta?.avatarDataUrl || '',
  }

  const tierCards = parseSeverityTiers(bounty.severityTiers)
  const selectedTierInfo = tierCards.find(
    (t) => t.level.toLowerCase() === severity.toLowerCase()
  )
  const scopeAssetOptions = [
    bounty.realmTarget && { label: 'Gno Realm', value: bounty.realmTarget },
    bounty.githubUrl && { label: 'GitHub Repo', value: bounty.githubUrl },
    bounty.websiteUrl && { label: 'Website', value: bounty.websiteUrl },
  ].filter(Boolean)
  const isBountyOwner =
    Boolean(connected && walletAddr) &&
    walletAddr.toLowerCase() === bounty.owner.toLowerCase()
  const isPaused = bounty.status === 'PAUSED'
  const isClosed = bounty.status === 'CLOSED'
  const submissionsBlocked = isPaused || isClosed
  const assetsCount = [bounty.githubUrl, bounty.websiteUrl, bounty.realmTarget].filter(Boolean).length
  const bountyTotalPaidUsd = reports.reduce(
    (sum, r) => sum + (r.paidAmount > 0 ? (r.paidAmountUsd ?? ugnotToUsd(r.paidAmount, priceUsd)) : 0),
    0
  )
  const slotStatus = computeSubmissionSlots(
    connected ? walletAddr : '',
    allReports.length > 0 ? allReports : reports
  )
  const trustScore = computeTrustScore({
    connected,
    profile: currentProfile,
    validPaidCount: connected ? slotStatus.validPaid : 0,
  })
  const canCommitReport =
    !submissionsBlocked &&
    Boolean(computedHash) &&
    agreedEmbargo &&
    slotStatus.slotsLeft > 0 &&
    !trustScore.isBlocked

  const runAction = async (fn, successMsg) => {
    setFeedback(null)
    try {
      await fn()
      setFeedback({ type: 'success', text: successMsg })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Action failed' })
    }
  }

  const buildReceiptText = () => {
    if (!lastReceipt) return ''
    return [
      '=== VESPAR CRYPTOGRAPHIC PROOF RECEIPT ===',
      `Bounty: ${bounty.title} (#${bounty.id})`,
      `Commit Hash (SHA-256): ${lastReceipt.hash}`,
      `Secret Salt: ${lastReceipt.salt}`,
      '',
      'Exact Original Report Text (DO NOT ALTER — needed if you ever call RevealAndDispute):',
      lastReceipt.text,
    ].join('\n')
  }

  const handleCopyReceipt = () => {
    if (!lastReceipt) return
    navigator.clipboard?.writeText(buildReceiptText())
    setCopiedReceipt(true)
    setTimeout(() => setCopiedReceipt(false), 2000)
  }

  const handleDownloadReceipt = () => {
    if (!lastReceipt) return
    const blob = new Blob([buildReceiptText()], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vespar-proof-bounty-${bounty.id}-${lastReceipt.hash.slice(0, 8)}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const jumpToSubmit = () => {
    setActiveTab('submit')
    document.getElementById('bounty-workspace')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="flex-1 bg-dot-dark text-white py-8 md:py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        {/* Top Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Active Bounties
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-zinc-200">
              {bounty.category}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                bounty.status === 'ACTIVE'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : bounty.status === 'PAUSED'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                    : bounty.status === 'WITHDRAW_PENDING'
                      ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                      : 'bg-zinc-500/20 text-zinc-400 border border-zinc-500/30'
              }`}
            >
              {bounty.status === 'CLOSED'
                ? 'ENDED'
                : bounty.status === 'WITHDRAW_PENDING'
                  ? 'ENDING · 7D TIMER'
                  : bounty.status}
            </span>
            {hasOpenDispute && (
              <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/15 text-red-300 border border-red-500/30">
                Active Dispute
              </span>
            )}
          </div>
        </div>

        {/* Hero Program Header Card */}
        <div className="rounded-3xl bg-[#0D0D10] border border-white/14 p-6 md:p-8 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <ProfileAvatar profile={ownerAvatarProfile} address={bounty.owner} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mb-1">
                  <span className="font-bold text-zinc-200">{ownerCompanyName}</span>
                  <span>·</span>
                  <span className="text-emerald-400 font-semibold">
                    Paid On Time: {ownerPaidCount}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {bounty.title}
                </h1>

                {/* Targets In Scope Bar */}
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
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={jumpToSubmit}
                disabled={submissionsBlocked}
                className={`px-6 py-3 rounded-full text-xs font-extrabold transition inline-flex items-center gap-2 shadow-lg ${
                  submissionsBlocked
                    ? 'bg-white/10 text-zinc-400 cursor-not-allowed'
                    : 'bg-[#E8FF2A] text-black hover:bg-[#d7ee1a] cursor-pointer'
                }`}
              >
                {isPaused ? (
                  <>
                    <PauseCircle className="w-4 h-4 text-amber-300" /> Submissions Paused
                  </>
                ) : isClosed ? (
                  <>
                    <Lock className="w-4 h-4" /> Program Ended
                  </>
                ) : (
                  <>
                    <Bug className="w-4 h-4" /> Submit a Bug
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
          {/* LEFT COLUMN (8 cols): Rewards, Scope & Interactive Workspace */}
          <div className="lg:col-span-8 space-y-6">
            {/* Rewards by Threat Level */}
            <div className="rounded-3xl bg-[#0D0D10] border border-white/12 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-sm font-extrabold text-white tracking-tight">
                  Rewards by Threat Level
                </h2>
                <span className="text-[11px] text-zinc-500">
                  Paid in GNOT · Primacy of Rules
                </span>
              </div>

              {tierCards.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {tierCards.map((tier) => (
                    <div
                      key={tier.level}
                      className={`rounded-2xl bg-black/50 border ${tier.border} overflow-hidden`}
                    >
                      <div
                        className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-center ${tier.headerBg}`}
                      >
                        {tier.level}
                      </div>
                      <div className="px-3 py-4 text-center">
                        <div className={`text-lg font-extrabold ${tier.valueText}`}>
                          {tier.amount}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-medium mt-1">
                          {tier.slotsLabel || 'Per valid finding'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs font-medium text-zinc-200">{bounty.severityTiers}</div>
              )}

              <div className="mt-5 pt-5 border-t border-white/10">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                  Scope &amp; Program Rules
                </h3>
                <p className="text-sm text-zinc-300 leading-relaxed">{bounty.rules}</p>
              </div>
            </div>

            {/* Interactive Workspace */}
            <div
              id="bounty-workspace"
              className="rounded-3xl bg-[#0D0D10] border border-white/12 p-6"
            >
              <div className="flex flex-wrap gap-2 mb-5">
                {[
                  { id: 'submit', label: 'Submit Bug Report', icon: Hash },
                  { id: 'reports', label: `Reports (${reports.length})`, icon: FileText },
                  { id: 'pay', label: 'Approve & Pay', icon: CheckCircle2 },
                  { id: 'dispute', label: 'Private Mediation', icon: ShieldAlert },
                  { id: 'judge', label: 'Council Review', icon: Gavel },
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
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                        activeTab === tab.id
                          ? 'bg-white text-black'
                          : 'bg-white/[0.06] text-zinc-300 hover:bg-white/12'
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
                  className={`mb-5 p-3.5 rounded-2xl text-xs border flex flex-wrap items-center justify-between gap-2 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                      : 'bg-red-500/15 border-red-500/30 text-red-200'
                  }`}
                >
                  <span>{feedback.text}</span>
                  {feedback.type === 'success' && lastReceipt && activeTab === 'submit' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyReceipt}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-black text-[11px] font-bold hover:bg-[#E8FF2A] transition cursor-pointer"
                      >
                        {copiedReceipt ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedReceipt ? 'Copied' : 'Copy Receipt'}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadReceipt}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold hover:bg-white/25 transition cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> Download .txt
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 1: Submit Bug Report (Immunefi & HackerOne Standard) */}
              {activeTab === 'submit' && (
                <div className="space-y-4">
                  {/* Paused / Ended Status Banner */}
                  {submissionsBlocked && (
                    <div
                      className={`rounded-2xl border p-4 flex items-start gap-3 ${
                        isPaused
                          ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                          : 'bg-zinc-500/15 border-white/15 text-zinc-300'
                      }`}
                    >
                      {isPaused ? (
                        <PauseCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                      ) : (
                        <Lock className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1 text-xs">
                        <div className="font-extrabold">
                          {isPaused
                            ? 'Bounty Temporarily Paused by Protocol'
                            : 'This Bounty Program Has Ended'}
                        </div>
                        <p className="text-[11px] opacity-85 leading-relaxed">
                          {isPaused
                            ? `${ownerCompanyName} paused new submissions while updating their codebase. Existing reports submitted before the pause remain 100% eligible for payouts and 3-way mediation.`
                            : 'New bug reports are closed for this program. Previously settled disclosures remain recorded on-chain.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Quality & Anti-Spam Strip */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-black/50 border border-white/10 p-4 flex flex-col justify-between gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          <Award className="w-3.5 h-3.5 text-[#E8FF2A]" />
                          Submission Slots · {slotStatus.rank}
                        </span>
                        <span
                          className={`text-xs font-extrabold ${
                            slotStatus.slotsLeft > 0 ? 'text-[#E8FF2A]' : 'text-red-400'
                          }`}
                        >
                          {slotStatus.slotsLeft}/{slotStatus.maxSlots} left
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {Array.from({ length: slotStatus.maxSlots }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-1.5 flex-1 rounded-full transition ${
                              idx < slotStatus.slotsLeft ? 'bg-[#E8FF2A]' : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-snug">
                        Paid findings refund your slot immediately
                        {slotStatus.nextRank
                          ? ` · ${slotStatus.bugsToNextRank} valid bug${slotStatus.bugsToNextRank === 1 ? '' : 's'} to unlock ${slotStatus.nextRank}`
                          : ' · Max Sentinel limit unlocked'}
                      </p>
                    </div>

                    <div
                      className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 ${
                        trustScore.meetsThreshold
                          ? 'bg-emerald-500/[0.06] border-emerald-500/25'
                          : trustScore.isBlocked
                            ? 'bg-red-500/[0.08] border-red-500/30'
                            : 'bg-sky-500/[0.06] border-sky-500/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                          <ShieldCheck
                            className={`w-3.5 h-3.5 ${
                              trustScore.meetsThreshold ? 'text-emerald-400' : 'text-sky-300'
                            }`}
                          />
                          Trust Score
                          {!trustScore.isGateEnforced && (
                            <span className="font-normal normal-case text-zinc-400">
                              (Enforced on Mainnet)
                            </span>
                          )}
                        </span>
                        <span
                          className={`text-xs font-extrabold ${
                            trustScore.meetsThreshold ? 'text-emerald-300' : 'text-sky-300'
                          }`}
                        >
                          {trustScore.score}/{trustScore.minRequired}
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

                      {trustScore.meetsThreshold ? (
                        <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-300">
                          <span>Verified researcher profile — ready for Mainnet.</span>
                          {connected && onOpenEditProfile && (
                            <button
                              type="button"
                              onClick={onOpenEditProfile}
                              className="text-zinc-400 hover:text-white underline cursor-pointer shrink-0"
                            >
                              Edit socials
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                          <span className="text-zinc-400">
                            Link GitHub (+15) or X (+10) to avoid low-quality filters.
                          </span>
                          <button
                            type="button"
                            onClick={connected ? onOpenEditProfile : onConnectPrompt}
                            className="inline-flex items-center gap-1 font-bold text-white hover:text-[#E8FF2A] transition cursor-pointer shrink-0"
                          >
                            {connected ? 'Add Socials' : 'Connect Profile'}
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed">
                    <strong className="text-white">Never open a public GitHub PR</strong> — that leaks the exploit. Fill out your report below; Vespar hashes it locally with <strong className="text-white">SHA-256</strong> and anchors only the proof on-chain.
                  </p>

                  {/* Proposed Severity + Selected Payout Cap + Impact-Based Guide */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 mr-1">
                          Severity:
                        </span>
                        {SEVERITIES.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSeverity(s.id)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                              severity === s.id
                                ? s.cls
                                : 'bg-white/[0.04] text-zinc-400 border-white/10 hover:text-white'
                            }`}
                          >
                            {s.id}
                          </button>
                        ))}
                        {selectedTierInfo && (
                          <span className="text-[11px] font-bold text-[#E8FF2A] ml-1">
                            Up to {selectedTierInfo.amount}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSeverityGuide((v) => !v)}
                        className="text-[11px] font-semibold text-zinc-400 hover:text-[#E8FF2A] underline decoration-white/20 underline-offset-2 transition cursor-pointer"
                      >
                        {showSeverityGuide ? 'Hide Severity Guide' : 'Severity Guide'}
                      </button>
                    </div>

                    {showSeverityGuide && (
                      <div className="rounded-2xl bg-black/60 border border-white/10 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                        <div>
                          <span className="font-bold text-rose-300">Critical:</span>{' '}
                          <span className="text-zinc-400">Direct theft or permanent freezing of user/escrow funds, or unauthorized minting.</span>
                        </div>
                        <div>
                          <span className="font-bold text-amber-300">High:</span>{' '}
                          <span className="text-zinc-400">Theft of unclaimed yield, governance/quorum hijack, or broken core invariant math.</span>
                        </div>
                        <div>
                          <span className="font-bold text-sky-300">Medium:</span>{' '}
                          <span className="text-zinc-400">Temporary fund lock, fee bypass, griefing attacks, or contract DoS.</span>
                        </div>
                        <div>
                          <span className="font-bold text-emerald-300">Low:</span>{' '}
                          <span className="text-zinc-400">Minor rounding discrepancy, edge-case state mismatch, or logic flaw without fund loss.</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 1-Click In-Scope Asset Picker (Immunefi Standard) */}
                  {scopeAssetOptions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mr-1">
                        Asset in Scope:
                      </span>
                      {scopeAssetOptions.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setAffectedTarget(opt.value)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition cursor-pointer ${
                            affectedTarget === opt.value
                              ? 'bg-white text-black border-white'
                              : 'bg-white/[0.04] text-zinc-300 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Title + Affected Target */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <Bug className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        disabled={submissionsBlocked}
                        value={bugTitle}
                        onChange={(e) => setBugTitle(e.target.value)}
                        placeholder="Vulnerability title (e.g. Pool drain via rounding bug) *"
                        className="w-full h-11 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] disabled:opacity-40"
                      />
                    </div>
                    <div className="relative">
                      <FileCode2 className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        disabled={submissionsBlocked}
                        value={affectedTarget}
                        onChange={(e) => setAffectedTarget(e.target.value)}
                        placeholder="Affected file / function (e.g. swap.gno -> SwapExactIn)"
                        className="w-full h-11 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] disabled:opacity-40"
                      />
                    </div>
                  </div>

                  {/* Impact Summary (Immunefi & HackerOne Standard) */}
                  <textarea
                    rows={2}
                    disabled={submissionsBlocked}
                    value={impactText}
                    onChange={(e) => setImpactText(e.target.value)}
                    placeholder="Security & Financial Impact (e.g. Attacker can drain locked liquidity without collateral) *"
                    className="w-full p-3.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] disabled:opacity-40"
                  />

                  {/* PoC / Reproduction Steps */}
                  <textarea
                    rows={4}
                    disabled={submissionsBlocked}
                    value={pocText}
                    onChange={(e) => setPocText(e.target.value)}
                    placeholder="Proof of Concept & step-by-step reproduction (hashed locally in your browser — never leaked publicly) *"
                    className="w-full p-3.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] disabled:opacity-40"
                  />

                  {/* Optional Recommended Fix + Private PoC Link */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      disabled={submissionsBlocked}
                      value={fixText}
                      onChange={(e) => setFixText(e.target.value)}
                      placeholder="Optional: Recommended fix / patch hint"
                      className="w-full h-11 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] disabled:opacity-40"
                    />
                    <div className="relative">
                      <GitCommitHorizontal className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        disabled={submissionsBlocked}
                        value={pocLink}
                        onChange={(e) => setPocLink(e.target.value)}
                        placeholder="Optional: Private PoC gist or commit SHA"
                        className="w-full h-11 pl-9 pr-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] disabled:opacity-40"
                      />
                    </div>
                  </div>

                  {/* Payout Wallet Confirmation (Immunefi Step 4 Standard) */}
                  <div className="rounded-xl bg-white/[0.025] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-zinc-400">
                      <Wallet className="w-3.5 h-3.5 text-[#E8FF2A]" />
                      Payout Destination:
                      {connected && walletAddr ? (
                        <strong className="font-mono text-white">{walletAddr}</strong>
                      ) : (
                        <span className="text-amber-300">Not connected</span>
                      )}
                    </span>
                    {!connected && (
                      <button
                        type="button"
                        onClick={onConnectPrompt}
                        className="px-3 py-1 rounded-full bg-white text-black text-[10px] font-bold hover:bg-[#E8FF2A] transition cursor-pointer"
                      >
                        Connect Adena
                      </button>
                    )}
                  </div>

                  {/* Coordinated Disclosure & Safe Harbor Embargo Checkbox */}
                  <label className="flex items-start gap-2.5 rounded-xl bg-white/[0.025] border border-white/10 p-3 text-[11px] text-zinc-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreedEmbargo}
                      onChange={(e) => setAgreedEmbargo(e.target.checked)}
                      className="mt-0.5 accent-[#E8FF2A] rounded cursor-pointer"
                    />
                    <span className="leading-snug">
                      <strong className="text-zinc-200">Coordinated Disclosure &amp; Embargo:</strong> I agree to keep this vulnerability private during remediation and never disclose an unpatched exploit publicly (program rules act as law).
                    </span>
                  </label>

                  {/* Secret Salt + Commit Button */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <input
                        type="text"
                        value={secretSalt}
                        onChange={(e) => setSecretSalt(e.target.value)}
                        placeholder="Secret salt (save for reveal!)"
                        className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-[#E8FF2A]"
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
                      disabled={!canCommitReport}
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
                          setImpactText('')
                          setPocText('')
                          setFixText('')
                          setPocLink('')
                          setSecretSalt(randomSalt())
                        }, 'SHA-256 bug proof anchored on-chain! Copy or download your Proof Receipt now so you can reveal if needed.')
                      }
                      className="h-11 px-5 rounded-full bg-[#E8FF2A] text-black text-xs font-extrabold hover:bg-[#d8ef1b] disabled:opacity-40 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {isPaused
                        ? 'Program Paused'
                        : isClosed
                          ? 'Program Ended'
                          : slotStatus.slotsLeft === 0
                            ? 'Slot Limit Reached (0 Left)'
                            : trustScore.isBlocked
                              ? `Trust Score ${trustScore.score}/${trustScore.minRequired} Needed`
                              : 'Commit SHA-256 Proof'}
                    </button>
                  </div>

                  {computedHash && (
                    <div className="p-3 rounded-xl bg-black/70 border border-white/10 font-mono text-[11px] text-[#E8FF2A] break-all">
                      <span className="text-zinc-500 mr-2">SHA-256:</span>
                      {computedHash}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Submitted Reports */}
              {activeTab === 'reports' && (
                <div>
                  {reports.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-xs text-zinc-500">
                      No reports committed yet. Submit a private SHA-256 bug report in the first tab.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-white/10">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white/[0.04] text-[10px] uppercase tracking-wider text-zinc-400">
                          <tr>
                            <th className="py-3 px-3.5">ID</th>
                            <th className="py-3 px-3.5">Researcher</th>
                            <th className="py-3 px-3.5">Commit Hash</th>
                            <th className="py-3 px-3.5">Status</th>
                            <th className="py-3 px-3.5">Payout</th>
                            <th className="py-3 px-3.5">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {reports.map((r) => {
                            const disp = disputes[r.id]
                            const voteCount = disp ? Object.keys(disp.votes || {}).length : 0
                            const contributorMeta = loadProfileMeta(r.hacker)
                            return (
                              <tr key={r.id} className="bg-white/[0.01]">
                                <td className="py-3 px-3.5 font-mono text-zinc-300">#{r.id}</td>
                                <td className="py-3 px-3.5">
                                  <button
                                    type="button"
                                    onClick={() => onSelectProfile?.(r.hacker)}
                                    className="inline-flex items-center gap-2 text-left hover:text-[#E8FF2A] transition cursor-pointer"
                                    title="View contributor profile"
                                  >
                                    <ProfileAvatar profile={contributorMeta} address={r.hacker} size="sm" />
                                    <span className="font-bold text-white hover:text-[#E8FF2A] truncate max-w-[120px]">
                                      {contributorMeta?.displayName || `${r.hacker.slice(0, 8)}...`}
                                    </span>
                                  </button>
                                </td>
                                <td className="py-3 px-3.5 font-mono text-[11px] text-zinc-400" title={r.commitHash}>
                                  {shortenHash(r.commitHash)}
                                </td>
                                <td className="py-3 px-3.5">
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
                                <td className="py-3 px-3.5 font-semibold text-white">
                                  {r.paidAmount > 0 ? formatGNOT(r.paidAmount) : '—'}
                                </td>
                                <td className="py-3 px-3.5 text-zinc-300 max-w-[260px]">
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
              )}

              {/* Tab 3: Approve & Pay */}
              {activeTab === 'pay' && (() => {
                const targetReport = payableReports.find((r) => String(r.id) === String(payReportId)) || payableReports[0]
                const targetHackerMeta = targetReport ? loadProfileMeta(targetReport.hacker) : null
                const parsedPayGnot = parseFloat(payGnot)
                const validPay = Number.isFinite(parsedPayGnot) && parsedPayGnot > 0
                return (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-400">
                    {ownerCompanyName} calls <code className="text-zinc-200">ApproveAndPay</code> to release GNOT from escrow directly to the researcher&apos;s wallet and increment their &quot;Paid On Time&quot; reputation.
                  </p>
                  {payableReports.length === 0 ? (
                    <div className="text-xs text-zinc-500">No unpaid reports on this bounty right now.</div>
                  ) : (
                    <>
                      {targetReport && (
                        <div className="rounded-xl bg-emerald-500/[0.06] border border-emerald-500/25 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="text-zinc-300">
                            Paying directly to{' '}
                            <strong className="text-white">
                              {targetHackerMeta?.displayName || targetReport.hacker.slice(0, 12)}
                            </strong>{' '}
                            <span className="font-mono text-emerald-300">({targetReport.hacker})</span>
                          </span>
                          {validPay && (
                            <span className="font-bold text-[#E8FF2A]">
                              ≈ {formatUSD(parsedPayGnot * priceUsd)} ({parsedPayGnot} GNOT)
                            </span>
                          )}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <select
                          value={payReportId}
                          onChange={(e) => setPayReportId(Number(e.target.value))}
                          className="h-11 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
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
                          className="h-11 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white"
                        />
                        <button
                          type="button"
                          disabled={!validPay || !targetReport}
                          onClick={() =>
                            runAction(
                              () => {
                                if (!validPay) throw new Error('Enter a valid positive GNOT payout amount')
                                return onApproveAndPay(
                                  Number(targetReport.id),
                                  Math.round(parsedPayGnot * UGNOT_PER_GNOT)
                                )
                              },
                              `Paid ${parsedPayGnot} GNOT directly to ${targetHackerMeta?.displayName || targetReport.hacker.slice(0, 12)}!`
                            )
                          }
                          className="h-11 px-5 rounded-full bg-emerald-400 text-black text-xs font-bold hover:bg-emerald-300 disabled:opacity-40 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" /> Approve &amp; Pay
                        </button>
                      </div>
                    </>
                  )}
                </div>
                )
              })()}

              {/* Tab 4: Private Mediation / 7-Day Anti-Lowball Escalation */}
              {activeTab === 'dispute' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                      <Lock className="w-3 h-3 text-[#E8FF2A]" />
                      Private Mediation · Researcher, Protocol &amp; Mediator
                    </div>
                    {onOpenMediationChat && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMediationChat({
                            bountyId: bounty.id,
                            reportId: Number(disputeReportId) || openDisputes[0]?.id || null,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E8FF2A] text-black text-[11px] font-extrabold hover:bg-[#d7ee1a] transition cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Open 3-Way Mediation Chat
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400">
                    If <strong className="text-white">{ownerCompanyName}</strong> ghosts you or <strong className="text-white">unfairly lowballs your severity</strong> within 7 days of payout, request mediation by revealing your exact original report + salt. <code className="text-zinc-200">RevealAndDispute</code> verifies <code className="text-zinc-200">sha256(text + salt)</code> on-chain and escalates privately to the Security Council.
                  </p>
                  {disputableReports.length === 0 ? (
                    <div className="text-xs text-zinc-500">No committed or recently paid reports available to dispute on this bounty.</div>
                  ) : (
                    <>
                      <select
                        value={disputeReportId}
                        onChange={(e) => setDisputeReportId(Number(e.target.value))}
                        className="w-full h-11 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
                      >
                        {disputableReports.map((r) => (
                          <option key={r.id} value={r.id}>
                            Report #{r.id} — {r.status === 'Paid' ? `Paid ${formatGNOT(r.paidAmount)} (Escalate Severity)` : shortenHash(r.commitHash)}
                          </option>
                        ))}
                      </select>
                      <textarea
                        rows={3}
                        value={revealText}
                        onChange={(e) => setRevealText(e.target.value)}
                        placeholder="Exact original vulnerability report text..."
                        className="w-full p-3.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-zinc-500"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={revealSalt}
                          onChange={(e) => setRevealSalt(e.target.value)}
                          placeholder="Exact original salt"
                          className="h-11 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () => onRevealAndDispute(Number(disputeReportId), revealText, revealSalt),
                              'SHA-256 verified! Dispute opened and escalated to the 3 judges.'
                            )
                          }
                          className="h-11 px-5 rounded-full bg-red-500 text-white text-xs font-bold hover:bg-red-400 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" /> Verify &amp; Open Dispute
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

              {/* Tab 5: Judge Vote */}
              {activeTab === 'judge' && (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-400">
                    Trusted judges vote on open disputes. Once <strong className="text-white">2 of 3 judges</strong> approve, <code className="text-zinc-200">JudgeVote</code> automatically pays the researcher from escrow.
                  </p>
                  {openDisputes.length === 0 ? (
                    <div className="text-xs text-zinc-500">No open disputes on this bounty right now.</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {disputes[judgeReportId]?.isEscalation && (
                        <div className="sm:col-span-2 rounded-xl bg-amber-500/10 border border-amber-400/25 px-3.5 py-2.5 text-[11px] text-amber-200">
                          <strong>Severity Escalation:</strong> Hunter already received{' '}
                          <strong>{formatGNOT(disputes[judgeReportId].priorPaid)}</strong>. Enter the{' '}
                          <strong>total fair award</strong> — Vespar automatically transfers only the unpaid difference.
                        </div>
                      )}
                      <select
                        value={judgeReportId}
                        onChange={(e) => setJudgeReportId(Number(e.target.value))}
                        className="h-11 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
                      >
                        {openDisputes.map((r) => (
                          <option key={r.id} value={r.id}>
                            Dispute on Report #{r.id} ({Object.keys(disputes[r.id]?.votes || {}).length}/3 votes)
                          </option>
                        ))}
                      </select>
                      <select
                        value={judgeApprove ? 'approve' : 'reject'}
                        onChange={(e) => setJudgeApprove(e.target.value === 'approve')}
                        className="h-11 px-3 rounded-xl bg-[#151519] border border-white/15 text-xs text-white"
                      >
                        <option value="approve">Vote: Approve &amp; Pay</option>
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
                          className="h-11 px-3.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            () => {
                              const parsedJudgeGnot = parseFloat(judgePayoutGnot)
                              if (judgeApprove && (!Number.isFinite(parsedJudgeGnot) || parsedJudgeGnot <= 0)) {
                                throw new Error('Enter a valid positive GNOT award amount')
                              }
                              return onJudgeVote(
                                Number(judgeReportId),
                                judgeApprove,
                                judgeApprove ? Math.round(parsedJudgeGnot * UGNOT_PER_GNOT) : 0
                              )
                            },
                            'Judge vote recorded on-chain!'
                          )
                        }
                        className="sm:col-span-2 h-11 px-5 rounded-full bg-purple-500 text-white text-xs font-bold hover:bg-purple-400 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Gavel className="w-3.5 h-3.5" /> Cast Judge Vote
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT STICKY SIDEBAR (4 cols): Escrow Vault, Protocol Owner Company Card, 7-Day Timelock */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
            {/* Escrow Pool & Program Metrics */}
            <div className="rounded-3xl bg-[#0D0D10] border border-white/12 p-5 space-y-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Locked Escrow Pool
                </div>
                <div className="text-3xl font-extrabold text-[#E8FF2A] tracking-tight mt-1">
                  {formatUSD(ugnotToUsd(bounty.lockedAmount, priceUsd))}
                </div>
                <div className="text-xs font-mono text-zinc-400 mt-0.5">
                  ({formatGNOT(bounty.lockedAmount)})
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-white/10">
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                    Total Paid
                  </div>
                  <div className="text-sm font-extrabold text-emerald-300 mt-0.5">
                    {formatUSD(bountyTotalPaidUsd)}
                  </div>
                </div>
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                    Assets in Scope
                  </div>
                  <div className="text-sm font-extrabold text-white mt-0.5">
                    {assetsCount} target{assetsCount === 1 ? '' : 's'}
                  </div>
                </div>
              </div>
            </div>

            {/* Protocol Owner — Company Name & Logo/PFP (never raw wallet) */}
            <div className="rounded-3xl bg-[#0D0D10] border border-white/12 p-5 space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Protocol Owner
              </div>
              <div className="flex items-center gap-3">
                <ProfileAvatar profile={ownerAvatarProfile} address={bounty.owner} size="md" />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white truncate">
                    {ownerCompanyName}
                  </div>
                  <div className="text-xs text-emerald-400 font-semibold mt-0.5">
                    Paid On Time: {ownerPaidCount}
                  </div>
                </div>
              </div>
              {ownerMeta?.bio && (
                <p className="text-xs text-zinc-400 leading-relaxed">{ownerMeta.bio}</p>
              )}
            </div>

            {/* Program Status, Pause/Resume Controls & 7-Day Anti-Rug Timelock */}
            <div className="rounded-3xl bg-[#0D0D10] border border-white/12 p-5 space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Program Lifecycle &amp; 7-Day Timelock
              </div>
              <div className="text-xs text-zinc-200 flex items-center gap-2">
                {isPaused ? (
                  <PauseCircle className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                )}
                <span>
                  {bounty.status === 'CLOSED'
                    ? 'Program Ended (Escrow Closed)'
                    : bounty.status === 'PAUSED'
                      ? 'Paused for updates (existing reports still protected)'
                      : bounty.status === 'ACTIVE'
                        ? 'Active · Protected by 7-day anti-rug timelock'
                        : hasOpenDispute
                          ? 'Wind-down frozen by active dispute'
                          : withdrawRemaining > 0
                            ? `Ending in ${Math.floor(withdrawRemaining / 86400)}d ${Math.floor((withdrawRemaining % 86400) / 3600)}h`
                            : '7d elapsed — ready to withdraw & end'}
                </span>
              </div>
              {bounty.status !== 'CLOSED' && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    {bounty.status === 'ACTIVE' && onPauseBounty && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            () => onPauseBounty(bounty.id),
                            'Program paused. New submissions are disabled until you resume.'
                          )
                        }
                        className="px-3.5 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <PauseCircle className="w-3.5 h-3.5" /> Pause Program
                      </button>
                    )}
                    {bounty.status === 'PAUSED' && onResumeBounty && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            () => onResumeBounty(bounty.id),
                            'Program resumed! Accepting new bug submissions again.'
                          )
                        }
                        className="px-3.5 py-1.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-[11px] font-extrabold text-black inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <PlayCircle className="w-3.5 h-3.5" /> Resume Program
                      </button>
                    )}
                    {(bounty.status === 'ACTIVE' || bounty.status === 'PAUSED') && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            () => onRequestWithdraw(bounty.id),
                            '7-day wind-down countdown started. Funds unlock after 7 days if no disputes are open.'
                          )
                        }
                        className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition cursor-pointer"
                      >
                        End &amp; Withdraw (7d)
                      </button>
                    )}
                    {bounty.status === 'WITHDRAW_PENDING' && (
                      <>
                        {onCancelWithdraw && (
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                () => onCancelWithdraw(bounty.id),
                                'Withdrawal cancelled — bounty is ACTIVE again.'
                              )
                            }
                            className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition cursor-pointer"
                          >
                            Cancel Wind-Down
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () => onExecuteWithdraw(bounty.id),
                              'Remaining escrow withdrawn and program marked Ended.'
                            )
                          }
                          className="px-3.5 py-1.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-[11px] font-semibold text-amber-200 transition cursor-pointer"
                        >
                          Execute Withdraw &amp; End
                        </button>
                      </>
                    )}
                  </div>
                  {(bounty.status === 'ACTIVE' || bounty.status === 'PAUSED') && onTopUpBounty && isBountyOwner && (
                    <div className="pt-2 border-t border-white/10 flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        step="10"
                        value={topUpGnot}
                        onChange={(e) => setTopUpGnot(e.target.value)}
                        placeholder="Top up GNOT"
                        className="flex-1 h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-[#E8FF2A]"
                      />
                      <button
                        type="button"
                        disabled={!parseFloat(topUpGnot) || parseFloat(topUpGnot) <= 0}
                        onClick={() =>
                          runAction(async () => {
                            const amt = Math.round(parseFloat(topUpGnot) * UGNOT_PER_GNOT)
                            await onTopUpBounty(bounty.id, amt)
                            setTopUpGnot('')
                          }, `Added ${topUpGnot} GNOT to escrow!`)
                        }
                        className="h-8 px-3 rounded-lg bg-[#E8FF2A] text-black text-[11px] font-extrabold hover:bg-[#d7ee1a] disabled:opacity-40 transition cursor-pointer shrink-0"
                      >
                        Top Up
                      </button>
                    </div>
                  )}
                  {!isBountyOwner && (
                    <p className="text-[10px] text-zinc-500">
                      Only {ownerCompanyName}&apos;s connected wallet can pause, resume, or wind down this program.
                    </p>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
