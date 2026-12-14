import React, { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ExternalLink,
  Gavel,
  Shield,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from 'lucide-react'
import { HeroFloatingBadges, ParleyLogoIcon } from './components/HeroBadges'
import { BountyCardVisual } from './components/BountyCardVisual'
import { CreateBountyModal } from './components/CreateBountyModal'
import { BountyDetailModal } from './components/BountyDetailModal'
import { Footer } from './components/Footer'
import {
  DEMO_ACCOUNTS,
  GNOWEB_URL,
  REALM_PATH,
  WITHDRAW_TIMELOCK_SEC,
  checkLocalGnodevStatus,
  connectAdenaWallet,
  createInitialDemoState,
  executeAdenaCall,
  formatGNOT,
  hasAdena,
  sha256Hex,
  shortenAddr,
} from './lib/parleyClient'

export default function App() {
  const [state, setState] = useState(createInitialDemoState)
  const [walletMode, setWalletMode] = useState('demo') // 'demo' | 'adena'
  const [walletAddr, setWalletAddr] = useState(DEMO_ACCOUNTS.owner)
  const [walletMenuOpen, setWalletMenuOpen] = useState(false)
  const [walletError, setWalletError] = useState('')
  const [nodeInfo, setNodeInfo] = useState({ online: false })

  const [activeNav, setActiveNav] = useState('bounties')
  const [filter, setFilter] = useState('All')
  const [selectedBountyId, setSelectedBountyId] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showDocsModal, setShowDocsModal] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    checkLocalGnodevStatus().then(setNodeInfo)
  }, [])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3800)
  }

  const handleConnectAdena = async () => {
    setWalletError('')
    try {
      const addr = await connectAdenaWallet()
      setWalletMode('adena')
      setWalletAddr(addr)
      setWalletMenuOpen(false)
      showToast(`Connected Adena: ${shortenAddr(addr)}`)
    } catch (err) {
      setWalletError(err?.message || 'Could not connect Adena')
    }
  }

  const handleEnableDemo = () => {
    setWalletMode('demo')
    setWalletAddr(DEMO_ACCOUNTS.owner)
    setWalletError('')
    setWalletMenuOpen(false)
    showToast('Demo Mode active — all r/parley flows unlocked!')
  }

  // --- Contract Actions (Adena or Demo Mode) ---

  const handleCreateBounty = async ({ title, category, theme, rules, severityTiers, lockedAmount }) => {
    if (walletMode === 'adena') {
      await executeAdenaCall({
        caller: walletAddr,
        func: 'CreateBounty',
        args: [title, rules, severityTiers],
        send: `${lockedAmount}ugnot`,
      })
    }
    setState((prev) => {
      const id = prev.nextBountyID
      const newBounty = {
        id,
        title,
        category,
        theme,
        owner: walletAddr,
        rules,
        severityTiers,
        lockedAmount,
        initialAmount: lockedAmount,
        withdrawRequestedAt: 0,
        createdAt: Math.floor(Date.now() / 1000),
        status: 'ACTIVE',
      }
      return {
        ...prev,
        nextBountyID: id + 1,
        bounties: [newBounty, ...prev.bounties],
      }
    })
    showToast(`Bounty "${title}" created with ${formatGNOT(lockedAmount)} locked!`)
  }

  const handleSubmitHash = async (bountyID, commitHash) => {
    if (walletMode === 'adena') {
      await executeAdenaCall({
        caller: walletAddr,
        func: 'SubmitHash',
        args: [bountyID, commitHash],
      })
    }
    setState((prev) => {
      if (prev.reports.some((r) => r.bountyID === bountyID && r.commitHash === commitHash)) {
        throw new Error('Duplicate commitHash already submitted for this bounty')
      }
      const id = prev.nextReportID
      const newReport = {
        id,
        bountyID,
        hacker: walletMode === 'adena' ? walletAddr : DEMO_ACCOUNTS.hacker,
        commitHash,
        submittedAt: Math.floor(Date.now() / 1000),
        status: 'COMMITTED',
        revealedText: '',
        paidAmount: 0,
      }
      return {
        ...prev,
        nextReportID: id + 1,
        reports: [...prev.reports, newReport],
      }
    })
  }

  const handleApproveAndPay = async (reportID, amount) => {
    const report = state.reports.find((r) => r.id === reportID)
    const bounty = state.bounties.find((b) => b.id === report?.bountyID)
    if (!report || !bounty) throw new Error('Report or bounty not found')
    if (amount <= 0 || amount > bounty.lockedAmount) {
      throw new Error('Payout amount must be positive and within locked escrow balance')
    }
    if (walletMode === 'adena') {
      await executeAdenaCall({
        caller: walletAddr,
        func: 'ApproveAndPay',
        args: [reportID, amount],
      })
    }
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) =>
        b.id === bounty.id
          ? {
              ...b,
              lockedAmount: b.lockedAmount - amount,
              status: b.lockedAmount - amount === 0 ? 'CLOSED' : b.status,
            }
          : b
      ),
      reports: prev.reports.map((r) =>
        r.id === reportID ? { ...r, status: 'Paid', paidAmount: amount } : r
      ),
      disputes: prev.disputes[reportID]
        ? {
            ...prev.disputes,
            [reportID]: { ...prev.disputes[reportID], status: 'RESOLVED', resolvedPayout: amount },
          }
        : prev.disputes,
      ownerPaidOnTime: {
        ...prev.ownerPaidOnTime,
        [bounty.owner]: (prev.ownerPaidOnTime[bounty.owner] || 0) + 1,
      },
      hackerEarnings: {
        ...prev.hackerEarnings,
        [report.hacker]: (prev.hackerEarnings[report.hacker] || 0) + amount,
      },
    }))
  }

  const handleRevealAndDispute = async (reportID, reportText, salt) => {
    const report = state.reports.find((r) => r.id === reportID)
    if (!report) throw new Error('Report not found')
    if (!reportText.trim()) throw new Error('Report text cannot be empty')
    const computed = await sha256Hex(reportText + salt)
    if (computed !== report.commitHash) {
      throw new Error('Commit hash mismatch: sha256(reportText + salt) does not match stored commitHash')
    }
    if (walletMode === 'adena') {
      await executeAdenaCall({
        caller: walletAddr,
        func: 'RevealAndDispute',
        args: [reportID, reportText, salt],
      })
    }
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportID ? { ...r, status: 'DISPUTED', revealedText: reportText } : r
      ),
      disputes: {
        ...prev.disputes,
        [reportID]: {
          reportID,
          bountyID: report.bountyID,
          hacker: report.hacker,
          revealedText: reportText,
          status: 'OPEN',
          resolvedPayout: 0,
          votes: {},
        },
      },
    }))
  }

  const handleJudgeVote = async (reportID, approve, payoutAmount, judgeAddr) => {
    const dispute = state.disputes[reportID]
    const report = state.reports.find((r) => r.id === reportID)
    const bounty = state.bounties.find((b) => b.id === report?.bountyID)
    if (!dispute || dispute.status !== 'OPEN') throw new Error('Dispute is not open')
    const voter = walletMode === 'adena' ? walletAddr : judgeAddr
    if (dispute.votes[voter]) throw new Error('This judge has already voted on this dispute')
    if (approve && (payoutAmount <= 0 || payoutAmount > bounty.lockedAmount)) {
      throw new Error('Payout must be positive and within locked bounty balance')
    }
    if (walletMode === 'adena') {
      await executeAdenaCall({
        caller: walletAddr,
        func: 'JudgeVote',
        args: [reportID, approve, payoutAmount],
      })
    }

    setState((prev) => {
      const curDisp = prev.disputes[reportID]
      const updatedVotes = { ...curDisp.votes, [voter]: { approve, payoutAmount } }
      const approvals = Object.values(updatedVotes).filter((v) => v.approve).length
      const rejections = Object.values(updatedVotes).filter((v) => !v.approve).length

      if (approvals >= 2) {
        return {
          ...prev,
          bounties: prev.bounties.map((b) =>
            b.id === bounty.id
              ? {
                  ...b,
                  lockedAmount: b.lockedAmount - payoutAmount,
                  status: b.lockedAmount - payoutAmount === 0 ? 'CLOSED' : b.status,
                }
              : b
          ),
          reports: prev.reports.map((r) =>
            r.id === reportID ? { ...r, status: 'RESOLVED', paidAmount: payoutAmount } : r
          ),
          disputes: {
            ...prev.disputes,
            [reportID]: {
              ...curDisp,
              votes: updatedVotes,
              status: 'RESOLVED',
              resolvedPayout: payoutAmount,
            },
          },
          hackerEarnings: {
            ...prev.hackerEarnings,
            [report.hacker]: (prev.hackerEarnings[report.hacker] || 0) + payoutAmount,
          },
        }
      }

      if (rejections >= 2) {
        return {
          ...prev,
          reports: prev.reports.map((r) => (r.id === reportID ? { ...r, status: 'REJECTED' } : r)),
          disputes: {
            ...prev.disputes,
            [reportID]: { ...curDisp, votes: updatedVotes, status: 'REJECTED' },
          },
        }
      }

      return {
        ...prev,
        disputes: {
          ...prev.disputes,
          [reportID]: { ...curDisp, votes: updatedVotes },
        },
      }
    })
  }

  const handleRequestWithdraw = async (bountyID) => {
    if (walletMode === 'adena') {
      await executeAdenaCall({ caller: walletAddr, func: 'RequestWithdraw', args: [bountyID] })
    }
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) =>
        b.id === bountyID
          ? { ...b, status: 'WITHDRAW_PENDING', withdrawRequestedAt: Math.floor(Date.now() / 1000) }
          : b
      ),
    }))
  }

  const handleExecuteWithdraw = async (bountyID) => {
    const bounty = state.bounties.find((b) => b.id === bountyID)
    if (!bounty || bounty.status !== 'WITHDRAW_PENDING') {
      throw new Error('Withdrawal has not been requested')
    }
    const nowSec = Math.floor(Date.now() / 1000)
    if (nowSec < bounty.withdrawRequestedAt + WITHDRAW_TIMELOCK_SEC) {
      throw new Error('7-day withdrawal timelock has not elapsed yet')
    }
    const openDisp = state.reports.some(
      (r) => r.bountyID === bountyID && state.disputes[r.id]?.status === 'OPEN'
    )
    if (openDisp) {
      throw new Error('Cannot withdraw while an active dispute exists for this bounty')
    }
    if (walletMode === 'adena') {
      await executeAdenaCall({ caller: walletAddr, func: 'ExecuteWithdraw', args: [bountyID] })
    }
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) =>
        b.id === bountyID ? { ...b, lockedAmount: 0, status: 'CLOSED' } : b
      ),
    }))
  }

  const handleSimFastForward = async (bountyID) => {
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) =>
        b.id === bountyID
          ? { ...b, withdrawRequestedAt: Math.floor(Date.now() / 1000) - WITHDRAW_TIMELOCK_SEC - 60 }
          : b
      ),
    }))
  }

  // --- Derived Views ---

  const totalLocked = useMemo(
    () => state.bounties.reduce((acc, b) => acc + b.lockedAmount, 0),
    [state.bounties]
  )
  const totalPaid = useMemo(
    () => state.reports.reduce((acc, r) => acc + (r.paidAmount || 0), 0),
    [state.reports]
  )

  const filteredBounties = useMemo(() => {
    return state.bounties.filter((b) => {
      if (filter === 'High Reward') return b.lockedAmount >= 40_000_000
      if (filter === 'Disputed') {
        return state.reports.some((r) => r.bountyID === b.id && Boolean(state.disputes[r.id]))
      }
      return true
    })
  }, [state.bounties, state.reports, state.disputes, filter])

  const selectedBounty = state.bounties.find((b) => b.id === selectedBountyId)

  const scrollToSection = (id, navKey) => {
    setActiveNav(navKey)
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-full bg-[#E8FF2A] text-black text-xs font-bold shadow-xl flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" />
          {toast}
        </div>
      )}

      {/* ==================== 1. TOP HERO SECTION (LIGHT MODE) ==================== */}
      <section className="relative bg-dot-light text-[#0A0A0C] overflow-hidden">
        {/* Minimalist Top Navigation Bar */}
        <header className="relative z-20 max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-7">
            <a href="#top" className="flex items-center gap-2.5 group">
              <ParleyLogoIcon />
              <span className="font-extrabold text-sm tracking-tight text-black">Parley</span>
            </a>

            <nav className="hidden md:flex items-center gap-6 text-[12px] font-semibold">
              <button
                type="button"
                onClick={() => scrollToSection('bounties', 'bounties')}
                className={`transition cursor-pointer ${
                  activeNav === 'bounties' ? 'text-[#2563EB]' : 'text-zinc-600 hover:text-black'
                }`}
              >
                Bounties
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('disputes', 'disputes')}
                className={`transition cursor-pointer ${
                  activeNav === 'disputes' ? 'text-[#2563EB]' : 'text-zinc-600 hover:text-black'
                }`}
              >
                Disputes
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('hall-of-fame', 'hall')}
                className={`transition cursor-pointer ${
                  activeNav === 'hall' ? 'text-[#2563EB]' : 'text-zinc-600 hover:text-black'
                }`}
              >
                Hall of Fame
              </button>
              <button
                type="button"
                onClick={() => setShowDocsModal(true)}
                className="text-zinc-600 hover:text-black transition cursor-pointer"
              >
                Docs
              </button>
            </nav>
          </div>

          {/* Right: Connect Wallet + Demo Mode */}
          <div className="relative flex items-center gap-2.5">
            {nodeInfo.online && (
              <a
                href={GNOWEB_URL}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 border border-black/10 text-[11px] font-semibold text-zinc-700 hover:border-black/30 transition"
                title="Connected to local gnodev node"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                gnodev #{nodeInfo.height}
              </a>
            )}

            <button
              type="button"
              onClick={() => setWalletMenuOpen((v) => !v)}
              className="px-5 py-2.5 rounded-full bg-[#0A0A0C] text-white text-xs font-semibold hover:bg-zinc-800 transition inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              {walletMode === 'adena'
                ? shortenAddr(walletAddr)
                : 'Connect Wallet'}
            </button>

            {walletMenuOpen && (
              <div className="absolute right-0 top-12 w-72 rounded-2xl bg-white border border-black/10 shadow-2xl p-4 text-left z-30">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                  Gno.land Wallet
                </div>
                <button
                  type="button"
                  onClick={handleConnectAdena}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0A0A0C] text-white text-xs font-semibold hover:bg-zinc-800 transition flex items-center justify-between cursor-pointer"
                >
                  <span>Adena Wallet</span>
                  <span className="text-[10px] text-zinc-400">
                    {hasAdena() ? 'Detected' : 'Extension'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleEnableDemo}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#E8FF2A] text-black text-xs font-bold hover:bg-[#d7ee1a] transition flex items-center justify-between cursor-pointer"
                >
                  <span>1-Click Demo Mode</span>
                  <span className="text-[10px] font-semibold">
                    {walletMode === 'demo' ? 'Active' : 'Try Free'}
                  </span>
                </button>
                {walletError && (
                  <p className="mt-2.5 text-[11px] text-red-600 leading-snug">{walletError}</p>
                )}
                <p className="mt-2.5 text-[10px] text-zinc-500 leading-snug">
                  Demo Mode lets you test CreateBounty, SHA-256 commit-reveal, 7-day timelock, and 2/3 judge voting with zero setup.
                </p>
              </div>
            )}
          </div>
        </header>

        {/* Hero Centerpiece + Floating 3D Squircle Badges */}
        <div className="relative max-w-6xl mx-auto px-6 pt-16 pb-24 md:pt-24 md:pb-32 text-center">
          <HeroFloatingBadges />

          <div className="relative z-10 max-w-xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/85 border border-black/10 text-[11px] font-semibold text-zinc-700 mb-6 shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
              Live on Gno.land · <span className="font-mono">{REALM_PATH}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-[56px] font-extrabold tracking-[-0.035em] leading-[1.06] text-[#0A0A0C]">
              Trustless Bug
              <br />
              Hunter Escrow
            </h1>

            <p className="mt-5 text-sm md:text-[15px] text-zinc-500 max-w-md mx-auto leading-relaxed">
              Lock GNOT bounties with a 7-day anti-rug timelock, commit SHA-256 bug proofs privately, and settle disputes via 2-of-3 judge arbitration.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-7 py-3 rounded-full bg-[#0A0A0C] text-white text-xs font-bold tracking-wide hover:bg-zinc-800 hover:scale-[1.02] transition shadow-md cursor-pointer"
              >
                Launch a Bounty
              </button>
              <a
                href={GNOWEB_URL}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-3 rounded-full bg-white/90 border border-black/12 text-black text-xs font-semibold hover:bg-white transition inline-flex items-center gap-1.5"
              >
                gnoweb Realm <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 2. ACTIVE BOUNTIES SECTION (DARK MODE) ==================== */}
      <section id="bounties" className="bg-dot-dark text-white py-16 md:py-20 px-6 border-t border-white/10">
        <div className="max-w-6xl mx-auto">
          {/* Header Row with White Pill Filter Dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <div className="flex items-center gap-4">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                Active Bounties
              </h2>

              <div className="relative">
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  aria-label="Filter bounties"
                  className="appearance-none bg-white text-black text-xs font-bold pl-4 pr-9 py-2 rounded-full cursor-pointer focus:outline-none shadow-sm"
                >
                  <option value="All">All</option>
                  <option value="High Reward">High Reward</option>
                  <option value="Disputed">Disputed</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-black pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-300">
                Total Locked: <strong className="text-[#E8FF2A]">{formatGNOT(totalLocked)}</strong>
              </div>
              <div className="px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-300">
                Paid Out: <strong className="text-emerald-400">{formatGNOT(totalPaid)}</strong>
              </div>
            </div>
          </div>

          {/* 3-Column Sleek Dark Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBounties.map((bounty) => {
              const bReports = state.reports.filter((r) => r.bountyID === bounty.id)
              const hasOpenDispute = bReports.some((r) => state.disputes[r.id]?.status === 'OPEN')
              const hasResolvedDispute = bReports.some((r) => state.disputes[r.id]?.status === 'RESOLVED')

              return (
                <article
                  key={bounty.id}
                  onClick={() => setSelectedBountyId(bounty.id)}
                  className="group rounded-[24px] bg-[#0B0B0D] border border-white/15 p-3 hover:border-white/35 hover:-translate-y-1 transition duration-200 cursor-pointer shadow-xl"
                >
                  <BountyCardVisual theme={bounty.theme} category={bounty.category} />

                  <div className="pt-5 pb-3 px-2 text-center">
                    <h3 className="text-base font-bold text-white tracking-tight group-hover:text-[#E8FF2A] transition">
                      {bounty.title}
                    </h3>

                    <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-zinc-300">
                      <span className="text-purple-400">◆</span>
                      <span>{formatGNOT(bounty.lockedAmount)}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-400">{bReports.length} report{bReports.length === 1 ? '' : 's'}</span>
                    </div>

                    <div className="mt-3 flex items-center justify-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          bounty.status === 'ACTIVE'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                            : bounty.status === 'WITHDRAW_PENDING'
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                              : 'bg-zinc-600/20 text-zinc-400 border border-zinc-600/30'
                        }`}
                      >
                        {bounty.status}
                      </span>
                      {hasOpenDispute && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/15 text-red-300 border border-red-500/30">
                          Disputed
                        </span>
                      )}
                      {!hasOpenDispute && hasResolvedDispute && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/15 text-purple-300 border border-purple-500/30">
                          Judge Resolved
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* ==================== 3. DISPUTES & HALL OF FAME (DARK MODE) ==================== */}
      <section id="disputes" className="bg-[#060607] text-white py-12 px-6 border-t border-white/10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Disputes Panel */}
          <div className="rounded-3xl bg-[#0B0B0E] border border-white/12 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Gavel className="w-4 h-4 text-purple-400" />
                <h3 className="text-base font-bold text-white">Arbitration & Disputes</h3>
              </div>
              <span className="text-[11px] text-zinc-500">2-of-3 Trusted Judges</span>
            </div>

            <div className="space-y-3">
              {Object.values(state.disputes).map((d) => {
                const b = state.bounties.find((x) => x.id === d.bountyID)
                return (
                  <div
                    key={d.reportID}
                    onClick={() => setSelectedBountyId(d.bountyID)}
                    className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 hover:border-white/25 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-white">
                        {b?.title || `Bounty #${d.bountyID}`} · Report #{d.reportID}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          d.status === 'RESOLVED'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-red-500/15 text-red-300'
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">{d.revealedText}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
                      <span>Votes: {Object.keys(d.votes).length}/3</span>
                      {d.resolvedPayout > 0 && (
                        <span className="text-[#E8FF2A] font-semibold">
                          Awarded {formatGNOT(d.resolvedPayout)}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Hall of Fame Panel */}
          <div id="hall-of-fame" className="rounded-3xl bg-[#0B0B0E] border border-white/12 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#E8FF2A]" />
                <h3 className="text-base font-bold text-white">Hall of Fame</h3>
              </div>
              <span className="text-[11px] text-zinc-500">On-Chain Reputation</span>
            </div>

            <div className="space-y-3">
              {Object.entries(state.hackerEarnings).map(([addr, earned]) => (
                <div
                  key={addr}
                  className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                      Top Bug Hunter
                    </div>
                    <div className="text-xs font-mono text-zinc-200 mt-0.5">{shortenAddr(addr)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-[#E8FF2A]">{formatGNOT(earned)}</div>
                    <div className="text-[10px] text-zinc-500">Total Verified Earnings</div>
                  </div>
                </div>
              ))}

              {Object.entries(state.ownerPaidOnTime).map(([addr, count]) => (
                <div
                  key={addr}
                  className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                      Trusted Protocol Owner
                    </div>
                    <div className="text-xs font-mono text-zinc-200 mt-0.5">{shortenAddr(addr)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-emerald-400">{count} Paid On Time</div>
                    <div className="text-[10px] text-zinc-500">Zero Rugs · Escrow Verified</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 4. SLEEK DARK FOOTER ==================== */}
      <Footer onOpenDocs={() => setShowDocsModal(true)} />

      {/* ==================== MODALS ==================== */}
      {showCreateModal && (
        <CreateBountyModal
          walletMode={walletMode}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateBounty}
        />
      )}

      {selectedBounty && (
        <BountyDetailModal
          bounty={selectedBounty}
          reports={state.reports.filter((r) => r.bountyID === selectedBounty.id)}
          disputes={state.disputes}
          ownerPaidCount={state.ownerPaidOnTime[selectedBounty.owner] || 0}
          walletMode={walletMode}
          onClose={() => setSelectedBountyId(null)}
          onSubmitHash={handleSubmitHash}
          onApproveAndPay={handleApproveAndPay}
          onRevealAndDispute={handleRevealAndDispute}
          onJudgeVote={handleJudgeVote}
          onRequestWithdraw={handleRequestWithdraw}
          onExecuteWithdraw={handleExecuteWithdraw}
          onSimFastForward={handleSimFastForward}
        />
      )}

      {showDocsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#0D0D10] border border-white/15 p-6 md:p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowDocsModal(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-5 h-5 text-[#E8FF2A]" />
              <h3 className="text-lg font-bold text-white">How Parley Works</h3>
            </div>
            <ol className="space-y-3 text-xs text-zinc-300 list-decimal pl-4 leading-relaxed">
              <li>
                <strong className="text-white">CreateBounty:</strong> Protocols lock native GNOT directly inside{' '}
                <code className="text-[#E8FF2A]">{REALM_PATH}</code> with a mandatory 7-day anti-rug withdrawal timelock.
              </li>
              <li>
                <strong className="text-white">SubmitHash:</strong> Bug hunters hash{' '}
                <code className="text-zinc-200">sha256(reportText + salt)</code> in their browser and lock the timestamped proof on-chain without exposing the exploit.
              </li>
              <li>
                <strong className="text-white">ApproveAndPay:</strong> Honest owners pay the hacker directly from escrow and earn on-chain &quot;Paid On Time&quot; reputation.
              </li>
              <li>
                <strong className="text-white">RevealAndDispute + JudgeVote:</strong> If ghosted, the hacker reveals the text + salt; the realm verifies the hash and 2-of-3 trusted judges can trigger automatic payout from escrow.
              </li>
            </ol>
          </div>
        </div>
      )}
    </div>
  )
}
