import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Gavel,
  Hash,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Pencil,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react'
import { HeroFloatingBadges, VesparLogoIcon } from './components/HeroBadges'
import { BountyCardVisual } from './components/BountyCardVisual'
import { CreateBountyModal } from './components/CreateBountyModal'
import { BountyDetailModal } from './components/BountyDetailModal'
import { LeaderboardView } from './components/LeaderboardView'
import { PublicProfileView } from './components/PublicProfileView'
import { ActivityView } from './components/ActivityView'
import { ProfilePage } from './components/ProfilePage'
import { ProfileAvatar, ProfileSetupModal } from './components/ProfileSetupModal'
import { SupportWidget } from './components/SupportWidget'
import { Footer } from './components/Footer'
import {
  DEFAULT_GNOT_USD_PRICE,
  GNOWEB_URL,
  MIN_BOUNTY_USD,
  NETWORK_NAME,
  REALM_PATH,
  VESPAR_MEDIATOR_ADDRESS,
  WITHDRAW_TIMELOCK_SEC,
  clearLegacyProfileCache,
  connectAdenaWallet,
  createInitialDemoState,
  executeAdenaCall,
  executeAdenaCreateBounty,
  fetchLatestOnChainBountyID,
  fetchLatestOnChainReportID,
  fetchLiveGnotPriceUsd,
  fetchLiveOnChainJudges,
  formatGNOT,
  formatUSD,
  hasAdena,
  hasSavedProfile,
  loadProfileMeta,
  queryOnyxRender,
  recomputeDerivedMetrics,
  saveProfileMeta,
  sha256Hex,
  shortenAddr,
  ugnotToUsd,
} from './lib/vesparClient'
import {
  createSupportTicket,
  fetchProfileFromSupabase,
  fetchVesparStateFromSupabase,
  findMediationTicketForReport,
  sendAlertRequest,
  syncProfileToSupabase,
  upsertBountyToSupabase,
  upsertDisputeToSupabase,
  upsertReportToSupabase,
} from './lib/supabase'
import { FEATURE_FLAGS } from './config'
import { computeSubmissionSlots, computeTrustScore } from './lib/trustScore'

export default function App() {
  const [state, setState] = useState(createInitialDemoState)
  const [gnotPrice, setGnotPrice] = useState({
    priceUsd: DEFAULT_GNOT_USD_PRICE,
    isLive: false,
    source: 'Reference',
  })
  const [onyxLive, setOnyxLive] = useState(false)

  // Wallet & Profile state (Adena native Gno.land wallet)
  const [connected, setConnected] = useState(false)
  const [walletAddr, setWalletAddr] = useState('')
  const [pendingAuth, setPendingAuth] = useState(null) // { addr } while completing first-time signup
  const [profileVersion, setProfileVersion] = useState(0)
  const [walletMenuOpen, setWalletMenuOpen] = useState(false)
  const [walletError, setWalletError] = useState('')
  const [copiedAddr, setCopiedAddr] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Modals
  const [profileModal, setProfileModal] = useState({ open: false, isFirstTime: false })
  const [createModal, setCreateModal] = useState({ open: false, isProtocolApplication: false })

  // Top-level page view: 'home' | 'bounty' | 'disputes' | 'leaderboard' | 'profile' | 'public-profile'
  const [view, setView] = useState('home')
  const [filter, setFilter] = useState('All')
  const [filterMenuOpen, setFilterMenuOpen] = useState(false)
  const [selectedBountyId, setSelectedBountyId] = useState(null)
  const [selectedProfileAddr, setSelectedProfileAddr] = useState(null)
  const [supportTrigger, setSupportTrigger] = useState(null)
  const [toast, setToast] = useState(null)

  const walletMenuRef = useRef(null)
  const filterMenuRef = useRef(null)

  // Clear legacy cached profiles once + live-sync Supabase, Onyx/Mainnet on-chain judges & GNOT/USD
  useEffect(() => {
    clearLegacyProfileCache()
    let cancelled = false

    const syncLiveChain = () => {
      queryOnyxRender('').then((md) => {
        if (!cancelled && md && md.includes('Vespar')) setOnyxLive(true)
      })
      fetchLiveOnChainJudges().then((liveJudges) => {
        if (!cancelled && liveJudges && liveJudges.length === 3) {
          setState((prev) => ({ ...prev, judges: liveJudges }))
        }
      })
    }

    const syncFromSupabase = () => {
      fetchVesparStateFromSupabase().then((remote) => {
        if (cancelled || !remote) return

        // Always refresh localStorage cache with latest remote profiles so PFP/bio/socials/privacy stay live across devices
        let profilesUpdated = false
        Object.entries(remote.profiles || {}).forEach(([addr, meta]) => {
          if (meta?.displayName) {
            saveProfileMeta(addr, meta)
            profilesUpdated = true
          }
        })
        if (profilesUpdated) {
          setProfileVersion((v) => v + 1)
        }

        if (
          remote.bounties.length === 0 &&
          remote.reports.length === 0 &&
          Object.keys(remote.disputes || {}).length === 0
        ) {
          return
        }

        setState((prev) => {
          const bountyMap = new Map(prev.bounties.map((b) => [b.id, b]))
          remote.bounties.forEach((b) => bountyMap.set(b.id, b))
          const mergedBounties = Array.from(bountyMap.values()).sort(
            (a, b) => b.createdAt - a.createdAt
          )

          const reportMap = new Map(prev.reports.map((r) => [r.id, r]))
          remote.reports.forEach((r) => reportMap.set(r.id, r))
          const mergedReports = Array.from(reportMap.values()).sort((a, b) => a.id - b.id)

          const mergedDisputes = { ...prev.disputes, ...remote.disputes }
          const maxBountyId = mergedBounties.reduce((m, b) => Math.max(m, b.id), 0)
          const maxReportId = mergedReports.reduce((m, r) => Math.max(m, r.id), 0)
          const baselineOwnerPaid = createInitialDemoState().ownerPaidOnTime
          const derived = recomputeDerivedMetrics(
            mergedBounties,
            mergedReports,
            mergedDisputes,
            baselineOwnerPaid
          )

          return {
            ...prev,
            bounties: mergedBounties,
            reports: mergedReports,
            disputes: mergedDisputes,
            hackerEarnings: derived.hackerEarnings,
            hackerEarningsUsd: derived.hackerEarningsUsd,
            ownerPaidOnTime: derived.ownerPaidOnTime,
            nextBountyID: Math.max(prev.nextBountyID, maxBountyId + 1),
            nextReportID: Math.max(prev.nextReportID, maxReportId + 1),
          }
        })
      })
    }

    const refreshPrice = () => {
      fetchLiveGnotPriceUsd().then((p) => {
        if (!cancelled) setGnotPrice(p)
      })
    }

    syncLiveChain()
    syncFromSupabase()
    refreshPrice()

    const supabasePollId = setInterval(syncFromSupabase, 15 * 1000)
    const priceIntervalId = setInterval(refreshPrice, 5 * 60 * 1000)
    const handleFocus = () => syncFromSupabase()
    window.addEventListener('focus', handleFocus)

    return () => {
      cancelled = true
      clearInterval(supabasePollId)
      clearInterval(priceIntervalId)
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    if (!walletMenuOpen && !filterMenuOpen) return
    const handleMouseDown = (e) => {
      if (walletMenuRef.current && !walletMenuRef.current.contains(e.target)) {
        setWalletMenuOpen(false)
      }
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target)) {
        setFilterMenuOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setWalletMenuOpen(false)
        setFilterMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [walletMenuOpen, filterMenuOpen])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const navigate = (nextView) => {
    setView(nextView)
    if (nextView !== 'bounty') setSelectedBountyId(null)
    setMobileMenuOpen(false)
    setWalletMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openBountyPage = (id) => {
    setSelectedBountyId(id)
    setView('bounty')
    setMobileMenuOpen(false)
    setWalletMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openPublicProfile = (addr) => {
    if (!addr) return
    setSelectedProfileAddr(addr)
    setView('public-profile')
    setMobileMenuOpen(false)
    setWalletMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToDocs = () => {
    setMobileMenuOpen(false)
    setWalletMenuOpen(false)
    if (view !== 'home') {
      setView('home')
      setTimeout(() => {
        document.getElementById('docs')?.scrollIntoView({ behavior: 'smooth' })
      }, 60)
    } else {
      document.getElementById('docs')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const finishWalletSignIn = async (addr) => {
    let alreadyExists = hasSavedProfile(addr)
    setWalletError('')
    setWalletMenuOpen(false)
    setMobileMenuOpen(false)

    if (!alreadyExists) {
      const remoteProfile = await fetchProfileFromSupabase(addr)
      if (remoteProfile?.displayName) {
        saveProfileMeta(addr, remoteProfile)
        alreadyExists = true
      }
    }

    if (!alreadyExists) {
      // Do NOT sign in or create a default profile until they complete signup
      setPendingAuth({ addr })
      setProfileModal({ open: true, isFirstTime: true })
    } else {
      setPendingAuth(null)
      setConnected(true)
      setWalletAddr(addr)
      const saved = loadProfileMeta(addr)
      showToast(`Signed in as ${saved.displayName}`)
    }
  }

  const handleConnectAdena = async () => {
    setWalletError('')
    try {
      const addr = await connectAdenaWallet()
      await finishWalletSignIn(addr)
    } catch (err) {
      setWalletError(err?.message || 'Could not connect Adena Wallet')
    }
  }

  const handleDisconnect = () => {
    setConnected(false)
    setWalletAddr('')
    setWalletMenuOpen(false)
    setMobileMenuOpen(false)
    if (view === 'profile') setView('home')
    showToast('Wallet disconnected')
  }

  const handleSaveProfileModal = (updatedMeta) => {
    const targetAddr = pendingAuth?.addr || walletAddr
    if (!targetAddr) return
    saveProfileMeta(targetAddr, updatedMeta)
    syncProfileToSupabase(targetAddr, updatedMeta)
    if (pendingAuth) {
      setConnected(true)
      setWalletAddr(pendingAuth.addr)
      setPendingAuth(null)
    }
    setProfileVersion((v) => v + 1)
    setProfileModal({ open: false, isFirstTime: false })
    showToast(`Signed in as ${updatedMeta.displayName}`)
  }

  const handleCloseProfileModal = () => {
    // If they cancel first-time signup, stay disconnected on "Connect Wallet"
    if (profileModal.isFirstTime) {
      setPendingAuth(null)
    }
    setProfileModal({ open: false, isFirstTime: false })
  }

  const handleCopyWallet = () => {
    if (!walletAddr) return
    navigator.clipboard?.writeText(walletAddr)
    setCopiedAddr(true)
    setTimeout(() => setCopiedAddr(false), 1800)
  }

  const handleToggleLeaderboardPrivacy = () => {
    if (!connected || !walletAddr) return
    const prev = loadProfileMeta(walletAddr)
    const nextHidden = !prev.hideFromLeaderboard
    const updated = { ...prev, hideFromLeaderboard: nextHidden }
    saveProfileMeta(walletAddr, updated)
    syncProfileToSupabase(walletAddr, updated)
    setProfileVersion((v) => v + 1)
    showToast(
      nextHidden
        ? 'Stats hidden from public Leaderboard (protocols you audit can still view your profile).'
        : 'Your profile & stats are now public on the Leaderboard.'
    )
  }

  const handleToggleHacktivityPrivacy = () => {
    if (!connected || !walletAddr) return
    const prev = loadProfileMeta(walletAddr)
    const nextHidden = !prev.hideFromHacktivity
    const updated = { ...prev, hideFromHacktivity: nextHidden }
    saveProfileMeta(walletAddr, updated)
    syncProfileToSupabase(walletAddr, updated)
    setProfileVersion((v) => v + 1)
    showToast(
      nextHidden
        ? 'Hacktivity privacy ON — your findings now show as Discovered by Anonymous.'
        : 'Hacktivity privacy OFF — your findings now link to your public profile.'
    )
  }

  const openProtocolOwnerApplication = async () => {
    setProfileModal({ open: false, isFirstTime: false })
    setWalletMenuOpen(false)
    if (!connected && !pendingAuth?.addr) {
      try {
        const addr = await connectAdenaWallet()
        setPendingAuth({ addr })
        setCreateModal({ open: true, isProtocolApplication: true })
      } catch (err) {
        setWalletError(err?.message || 'Connect Adena Wallet to apply as a Protocol Owner')
        setWalletMenuOpen(true)
      }
      return
    }
    setCreateModal({ open: true, isProtocolApplication: true })
  }

  const activeCallerAddr = connected ? walletAddr : ''
  const currentProfile = useMemo(
    () => (connected ? loadProfileMeta(walletAddr) : null),
    [connected, walletAddr, profileVersion]
  )
  const priceUsd = gnotPrice.priceUsd

  // --- On-Chain Contract Actions (Adena Wallet) ---

  const handleCreateBounty = async ({
    title,
    websiteUrl,
    githubUrl,
    realmTarget,
    category,
    theme,
    logoUrl,
    rules,
    severityTiers,
    lockedAmount,
    platformFeeUgnot,
    upgradeToOwner,
  }) => {
    if (!Number.isFinite(lockedAmount) || lockedAmount <= 0) {
      throw new Error('Escrow lock amount must be greater than 0')
    }
    const lockUsd = ugnotToUsd(lockedAmount, priceUsd)
    if (lockUsd < MIN_BOUNTY_USD - 0.5) {
      throw new Error(
        `Protocols must lock at least $${MIN_BOUNTY_USD} USD worth of GNOT to launch a verified campaign.`
      )
    }

    const effectiveAddr = pendingAuth?.addr || (connected ? walletAddr : '')
    if (!effectiveAddr) {
      throw new Error('Connect Adena Wallet to lock GNOT in escrow')
    }

    const txRes = await executeAdenaCreateBounty({
      caller: effectiveAddr,
      title,
      rules,
      severityTiers,
      lockedAmount,
      platformFeeUgnot: platformFeeUgnot || 0,
    })

    // Resolve the exact on-chain bounty ID minted by r/vespar (with finality retry + tx event parse)
    const prevMaxChainBounty = state.bounties.reduce(
      (m, b) => Math.max(m, b.onChainId || 0),
      0
    )
    const liveChainBountyId = await fetchLatestOnChainBountyID(
      FEATURE_FLAGS.MAINNET_CLEAN_MODE ? prevMaxChainBounty + 1 : 1,
      txRes
    ).catch(() => null)
    const assignedId = FEATURE_FLAGS.MAINNET_CLEAN_MODE
      ? liveChainBountyId || state.nextBountyID
      : Math.max(state.nextBountyID, liveChainBountyId || 0)

    const newBounty = {
      id: assignedId,
      onChainId: liveChainBountyId || assignedId,
      title,
      websiteUrl: websiteUrl || '',
      githubUrl: githubUrl || '',
      realmTarget: realmTarget || '',
      category,
      theme,
      logoUrl: logoUrl || '',
      owner: effectiveAddr,
      rules,
      severityTiers,
      lockedAmount,
      initialAmount: lockedAmount,
      withdrawRequestedAt: 0,
      createdAt: Math.floor(Date.now() / 1000),
      status: 'ACTIVE',
    }
    await upsertBountyToSupabase(newBounty)

    if (upgradeToOwner || logoUrl) {
      const cleanGithub = (githubUrl || '')
        .trim()
        .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
        .split('/')[0]
      const cleanHandle =
        '@' +
        title
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 18)

      const nextMeta = upgradeToOwner
        ? {
            displayName: title.trim(),
            handle: cleanHandle,
            role: 'owner',
            bio: rules.trim().slice(0, 180),
            portfolioUrl: websiteUrl || '',
            github: cleanGithub || '',
            githubConnected: Boolean(cleanGithub),
            xHandle: '',
            xConnected: false,
            avatarDataUrl: logoUrl || '',
            companyLogoUrl: logoUrl || '',
            hideFromLeaderboard: false,
            hideFromHacktivity: false,
          }
        : {
            ...loadProfileMeta(effectiveAddr),
            role: 'owner',
            companyLogoUrl: logoUrl || loadProfileMeta(effectiveAddr).companyLogoUrl,
            avatarDataUrl: logoUrl || loadProfileMeta(effectiveAddr).avatarDataUrl,
            displayName: loadProfileMeta(effectiveAddr).displayName || title.trim(),
          }

      saveProfileMeta(effectiveAddr, nextMeta)
      await syncProfileToSupabase(effectiveAddr, nextMeta)
      setConnected(true)
      setWalletAddr(effectiveAddr)
      setPendingAuth(null)
      setProfileVersion((v) => v + 1)
    }

    setState((prev) => ({
      ...prev,
      nextBountyID: Math.max(prev.nextBountyID, assignedId + 1),
      bounties: [newBounty, ...prev.bounties.filter((b) => b.id !== assignedId)],
    }))

    // Broadcast alert email to all subscribed researchers (includes protocol name + locked $USD/GNOT pool)
    const ownerProfile = effectiveAddr ? loadProfileMeta(effectiveAddr) : null
    const companyName =
      ownerProfile?.displayName && !ownerProfile.displayName.startsWith('Hunter ')
        ? ownerProfile.displayName
        : title
    sendAlertRequest({
      action: 'bounty_launched',
      bounty: {
        title,
        companyName,
        category,
        lockedUsd: formatUSD(ugnotToUsd(lockedAmount, priceUsd)),
        lockedGnot: formatGNOT(lockedAmount),
        severityTiers,
        githubUrl: githubUrl || '',
        websiteUrl: websiteUrl || '',
        realmTarget: realmTarget || '',
      },
    })

    showToast(
      upgradeToOwner
        ? `Protocol profile created! "${title}" live with ${formatUSD(ugnotToUsd(lockedAmount, priceUsd))} locked`
        : `Bounty "${title}" live with ${formatUSD(ugnotToUsd(lockedAmount, priceUsd))} locked`
    )
  }

  const handleSubmitHash = async (bountyID, commitHash) => {
    if (!connected || !walletAddr) {
      throw new Error('Connect Adena Wallet to commit your SHA-256 bug proof on-chain')
    }
    const bounty = state.bounties.find((b) => b.id === bountyID)
    if (!bounty) throw new Error('Bounty not found')
    if (bounty.status === 'CLOSED') throw new Error('This bounty program has ended')
    if (bounty.status === 'PAUSED') {
      throw new Error('This bounty is temporarily paused while the protocol updates its codebase')
    }

    const hackerAddr = walletAddr
    if (hackerAddr === bounty.owner) {
      throw new Error('Bounty owner cannot submit a report to their own bounty')
    }
    const slotStatus = computeSubmissionSlots(hackerAddr, state.reports)
    if (slotStatus.slotsLeft <= 0) {
      throw new Error(
        `Active submission limit (${slotStatus.maxSlots}/${slotStatus.maxSlots}) reached for ${slotStatus.rank} rank. Wait for triage or a valid payout to reclaim a slot.`
      )
    }
    const trust = computeTrustScore({
      connected,
      profile: currentProfile,
      validPaidCount: slotStatus.validPaid,
    })
    if (trust.isBlocked) {
      throw new Error(
        `Vespar Trust Score ${trust.score}/${trust.minRequired} required. Link your GitHub or X handle in Edit Profile to submit.`
      )
    }

    if (state.reports.some((r) => r.bountyID === bountyID && r.commitHash === commitHash)) {
      throw new Error('Duplicate commitHash already submitted for this bounty')
    }

    const chainBountyId = bounty.onChainId ?? bountyID
    const txRes = await executeAdenaCall({
      caller: walletAddr,
      func: 'SubmitHash',
      args: [chainBountyId, commitHash],
    })
    const prevMaxChainReport = state.reports.reduce(
      (m, r) => Math.max(m, r.onChainId || 0),
      0
    )
    const liveChainReportId = await fetchLatestOnChainReportID(
      chainBountyId,
      FEATURE_FLAGS.MAINNET_CLEAN_MODE ? prevMaxChainReport + 1 : 1,
      txRes
    ).catch(() => null)
    const assignedReportId = FEATURE_FLAGS.MAINNET_CLEAN_MODE
      ? liveChainReportId || state.nextReportID
      : Math.max(state.nextReportID, liveChainReportId || 0)
    const newReport = {
      id: assignedReportId,
      onChainId: liveChainReportId || assignedReportId,
      bountyID,
      hacker: hackerAddr,
      commitHash,
      submittedAt: Math.floor(Date.now() / 1000),
      status: 'COMMITTED',
      revealedText: '',
      paidAmount: 0,
      paidAmountUsd: 0,
      paidAt: 0,
    }
    await upsertReportToSupabase(newReport)

    setState((prev) => {
      if (prev.reports.some((r) => r.bountyID === bountyID && r.commitHash === commitHash)) {
        return prev
      }
      return {
        ...prev,
        nextReportID: Math.max(prev.nextReportID, assignedReportId + 1),
        reports: [...prev.reports.filter((r) => r.id !== assignedReportId), newReport],
      }
    })
  }

  const handleApproveAndPay = async (reportID, amount) => {
    if (!connected || !walletAddr) throw new Error('Connect Adena Wallet to approve and pay')
    const report = state.reports.find((r) => r.id === reportID)
    const bounty = state.bounties.find((b) => b.id === report?.bountyID)
    if (!report || !bounty) throw new Error('Report or bounty not found')
    if (report.status === 'DISPUTED') {
      throw new Error('This report is in active dispute and must be settled by the 2-of-3 Security Council')
    }
    if (report.status !== 'COMMITTED') {
      throw new Error('This report has already been finalized')
    }
    if (bounty.owner.toLowerCase() !== walletAddr.toLowerCase()) {
      throw new Error('Only the bounty owner wallet can approve and release escrow payouts')
    }
    if (amount <= 0 || amount > bounty.lockedAmount) {
      throw new Error('Payout amount must be positive and within locked escrow balance')
    }
    await executeAdenaCall({
      caller: walletAddr,
      func: 'ApproveAndPay',
      args: [report.onChainId ?? reportID, amount],
    })
    const frozenUsd = ugnotToUsd(amount, priceUsd)
    const updatedBounty = {
      ...bounty,
      lockedAmount: bounty.lockedAmount - amount,
      status: bounty.lockedAmount - amount === 0 ? 'CLOSED' : bounty.status,
    }
    const updatedReport = {
      ...report,
      status: 'Paid',
      paidAmount: amount,
      paidAmountUsd: frozenUsd,
      paidAt: Math.floor(Date.now() / 1000),
    }
    upsertBountyToSupabase(updatedBounty)
    upsertReportToSupabase(updatedReport)
    if (state.disputes[reportID]) {
      upsertDisputeToSupabase({
        ...state.disputes[reportID],
        status: 'RESOLVED',
        resolvedPayout: amount,
      })
    }
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) => (b.id === bounty.id ? updatedBounty : b)),
      reports: prev.reports.map((r) => (r.id === reportID ? updatedReport : r)),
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
      hackerEarningsUsd: {
        ...prev.hackerEarningsUsd,
        [report.hacker]: (prev.hackerEarningsUsd?.[report.hacker] || 0) + frozenUsd,
      },
    }))
  }

  const handleRevealAndDispute = async (reportID, reportText, salt) => {
    const report = state.reports.find((r) => r.id === reportID)
    if (!report) throw new Error('Report not found')
    if (state.disputes[reportID]) throw new Error('This report has already been disputed')
    if (!reportText.trim()) throw new Error('Report text cannot be empty')
    const isEscalation = report.status === 'Paid'
    if (isEscalation) {
      const nowSec = Math.floor(Date.now() / 1000)
      if (!report.paidAt || nowSec > report.paidAt + WITHDRAW_TIMELOCK_SEC) {
        throw new Error('7-day severity escalation window has expired')
      }
    } else if (report.status !== 'COMMITTED') {
      throw new Error('Report cannot be disputed in its current status')
    }
    const computed = await sha256Hex(reportText + salt)
    if (computed !== report.commitHash) {
      throw new Error('Commit hash mismatch: sha256(reportText + salt) does not match stored commitHash')
    }
    if (!connected || !walletAddr) throw new Error('Connect Adena Wallet to reveal and open mediation')
    if (report.hacker.toLowerCase() !== walletAddr.toLowerCase()) {
      throw new Error('Only the submitting researcher wallet can reveal and dispute this report')
    }
    await executeAdenaCall({
      caller: walletAddr,
      func: 'RevealAndDispute',
      args: [report.onChainId ?? reportID, reportText, salt],
    })
    const newDispute = {
      reportID,
      bountyID: report.bountyID,
      hacker: report.hacker,
      revealedText: reportText,
      status: 'OPEN',
      resolvedPayout: 0,
      priorPaid: isEscalation ? report.paidAmount : 0,
      isEscalation,
      votes: {},
    }
    upsertDisputeToSupabase(newDispute)
    // Automatically open a persistent 3-Way Mediation Room (Hunter <-> Protocol <-> Vespar Mediator)
    try {
      const bounty = state.bounties.find((b) => b.id === report.bountyID)
      const existingTicket = await findMediationTicketForReport(reportID)
      if (existingTicket) {
        setSupportTrigger({ open: true, ticketId: existingTicket.id })
      } else {
        const hunterMeta = loadProfileMeta(report.hacker)
        const ticket = await createSupportTicket({
          type: 'mediation',
          subject: `${isEscalation ? 'Severity Escalation' : 'Dispute'}: Report #${reportID} on ${bounty?.title || `Bounty #${report.bountyID}`}`,
          createdBy: walletAddr,
          hunterAddress: report.hacker,
          protocolAddress: bounty?.owner || '',
          bountyId: report.bountyID,
          reportId: reportID,
          senderRole: 'hunter',
          senderName: hunterMeta?.displayName || shortenAddr(report.hacker),
          initialMessage: `SHA-256 preimage verified on-chain via RevealAndDispute.\n\nRevealed Report:\n${reportText}`,
        })
        setSupportTrigger({ open: true, ticketId: ticket.id })
      }
    } catch {
      // Non-blocking if Supabase is temporarily unreachable
    }
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportID ? { ...r, status: 'DISPUTED', revealedText: reportText } : r
      ),
      disputes: {
        ...prev.disputes,
        [reportID]: newDispute,
      },
    }))
  }

  const handleJudgeVote = async (reportID, approve, payoutAmount) => {
    if (!connected || !walletAddr) throw new Error('Connect a seated council judge Adena wallet to vote')
    const dispute = state.disputes[reportID]
    const report = state.reports.find((r) => r.id === reportID)
    const bounty = state.bounties.find((b) => b.id === report?.bountyID)
    if (!dispute || dispute.status !== 'OPEN') throw new Error('Dispute is not open')
    const voter = walletAddr
    if (!state.judges.some((j) => j.toLowerCase() === voter.toLowerCase())) {
      throw new Error('Only one of the 3 seated Security Council judges can cast a ruling vote')
    }
    if (dispute.votes[voter]) throw new Error('This judge has already voted on this dispute')

    const priorPaid = dispute.isEscalation ? dispute.priorPaid || 0 : 0
    const additionalPayout = approve ? payoutAmount - priorPaid : 0
    if (approve) {
      if (payoutAmount <= 0) throw new Error('Payout must be positive')
      if (dispute.isEscalation && payoutAmount <= priorPaid) {
        throw new Error('Approved total payout must exceed prior paid amount')
      }
      if (additionalPayout > bounty.lockedAmount) {
        throw new Error('Payout exceeds locked bounty balance')
      }
    }
    await executeAdenaCall({
      caller: walletAddr,
      func: 'JudgeVote',
      args: [report.onChainId ?? reportID, approve, payoutAmount],
    })

    const updatedVotesPreview = { ...dispute.votes, [voter]: { approve, payoutAmount } }
    const previewApprovals = Object.values(updatedVotesPreview).filter((v) => v.approve).length
    const previewRejections = Object.values(updatedVotesPreview).filter((v) => !v.approve).length
    if (previewApprovals >= 2) {
      const deltaUsd = ugnotToUsd(additionalPayout, priceUsd)
      upsertBountyToSupabase({
        ...bounty,
        lockedAmount: bounty.lockedAmount - additionalPayout,
        status: bounty.lockedAmount - additionalPayout === 0 ? 'CLOSED' : bounty.status,
      })
      upsertReportToSupabase({
        ...report,
        status: 'RESOLVED',
        paidAmount: priorPaid + additionalPayout,
        paidAmountUsd: (report.paidAmountUsd || 0) + deltaUsd,
      })
      upsertDisputeToSupabase({
        ...dispute,
        votes: updatedVotesPreview,
        status: 'RESOLVED',
        resolvedPayout: additionalPayout,
      })
    } else if (previewRejections >= 2) {
      upsertReportToSupabase({ ...report, status: dispute.isEscalation ? 'Paid' : 'REJECTED' })
      upsertDisputeToSupabase({ ...dispute, votes: updatedVotesPreview, status: 'REJECTED' })
    } else {
      upsertDisputeToSupabase({ ...dispute, votes: updatedVotesPreview })
    }

    setState((prev) => {
      const curDisp = prev.disputes[reportID]
      const updatedVotes = { ...curDisp.votes, [voter]: { approve, payoutAmount } }
      const approvals = Object.values(updatedVotes).filter((v) => v.approve).length
      const rejections = Object.values(updatedVotes).filter((v) => !v.approve).length

      if (approvals >= 2) {
        const deltaUsd = ugnotToUsd(additionalPayout, priceUsd)
        const nextOwnerPaid = curDisp.isEscalation
          ? Math.max(0, (prev.ownerPaidOnTime[bounty.owner] || 0) - 1)
          : prev.ownerPaidOnTime[bounty.owner] || 0
        return {
          ...prev,
          bounties: prev.bounties.map((b) =>
            b.id === bounty.id
              ? {
                  ...b,
                  lockedAmount: b.lockedAmount - additionalPayout,
                  status: b.lockedAmount - additionalPayout === 0 ? 'CLOSED' : b.status,
                }
              : b
          ),
          reports: prev.reports.map((r) =>
            r.id === reportID
              ? {
                  ...r,
                  status: 'RESOLVED',
                  paidAmount: priorPaid + additionalPayout,
                  paidAmountUsd: (r.paidAmountUsd || 0) + deltaUsd,
                }
              : r
          ),
          disputes: {
            ...prev.disputes,
            [reportID]: {
              ...curDisp,
              votes: updatedVotes,
              status: 'RESOLVED',
              resolvedPayout: additionalPayout,
            },
          },
          ownerPaidOnTime: {
            ...prev.ownerPaidOnTime,
            [bounty.owner]: nextOwnerPaid,
          },
          hackerEarnings: {
            ...prev.hackerEarnings,
            [report.hacker]: (prev.hackerEarnings[report.hacker] || 0) + additionalPayout,
          },
          hackerEarningsUsd: {
            ...prev.hackerEarningsUsd,
            [report.hacker]: (prev.hackerEarningsUsd?.[report.hacker] || 0) + deltaUsd,
          },
        }
      }

      if (rejections >= 2) {
        return {
          ...prev,
          reports: prev.reports.map((r) =>
            r.id === reportID ? { ...r, status: curDisp.isEscalation ? 'Paid' : 'REJECTED' } : r
          ),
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

  const handlePauseBounty = async (bountyID) => {
    if (!connected || !walletAddr) throw new Error('Connect Adena Wallet to pause this bounty')
    const bounty = state.bounties.find((b) => b.id === bountyID)
    if (!bounty) throw new Error('Bounty not found')
    if (bounty.owner.toLowerCase() !== walletAddr.toLowerCase()) {
      throw new Error('Only the bounty owner can pause this program')
    }
    if (bounty.status !== 'ACTIVE') {
      throw new Error('Only an ACTIVE bounty can be paused')
    }
    if (FEATURE_FLAGS.ONCHAIN_PAUSE_ENABLED) {
      await executeAdenaCall({
        caller: walletAddr,
        func: 'PauseBounty',
        args: [bounty.onChainId ?? bountyID],
      })
    }
    const updated = { ...bounty, status: 'PAUSED' }
    upsertBountyToSupabase(updated)
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) => (b.id === bountyID ? updated : b)),
    }))
    showToast(`"${bounty.title}" paused — new submissions temporarily disabled`)
  }

  const handleResumeBounty = async (bountyID) => {
    if (!connected || !walletAddr) throw new Error('Connect Adena Wallet to resume this bounty')
    const bounty = state.bounties.find((b) => b.id === bountyID)
    if (!bounty) throw new Error('Bounty not found')
    if (bounty.owner.toLowerCase() !== walletAddr.toLowerCase()) {
      throw new Error('Only the bounty owner can resume this program')
    }
    if (bounty.status !== 'PAUSED') {
      throw new Error('Only a PAUSED bounty can be resumed')
    }
    if (FEATURE_FLAGS.ONCHAIN_PAUSE_ENABLED) {
      await executeAdenaCall({
        caller: walletAddr,
        func: 'ResumeBounty',
        args: [bounty.onChainId ?? bountyID],
      })
    }
    const updated = { ...bounty, status: 'ACTIVE' }
    upsertBountyToSupabase(updated)
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) => (b.id === bountyID ? updated : b)),
    }))
    showToast(`"${bounty.title}" resumed — accepting new bug reports again`)
  }

  const handleRequestWithdraw = async (bountyID) => {
    if (!connected || !walletAddr) throw new Error('Connect Adena Wallet to request withdrawal')
    const bounty = state.bounties.find((b) => b.id === bountyID)
    if (!bounty) throw new Error('Bounty not found')
    if (bounty.owner.toLowerCase() !== walletAddr.toLowerCase()) {
      throw new Error('Only the bounty owner wallet can initiate the 7-day withdrawal timelock')
    }
    await executeAdenaCall({
      caller: walletAddr,
      func: 'RequestWithdraw',
      args: [bounty?.onChainId ?? bountyID],
    })
    const nowSec = Math.floor(Date.now() / 1000)
    if (bounty) {
      upsertBountyToSupabase({ ...bounty, status: 'WITHDRAW_PENDING', withdrawRequestedAt: nowSec })
    }
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) =>
        b.id === bountyID
          ? { ...b, status: 'WITHDRAW_PENDING', withdrawRequestedAt: nowSec }
          : b
      ),
    }))
  }

  const handleExecuteWithdraw = async (bountyID) => {
    if (!connected || !walletAddr) throw new Error('Connect Adena Wallet to execute withdrawal')
    const bounty = state.bounties.find((b) => b.id === bountyID)
    if (!bounty || bounty.status !== 'WITHDRAW_PENDING') {
      throw new Error('Withdrawal has not been requested')
    }
    if (bounty.owner.toLowerCase() !== walletAddr.toLowerCase()) {
      throw new Error('Only the bounty owner wallet can execute withdrawal')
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
    await executeAdenaCall({
      caller: walletAddr,
      func: 'ExecuteWithdraw',
      args: [bounty.onChainId ?? bountyID],
    })
    upsertBountyToSupabase({ ...bounty, lockedAmount: 0, status: 'CLOSED' })
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) =>
        b.id === bountyID ? { ...b, lockedAmount: 0, status: 'CLOSED' } : b
      ),
    }))
  }

  const handleCancelWithdraw = async (bountyID) => {
    if (!connected || !walletAddr) throw new Error('Connect Adena Wallet to cancel withdrawal')
    const bounty = state.bounties.find((b) => b.id === bountyID)
    if (!bounty || bounty.status !== 'WITHDRAW_PENDING') {
      throw new Error('No withdrawal countdown is pending on this bounty')
    }
    if (bounty.owner.toLowerCase() !== walletAddr.toLowerCase()) {
      throw new Error('Only the bounty owner wallet can cancel withdrawal')
    }
    if (FEATURE_FLAGS.ONCHAIN_PAUSE_ENABLED) {
      await executeAdenaCall({
        caller: walletAddr,
        func: 'CancelWithdraw',
        args: [bounty.onChainId ?? bountyID],
      })
    }
    const updated = { ...bounty, status: 'ACTIVE', withdrawRequestedAt: 0 }
    await upsertBountyToSupabase(updated)
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) => (b.id === bountyID ? updated : b)),
    }))
    showToast(`Withdrawal cancelled — "${bounty.title}" is ACTIVE again`)
  }

  const handleTopUpBounty = async (bountyID, addUgnot) => {
    if (!connected || !walletAddr) throw new Error('Connect Adena Wallet to top up escrow')
    const bounty = state.bounties.find((b) => b.id === bountyID)
    if (!bounty || bounty.status === 'CLOSED') {
      throw new Error('Cannot top up a closed bounty')
    }
    if (!Number.isFinite(addUgnot) || addUgnot <= 0) {
      throw new Error('Top-up amount must be greater than 0 GNOT')
    }
    if (!FEATURE_FLAGS.ONCHAIN_PAUSE_ENABLED) {
      throw new Error('On-chain TopUpBounty activates automatically on the Mainnet realm')
    }
    await executeAdenaCall({
      caller: walletAddr,
      func: 'TopUpBounty',
      args: [bounty.onChainId ?? bountyID],
      send: `${Math.round(addUgnot)}ugnot`,
    })
    const updated = {
      ...bounty,
      lockedAmount: bounty.lockedAmount + Math.round(addUgnot),
      initialAmount: (bounty.initialAmount || bounty.lockedAmount) + Math.round(addUgnot),
    }
    await upsertBountyToSupabase(updated)
    setState((prev) => ({
      ...prev,
      bounties: prev.bounties.map((b) => (b.id === bountyID ? updated : b)),
    }))
    showToast(`Added ${formatGNOT(addUgnot)} to "${bounty.title}" escrow!`)
  }

  // --- Derived Metrics ---

  const totalLocked = useMemo(
    () => state.bounties.reduce((acc, b) => acc + b.lockedAmount, 0),
    [state.bounties]
  )
  const totalPaidUsd = useMemo(
    () =>
      state.reports.reduce(
        (acc, r) => acc + (r.paidAmount > 0 ? (r.paidAmountUsd ?? ugnotToUsd(r.paidAmount, priceUsd)) : 0),
        0
      ),
    [state.reports, priceUsd]
  )

  const filteredBounties = useMemo(() => {
    const list = state.bounties.filter((b) => {
      if (filter === 'DEX & DeFi') return ['DEX', 'Lending', 'Staking'].includes(b.category)
      if (filter === 'DAOs & Governance') return b.category === 'DAO'
      if (filter === 'Bridges & Infra') return ['Bridge', 'Wallet', 'Infra'].includes(b.category)
      if (filter === 'Paused') return b.status === 'PAUSED'
      if (filter === 'Ended') return b.status === 'CLOSED' || b.status === 'WITHDRAW_PENDING'
      if (filter === 'Recently Paid') {
        return state.reports.some(
          (r) => r.bountyID === b.id && (r.status === 'Paid' || r.status === 'RESOLVED')
        )
      }
      return true
    })
    if (filter === 'Highest Pool') {
      return [...list].sort((a, b) => b.lockedAmount - a.lockedAmount)
    }
    if (filter === 'Newest') {
      return [...list].sort((a, b) => b.createdAt - a.createdAt)
    }
    return list
  }, [state.bounties, state.reports, filter])

  const selectedBounty = state.bounties.find((b) => b.id === selectedBountyId)
  const isLightHeader = view === 'home'

  const myEarnedUsd = connected
    ? (state.hackerEarningsUsd?.[walletAddr] ?? ugnotToUsd(state.hackerEarnings[walletAddr] || 0, priceUsd))
    : 0
  const myEscrowed = connected
    ? state.bounties.filter((b) => b.owner === walletAddr).reduce((s, b) => s + b.lockedAmount, 0)
    : 0
  const isOwner = currentProfile?.role === 'owner' || state.bounties.some((b) => b.owner === walletAddr)
  const isMediator =
    Boolean(connected && walletAddr) &&
    walletAddr.toLowerCase() === VESPAR_MEDIATOR_ADDRESS.toLowerCase()

  return (
    <div className="min-h-screen flex flex-col bg-[#060607]">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 right-5 z-[70] px-4 py-2.5 rounded-full bg-[#E8FF2A] text-black text-xs font-bold shadow-xl flex items-center gap-2 max-w-[calc(100vw-2.5rem)]">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      {/* ==================== TOP NAVIGATION BAR ==================== */}
      <header
        className={`relative z-30 w-full transition-colors ${
          isLightHeader
            ? 'bg-dot-light text-[#0A0A0C]'
            : 'bg-[#060607] text-white border-b border-white/10'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          {/* Top-Left: Logo + Bounties, Disputes, Leaderboard, Docs */}
          <div className="flex items-center gap-6 lg:gap-8">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2.5 cursor-pointer shrink-0"
            >
              <VesparLogoIcon />
              <span
                className={`font-extrabold text-sm tracking-tight ${
                  isLightHeader ? 'text-black' : 'text-white'
                }`}
              >
                Vespar
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-6 text-[13px] font-semibold">
              <button
                type="button"
                onClick={() => navigate('home')}
                className={`transition cursor-pointer ${
                  view === 'home'
                    ? isLightHeader
                      ? 'text-[#2563EB]'
                      : 'text-[#E8FF2A]'
                    : isLightHeader
                      ? 'text-zinc-600 hover:text-black'
                      : 'text-zinc-400 hover:text-white'
                }`}
              >
                Bounties
              </button>
              <button
                type="button"
                onClick={() => navigate('disclosures')}
                className={`transition cursor-pointer ${
                  view === 'disclosures'
                    ? isLightHeader
                      ? 'text-[#2563EB]'
                      : 'text-[#E8FF2A]'
                    : isLightHeader
                      ? 'text-zinc-600 hover:text-black'
                      : 'text-zinc-400 hover:text-white'
                }`}
              >
                Hacktivity
              </button>
              <button
                type="button"
                onClick={() => navigate('leaderboard')}
                className={`transition cursor-pointer ${
                  view === 'leaderboard'
                    ? isLightHeader
                      ? 'text-[#2563EB]'
                      : 'text-[#E8FF2A]'
                    : isLightHeader
                      ? 'text-zinc-600 hover:text-black'
                      : 'text-zinc-400 hover:text-white'
                }`}
              >
                Leaderboard
              </button>
              <button
                type="button"
                onClick={scrollToDocs}
                className={`transition cursor-pointer ${
                  isLightHeader ? 'text-zinc-600 hover:text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Docs
              </button>
            </nav>
          </div>

          {/* Top-Right: Single Profile Pill / Connect Wallet + Smooth Animated Dropdown */}
          <div ref={walletMenuRef} className="relative flex items-center gap-2">
            {connected ? (
              <button
                type="button"
                onClick={() => setWalletMenuOpen((v) => !v)}
                className={`pl-1.5 pr-3.5 py-1.5 rounded-full text-xs font-bold transition inline-flex items-center gap-2 shadow-sm cursor-pointer ${
                  isLightHeader
                    ? 'bg-[#0A0A0C] text-white hover:bg-zinc-800'
                    : 'bg-white text-black hover:bg-zinc-200'
                }`}
              >
                <ProfileAvatar profile={currentProfile} address={walletAddr} size="sm" />
                <span className="max-w-[110px] sm:max-w-[140px] truncate">
                  {currentProfile?.displayName || shortenAddr(walletAddr)}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-200 ${
                    walletMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setWalletMenuOpen((v) => !v)}
                className={`px-4 sm:px-5 py-2.5 rounded-full text-xs font-semibold transition inline-flex items-center gap-2 shadow-sm cursor-pointer ${
                  isLightHeader
                    ? 'bg-[#0A0A0C] text-white hover:bg-zinc-800'
                    : 'bg-white text-black hover:bg-zinc-200'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Connect Wallet</span>
              </button>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className={`md:hidden w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                isLightHeader
                  ? 'bg-black/5 hover:bg-black/10 text-black'
                  : 'bg-white/10 hover:bg-white/15 text-white'
              }`}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            {/* Animated Profile / Connect Dropdown */}
            <div
              className={`absolute right-0 top-12 w-72 rounded-2xl bg-white border border-black/10 shadow-2xl p-4 text-left text-black z-40 origin-top-right transition-all duration-200 ease-out ${
                walletMenuOpen
                  ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 scale-95 -translate-y-1.5 pointer-events-none'
              }`}
            >
              {connected ? (
                <div className="space-y-3">
                  {/* Profile Header */}
                  <div className="flex items-center gap-3 pb-3 border-b border-zinc-100">
                    <ProfileAvatar profile={currentProfile} address={walletAddr} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-black truncate">
                        {currentProfile?.displayName || shortenAddr(walletAddr)}
                      </div>
                      <div className="text-[11px] font-medium text-zinc-500 truncate">
                        {isMediator
                          ? 'Lead Mediator (Council Seat #3)'
                          : isOwner
                            ? 'Protocol Owner'
                            : 'Bug Hunter'}
                      </div>
                    </div>
                  </div>

                  {/* Wallet Address + Copy Button */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-100">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-[11px] font-mono text-zinc-700 truncate">
                        {shortenAddr(walletAddr)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyWallet}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-black/10 text-[10px] font-bold text-black hover:bg-zinc-50 transition shrink-0 cursor-pointer"
                    >
                      {copiedAddr ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>

                  {/* Mini USD Stats */}
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-zinc-50 border border-zinc-100 py-2 px-2">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Earned</div>
                      <div className="text-xs font-extrabold text-black mt-0.5">
                        {formatUSD(myEarnedUsd)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 border border-zinc-100 py-2 px-2">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Escrowed</div>
                      <div className="text-xs font-extrabold text-black mt-0.5">
                        {formatUSD(ugnotToUsd(myEscrowed, priceUsd))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setWalletMenuOpen(false)
                        setProfileModal({ open: true, isFirstTime: false })
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-black flex items-center gap-2 transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('profile')}
                      className="w-full py-2 px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-black flex items-center gap-2 transition cursor-pointer"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" /> My Bounties & Activity
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="w-full py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-600 flex items-center gap-2 transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Disconnect
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                    Connect to Gno.land
                  </div>
                  <button
                    type="button"
                    onClick={handleConnectAdena}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0A0A0C] text-white text-xs font-bold hover:bg-zinc-800 transition flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Wallet className="w-3.5 h-3.5 text-[#E8FF2A]" />
                      Adena Wallet
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      {hasAdena() ? 'Detected' : 'Extension'}
                    </span>
                  </button>
                  {!hasAdena() && (
                    <a
                      href="https://adena.app"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 w-full py-2 px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-[11px] font-semibold text-zinc-700 flex items-center justify-between transition"
                    >
                      <span>Install Adena Wallet</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {walletError && (
                    <p className="mt-2.5 text-[11px] text-red-600 leading-snug">{walletError}</p>
                  )}
                  <p className="mt-2.5 text-[10px] text-zinc-500 leading-snug">
                    Gno.land uses native <span className="font-mono">g1...</span> addresses via Adena Wallet.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div
            className={`md:hidden px-4 pb-5 pt-2 border-t ${
              isLightHeader ? 'border-black/10 bg-[#f6f6f4]' : 'border-white/10 bg-[#0A0A0D]'
            }`}
          >
            <div className="flex flex-col gap-1.5 text-sm font-semibold">
              {[
                { key: 'home', label: 'Bounties' },
                { key: 'disclosures', label: 'Hacktivity' },
                { key: 'leaderboard', label: 'Leaderboard' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={`text-left px-3 py-2.5 rounded-xl transition cursor-pointer ${
                    view === item.key
                      ? isLightHeader
                        ? 'bg-black text-white'
                        : 'bg-white text-black'
                      : isLightHeader
                        ? 'text-zinc-700 hover:bg-black/5'
                        : 'text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={scrollToDocs}
                className={`text-left px-3 py-2.5 rounded-xl transition cursor-pointer ${
                  isLightHeader ? 'text-zinc-700 hover:bg-black/5' : 'text-zinc-300 hover:bg-white/10'
                }`}
              >
                Docs
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ==================== PAGE VIEWS ==================== */}
      {view === 'home' && (
        <>
          {/* 1. HERO SECTION (LIGHT MODE) */}
          <section className="relative bg-dot-light text-[#0A0A0C] overflow-hidden">
            <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-20 sm:pt-20 sm:pb-24 md:pt-24 md:pb-28 text-center">
              <HeroFloatingBadges />

              <div className="relative z-10 max-w-xl mx-auto">
                <h1 className="text-4xl sm:text-5xl md:text-[58px] font-extrabold tracking-[-0.035em] leading-[1.06] text-[#0A0A0C]">
                  Trustless Bug
                  <br />
                  Hunter Escrow
                </h1>

                <p className="mt-4 sm:mt-5 text-sm md:text-[15px] text-zinc-500 max-w-md mx-auto leading-relaxed">
                  On-chain security escrow for Gno.land protocols. Disclose vulnerabilities privately, get paid on time, and stay protected against rugs.
                </p>

                <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => document.getElementById('bounties')?.scrollIntoView({ behavior: 'smooth' })}
                    className="px-7 py-3 rounded-full bg-[#0A0A0C] text-white text-xs font-bold tracking-wide hover:bg-zinc-800 hover:scale-[1.02] transition shadow-md cursor-pointer"
                  >
                    View Bounties
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('leaderboard')}
                    className="px-5 py-3 rounded-full bg-white/90 border border-black/12 text-black text-xs font-semibold hover:bg-white transition cursor-pointer"
                  >
                    View Leaderboard
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 2. ACTIVE BOUNTIES SECTION (DARK MODE — LANDSCAPE CARDS WITH $ USD VALUES) */}
          <section id="bounties" className="bg-dot-dark text-white py-14 md:py-18 px-4 sm:px-6 border-t border-white/10">
            <div className="max-w-6xl mx-auto">
              {/* Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div className="flex flex-wrap items-center gap-3.5">
                  <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                    Active Bounties
                  </h2>

                  <div ref={filterMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setFilterMenuOpen((v) => !v)}
                      className="inline-flex items-center gap-2 bg-white text-black text-xs font-bold pl-4 pr-3 py-1.5 rounded-full cursor-pointer shadow-sm hover:bg-zinc-100 transition"
                    >
                      <span>{filter === 'All' ? 'All Bounties' : filter}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-black transition-transform duration-200 ${
                          filterMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      className={`absolute left-0 top-10 w-52 rounded-2xl bg-[#111115] border border-white/15 shadow-2xl p-1.5 z-30 origin-top-left transition-all duration-150 ease-out ${
                        filterMenuOpen
                          ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                          : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
                      }`}
                    >
                      {[
                        { value: 'All', label: 'All Bounties' },
                        { value: 'Highest Pool', label: 'Highest Pool' },
                        { value: 'Newest', label: 'Newest' },
                        { value: 'DEX & DeFi', label: 'DEX & DeFi' },
                        { value: 'DAOs & Governance', label: 'DAOs & Governance' },
                        { value: 'Bridges & Infra', label: 'Bridges & Infra' },
                        { value: 'Recently Paid', label: 'Recently Paid' },
                        { value: 'Paused', label: 'Paused Programs' },
                        { value: 'Ended', label: 'Ended / Wind-down' },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setFilter(opt.value)
                            setFilterMenuOpen(false)
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                            filter === opt.value
                              ? 'bg-white text-black'
                              : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {filter === opt.value && <Check className="w-3.5 h-3.5" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <div className="px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-300">
                    Locked: <strong className="text-[#E8FF2A]">{formatUSD(ugnotToUsd(totalLocked, priceUsd))}</strong>
                    <span className="text-zinc-500 ml-1.5 font-mono text-[10px]">({formatGNOT(totalLocked)})</span>
                  </div>
                  <div className="px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-300">
                    Paid Out: <strong className="text-emerald-400">{formatUSD(totalPaidUsd)}</strong>
                  </div>
                </div>
              </div>

              {/* 3-Column Sleek Landscape Card Grid */}
              {filteredBounties.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center space-y-3">
                  <div className="text-base font-bold text-white">
                    {state.bounties.length === 0
                      ? 'No live bounties launched yet'
                      : `No bounties match "${filter}"`}
                  </div>
                  <p className="text-xs text-zinc-400 max-w-md mx-auto">
                    {state.bounties.length === 0
                      ? 'Be the first Gno.land protocol to lock a verified $500+ GNOT security escrow.'
                      : 'Try switching back to All Bounties to explore open programs.'}
                  </p>
                  <div className="pt-1 flex items-center justify-center gap-2">
                    {filter !== 'All' && (
                      <button
                        type="button"
                        onClick={() => setFilter('All')}
                        className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 transition cursor-pointer"
                      >
                        Show All Bounties
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCreateModal({ open: true, isProtocolApplication: !isOwner })}
                      className="px-4 py-2 rounded-full bg-[#E8FF2A] text-black text-xs font-extrabold hover:bg-[#d7ee1a] transition cursor-pointer"
                    >
                      Launch a Bounty
                    </button>
                  </div>
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredBounties.map((bounty) => {
                  const bReports = state.reports.filter((r) => r.bountyID === bounty.id)
                  const hasOpenDispute = bReports.some((r) => state.disputes[r.id]?.status === 'OPEN')
                  const hasResolvedDispute = bReports.some((r) => state.disputes[r.id]?.status === 'RESOLVED')

                  return (
                    <article
                      key={bounty.id}
                      onClick={() => openBountyPage(bounty.id)}
                      className="group rounded-[20px] bg-[#0B0B0D] border border-white/14 p-2.5 hover:border-white/35 hover:-translate-y-1 transition duration-200 cursor-pointer shadow-xl flex flex-col"
                    >
                      <BountyCardVisual
                        theme={bounty.theme}
                        category={bounty.category}
                        logoUrl={bounty.logoUrl}
                      />

                      <div className="pt-3.5 pb-2 px-2 flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[15px] font-bold text-white tracking-tight leading-snug group-hover:text-[#E8FF2A] transition line-clamp-1">
                            {bounty.title}
                          </h3>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              bounty.status === 'ACTIVE'
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                                : bounty.status === 'PAUSED'
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                                  : bounty.status === 'WITHDRAW_PENDING'
                                    ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                                    : 'bg-zinc-600/20 text-zinc-400 border border-zinc-600/30'
                            }`}
                          >
                            {bounty.status === 'CLOSED'
                              ? 'ENDED'
                              : bounty.status === 'WITHDRAW_PENDING'
                                ? 'ENDING'
                                : bounty.status}
                          </span>
                        </div>

                        <div className="flex items-end justify-between gap-2 pt-2.5 border-t border-white/10">
                          <div>
                            <div className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">
                              Bounty Pool
                            </div>
                            <div className="flex items-baseline gap-2 mt-0.5">
                              <span className="text-xl font-extrabold tracking-tight text-[#E8FF2A] leading-none">
                                {formatUSD(ugnotToUsd(bounty.lockedAmount, priceUsd))}
                              </span>
                              <span className="text-[11px] font-mono text-zinc-400">
                                ({formatGNOT(bounty.lockedAmount)})
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            {hasOpenDispute && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-red-500/15 text-red-300">
                                Disputed
                              </span>
                            )}
                            {!hasOpenDispute && hasResolvedDispute && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-purple-500/15 text-purple-300">
                                Resolved
                              </span>
                            )}
                            <span className="text-[11px] text-zinc-400">
                              {bReports.length} report{bReports.length === 1 ? '' : 's'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
              )}
            </div>
          </section>

          {/* 3. ON-PAGE DOCUMENTATION SECTION (scroll target for "Docs") */}
          <section id="docs" className="bg-[#060607] text-white py-16 px-4 sm:px-6 border-t border-white/10">
            <div className="max-w-6xl mx-auto">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#E8FF2A]">
                    Protocol Documentation
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1">
                    How Vespar Protects Both Sides
                  </h2>
                </div>
                <a
                  href={GNOWEB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/12 border border-white/12 text-xs font-semibold text-zinc-200 transition self-start sm:self-auto"
                >
                  {onyxLive && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                  Inspect on {NETWORK_NAME} ({REALM_PATH.split('/').slice(-1)[0]}) <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    step: '01',
                    title: '7-Day Anti-Rug Escrow',
                    icon: Lock,
                    accent: 'text-[#E8FF2A]',
                    body: 'Protocols lock at least $500 in native GNOT inside r/vespar (2.5% flat platform fee). Withdrawals require a 7-day countdown and freeze automatically if any dispute is open.',
                  },
                  {
                    step: '02',
                    title: 'Private SHA-256 Proof',
                    icon: Hash,
                    accent: 'text-cyan-300',
                    body: 'Researchers hash sha256(reportText + salt) locally in the browser and anchor an immutable timestamped commitment on-chain via SubmitHash without exposing the vulnerability.',
                  },
                  {
                    step: '03',
                    title: 'Honest Instant Payout',
                    icon: ShieldCheck,
                    accent: 'text-emerald-400',
                    body: 'When a protocol verifies the finding, ApproveAndPay releases GNOT straight from escrow to the researcher and increments the protocol’s on-chain Paid On Time score.',
                  },
                  {
                    step: '04',
                    title: '2-of-3 Judge Arbitration',
                    icon: Gavel,
                    accent: 'text-purple-300',
                    body: 'If ghosted, the researcher calls RevealAndDispute with their preimage. The realm verifies the SHA-256 hash and 2-of-3 approving judge votes automatically pay out from escrow.',
                  },
                ].map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.step}
                      className="rounded-2xl bg-[#0C0C0F] border border-white/10 p-5 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono font-bold text-zinc-500">{item.step}</span>
                        <Icon className={`w-4 h-4 ${item.accent}`} />
                      </div>
                      <h3 className="text-sm font-bold text-white">{item.title}</h3>
                      <p className="text-xs text-zinc-400 leading-relaxed">{item.body}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        </>
      )}

      {view === 'leaderboard' && (
        <LeaderboardView
          state={state}
          gnotPrice={gnotPrice}
          connected={connected}
          walletAddr={walletAddr}
          walletError={walletError}
          profileVersion={profileVersion}
          onConnectAdena={handleConnectAdena}
          onTogglePrivacy={handleToggleLeaderboardPrivacy}
          onBack={() => navigate('home')}
          onSelectBounty={openBountyPage}
          onSelectProfile={openPublicProfile}
        />
      )}

      {view === 'public-profile' && selectedProfileAddr && (
        <PublicProfileView
          address={selectedProfileAddr}
          state={state}
          gnotPrice={gnotPrice}
          profileVersion={profileVersion}
          onBack={() => navigate('leaderboard')}
          onSelectBounty={openBountyPage}
        />
      )}

      {view === 'disclosures' && (
        <ActivityView
          state={state}
          gnotPrice={gnotPrice}
          connected={connected}
          walletAddr={walletAddr}
          profileVersion={profileVersion}
          onToggleHacktivityPrivacy={handleToggleHacktivityPrivacy}
          onBack={() => navigate('home')}
          onSelectBounty={openBountyPage}
          onSelectProfile={openPublicProfile}
        />
      )}

      {view === 'bounty' && selectedBounty && (
        <BountyDetailModal
          bounty={selectedBounty}
          reports={state.reports.filter((r) => r.bountyID === selectedBounty.id)}
          allReports={state.reports}
          disputes={state.disputes}
          ownerPaidCount={state.ownerPaidOnTime[selectedBounty.owner] || 0}
          connected={connected}
          walletAddr={activeCallerAddr}
          currentProfile={currentProfile}
          gnotPrice={gnotPrice}
          onClose={() => navigate('home')}
          onOpenEditProfile={() => setProfileModal({ open: true, isFirstTime: false })}
          onConnectPrompt={handleConnectAdena}
          onSelectProfile={openPublicProfile}
          onSubmitHash={handleSubmitHash}
          onApproveAndPay={handleApproveAndPay}
          onRevealAndDispute={handleRevealAndDispute}
          onJudgeVote={handleJudgeVote}
          onPauseBounty={handlePauseBounty}
          onResumeBounty={handleResumeBounty}
          onRequestWithdraw={handleRequestWithdraw}
          onCancelWithdraw={handleCancelWithdraw}
          onExecuteWithdraw={handleExecuteWithdraw}
          onTopUpBounty={handleTopUpBounty}
          onOpenMediationChat={({ bountyId, reportId }) =>
            setSupportTrigger({ open: true, mode: 'mediation', bountyId, reportId })
          }
        />
      )}

      {view === 'profile' && (
        <ProfilePage
          connected={connected}
          walletAddr={walletAddr}
          walletError={walletError}
          profileVersion={profileVersion}
          gnotPrice={gnotPrice}
          state={state}
          onBack={() => navigate('home')}
          onConnectAdena={handleConnectAdena}
          onDisconnect={handleDisconnect}
          onSelectBounty={openBountyPage}
          onOpenCreateBounty={() => setCreateModal({ open: true, isProtocolApplication: false })}
          onApplyProtocolOwner={openProtocolOwnerApplication}
          onOpenEditProfile={() => setProfileModal({ open: true, isFirstTime: false })}
        />
      )}

      {/* ==================== CLEAN DARK FOOTER ==================== */}
      <Footer
        onNavigate={navigate}
        onOpenDocs={scrollToDocs}
        onOpenCreate={() => setCreateModal({ open: true, isProtocolApplication: !isOwner })}
      />

      {/* ==================== MODALS ==================== */}
      {profileModal.open && (connected || pendingAuth) && (
        <ProfileSetupModal
          isFirstTime={profileModal.isFirstTime}
          address={pendingAuth?.addr || walletAddr}
          initialProfile={pendingAuth ? null : currentProfile}
          validPaidCount={
            computeSubmissionSlots(pendingAuth?.addr || walletAddr, state.reports).validPaid
          }
          onSave={handleSaveProfileModal}
          onClose={handleCloseProfileModal}
          onApplyProtocolOwner={openProtocolOwnerApplication}
        />
      )}

      {createModal.open && (
        <CreateBountyModal
          isProtocolApplication={createModal.isProtocolApplication}
          gnotPrice={gnotPrice}
          onClose={() => {
            if (!connected && pendingAuth) setPendingAuth(null)
            setCreateModal({ open: false, isProtocolApplication: false })
          }}
          onCreate={handleCreateBounty}
        />
      )}

      {/* ==================== FLOATING AI SUPPORT & MEDIATOR DESK ==================== */}
      <SupportWidget
        connected={connected}
        walletAddr={walletAddr}
        currentProfile={currentProfile}
        state={state}
        gnotPrice={gnotPrice}
        currentView={view}
        selectedBounty={selectedBounty}
        externalTrigger={supportTrigger}
        onClearExternalTrigger={() => setSupportTrigger(null)}
        onConnectAdena={handleConnectAdena}
        onJudgeVote={handleJudgeVote}
        onShowToast={showToast}
      />
    </div>
  )
}
