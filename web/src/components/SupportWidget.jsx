import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Gavel,
  Headphones,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import {
  UGNOT_PER_GNOT,
  VESPAR_MEDIATOR_ADDRESS,
  formatGNOT,
  formatUSD,
  loadProfileMeta,
  shortenAddr,
  ugnotToUsd,
} from '../lib/vesparClient'
import {
  askVesparSupportAI,
  createSupportTicket,
  fetchSupportTickets,
  fetchTicketMessages,
  findMediationTicketForReport,
  isSupabaseConfigured,
  sendSupportMessage,
  updateSupportTicketStatus,
} from '../lib/supabase'

const STARTER_PROMPTS = [
  'How do bug payouts & escrow work?',
  'Why do I need Adena Wallet?',
  'What is the $500 protocol lock?',
  'How does 3-way dispute mediation work?',
]

const INITIAL_AI_MESSAGES = [
  {
    role: 'assistant',
    content:
      "Hey! I'm Vespar AI. Ask me anything about launching a $500+ GNOT bounty, private bug reports, Adena Wallet, Hacktivity, or disputes. If you ever need a real person, hit **Request Human Review** below.",
  },
]

function renderFormattedText(text = '') {
  const tokens = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-black/50 border border-white/10 font-mono text-[11px] text-[#E8FF2A]"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>
  })
}

function formatRoleBadge(role) {
  switch (role) {
    case 'mediator':
      return {
        label: 'Vespar Mediator',
        cls: 'bg-[#E8FF2A]/20 text-[#E8FF2A] border border-[#E8FF2A]/40',
        bubble: 'bg-[#E8FF2A]/12 border-[#E8FF2A]/30 text-white',
      }
    case 'protocol':
      return {
        label: 'Protocol',
        cls: 'bg-purple-500/20 text-purple-200 border border-purple-400/35',
        bubble: 'bg-purple-500/10 border-purple-500/25 text-zinc-100',
      }
    case 'hunter':
      return {
        label: 'Bug Hunter',
        cls: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35',
        bubble: 'bg-cyan-500/10 border-cyan-500/25 text-zinc-100',
      }
    case 'system':
      return {
        label: 'On-Chain Event',
        cls: 'bg-zinc-700/60 text-zinc-300 border border-white/10',
        bubble: 'bg-white/[0.04] border-white/10 text-zinc-300 italic',
      }
    default:
      return {
        label: 'User',
        cls: 'bg-white/10 text-zinc-200 border border-white/15',
        bubble: 'bg-white/[0.07] border-white/12 text-white',
      }
  }
}

function displayNameFor(addr) {
  if (!addr) return 'Guest'
  if (addr.toLowerCase() === VESPAR_MEDIATOR_ADDRESS.toLowerCase()) {
    return 'Vespar Mediator'
  }
  const meta = loadProfileMeta(addr)
  if (meta?.displayName && !meta.displayName.startsWith('Hunter ')) {
    return meta.displayName
  }
  return shortenAddr(addr)
}

export function SupportWidget({
  connected = false,
  walletAddr = '',
  currentProfile = null,
  state,
  gnotPrice = null,
  currentView = 'home',
  selectedBounty = null,
  externalTrigger = null, // { open: true, ticketId?: number, mode?: 'mediation' | 'human', bountyId?: number, reportId?: number }
  onClearExternalTrigger,
  onConnectAdena,
  onJudgeVote,
  onShowToast,
}) {
  const isMediator =
    Boolean(connected && walletAddr) &&
    walletAddr.toLowerCase() === VESPAR_MEDIATOR_ADDRESS.toLowerCase()

  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('ai') // 'ai' | 'tickets' | 'mediator'
  const [ticketFilter, setTicketFilter] = useState('ALL') // 'ALL' | 'OPEN' | 'MEDIATION' | 'SUPPORT'

  // AI chat state
  const [aiMessages, setAiMessages] = useState(INITIAL_AI_MESSAGES)
  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [escalateBanner, setEscalateBanner] = useState(false)

  // Escalation / new ticket composer
  const [showEscalateForm, setShowEscalateForm] = useState(false)
  const [escalateType, setEscalateType] = useState('human_support') // 'human_support' | 'mediation'
  const [escalateSubject, setEscalateSubject] = useState('')
  const [escalateBody, setEscalateBody] = useState('')
  const [escalateBountyId, setEscalateBountyId] = useState('')
  const [escalateReportId, setEscalateReportId] = useState('')
  const [escalating, setEscalating] = useState(false)
  const [escalateError, setEscalateError] = useState('')

  // Persistent tickets & live thread state
  const [tickets, setTickets] = useState([])
  const [loadingTickets, setLoadingTickets] = useState(false)
  const [activeTicketId, setActiveTicketId] = useState(null)
  const [threadMessages, setThreadMessages] = useState([])
  const [loadingThread, setLoadingThread] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const [threadError, setThreadError] = useState('')

  // Mediator inline on-chain ruling controls
  const [rulingGnot, setRulingGnot] = useState('15')
  const [rulingBusy, setRulingBusy] = useState(false)

  const aiScrollRef = useRef(null)
  const threadScrollRef = useRef(null)
  const priceUsd = gnotPrice?.priceUsd || 1.0

  // Switch default tab to Mediator Desk when mediator wallet signs in
  useEffect(() => {
    if (isMediator) {
      setActiveTab('mediator')
    } else if (activeTab === 'mediator') {
      setActiveTab('ai')
    }
  }, [isMediator])

  const loadTickets = useCallback(async () => {
    if (!isSupabaseConfigured()) return
    if (!isMediator && (!connected || !walletAddr)) {
      setTickets([])
      return
    }
    setLoadingTickets(true)
    try {
      const list = await fetchSupportTickets(walletAddr, isMediator)
      setTickets(list)
    } finally {
      setLoadingTickets(false)
    }
  }, [walletAddr, connected, isMediator])

  const loadMessages = useCallback(async (ticketId) => {
    if (!ticketId) return
    const msgs = await fetchTicketMessages(ticketId)
    setThreadMessages(msgs)
  }, [])

  // Fetch tickets on mount / wallet change (so Mediator gets live badge count even while collapsed!)
  useEffect(() => {
    loadTickets()
    const id = setInterval(loadTickets, isMediator ? 12000 : 20000)
    return () => clearInterval(id)
  }, [loadTickets, isMediator])

  // Poll active ticket messages every 4 seconds while open
  useEffect(() => {
    if (!open || !activeTicketId) return
    setLoadingThread(true)
    loadMessages(activeTicketId).finally(() => setLoadingThread(false))
    const id = setInterval(() => loadMessages(activeTicketId), 4000)
    return () => clearInterval(id)
  }, [open, activeTicketId, loadMessages])

  // Auto-scroll chat panes
  useEffect(() => {
    if (aiScrollRef.current) {
      aiScrollRef.current.scrollTop = aiScrollRef.current.scrollHeight
    }
  }, [aiMessages, aiLoading, open])

  useEffect(() => {
    if (threadScrollRef.current) {
      threadScrollRef.current.scrollTop = threadScrollRef.current.scrollHeight
    }
  }, [threadMessages, activeTicketId])

  // Handle programmatic opens (e.g., from BountyDetailModal "Open 3-Way Mediation Chat" or after RevealAndDispute)
  useEffect(() => {
    if (!externalTrigger?.open) return
    let alive = true
    const run = async () => {
      setOpen(true)
      setShowEscalateForm(false)
      if (externalTrigger.ticketId) {
        setActiveTab(isMediator ? 'mediator' : 'tickets')
        await loadTickets()
        if (alive) setActiveTicketId(externalTrigger.ticketId)
      } else if (externalTrigger.mode === 'mediation' && externalTrigger.reportId) {
        const existing = await findMediationTicketForReport(externalTrigger.reportId)
        if (existing && alive) {
          setActiveTab(isMediator ? 'mediator' : 'tickets')
          await loadTickets()
          setActiveTicketId(existing.id)
        } else if (alive) {
          setActiveTab('ai')
          setShowEscalateForm(true)
          setEscalateType('mediation')
          setEscalateBountyId(String(externalTrigger.bountyId || ''))
          setEscalateReportId(String(externalTrigger.reportId || ''))
          const b = state?.bounties?.find((x) => x.id === Number(externalTrigger.bountyId))
          setEscalateSubject(
            `Mediation: Report #${externalTrigger.reportId} on ${b?.title || `Bounty #${externalTrigger.bountyId}`}`
          )
        }
      } else if (externalTrigger.mode === 'mediation') {
        setActiveTab('ai')
        setShowEscalateForm(true)
        setEscalateType('mediation')
        if (externalTrigger.bountyId) setEscalateBountyId(String(externalTrigger.bountyId))
      }
      onClearExternalTrigger?.()
    }
    run()
    return () => {
      alive = false
    }
  }, [externalTrigger, isMediator, loadTickets, onClearExternalTrigger, state?.bounties])

  const openTicketCount = useMemo(
    () => tickets.filter((t) => t.status === 'OPEN').length,
    [tickets]
  )

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (ticketFilter === 'OPEN') return t.status === 'OPEN'
      if (ticketFilter === 'MEDIATION') return t.type === 'mediation'
      if (ticketFilter === 'SUPPORT') return t.type === 'human_support'
      return true
    })
  }, [tickets, ticketFilter])

  const activeTicket = useMemo(
    () => tickets.find((t) => Number(t.id) === Number(activeTicketId)) || null,
    [tickets, activeTicketId]
  )

  // Reports eligible for 3-way mediation picker
  const selectableBounties = state?.bounties || []
  const reportsForSelectedBounty = useMemo(() => {
    const bid = Number(escalateBountyId)
    if (!bid) return []
    return (state?.reports || []).filter((r) => r.bountyID === bid)
  }, [state?.reports, escalateBountyId])

  const sendAiMessage = async (textOverride) => {
    const content = (textOverride ?? aiInput).trim()
    if (!content || aiLoading) return
    const nextHistory = [...aiMessages, { role: 'user', content }]
    setAiMessages(nextHistory)
    setAiInput('')
    setAiLoading(true)
    try {
      const data = await askVesparSupportAI(nextHistory, {
        walletAddr: connected ? walletAddr : '',
        view: currentView,
        bountyTitle: selectedBounty?.title || '',
        bountyCount: state?.bounties?.length || 0,
      })
      setAiMessages((prev) => [...prev, { role: 'assistant', content: data.reply }])
      if (data.escalateSuggested) setEscalateBanner(true)
    } catch (err) {
      setAiMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err?.message ||
            'Support AI could not respond right now. Click "Request Human Review" below to talk directly with the Vespar Mediator.',
        },
      ])
      setEscalateBanner(true)
    } finally {
      setAiLoading(false)
    }
  }

  const openHumanReviewForm = () => {
    const lastUserMsg = [...aiMessages].reverse().find((m) => m.role === 'user')?.content || ''
    setEscalateType('human_support')
    setEscalateSubject(lastUserMsg ? lastUserMsg.slice(0, 72) : '')
    setEscalateBody(lastUserMsg || '')
    setEscalateBountyId(selectedBounty ? String(selectedBounty.id) : '')
    setEscalateReportId('')
    setEscalateError('')
    setShowEscalateForm(true)
  }

  const handleCreateTicket = async (e) => {
    e.preventDefault()
    setEscalateError('')
    if (!connected || !walletAddr) {
      setEscalateError('Connect your Adena Wallet first so the Mediator can reply to your account.')
      return
    }
    if (!escalateSubject.trim() || !escalateBody.trim()) {
      setEscalateError('Please enter both a short subject and details of your issue.')
      return
    }

    let hunterAddress = walletAddr
    let protocolAddress = ''
    let bountyId = null
    let reportId = null
    let senderRole = 'user'

    if (escalateType === 'mediation') {
      const bounty = selectableBounties.find((b) => b.id === Number(escalateBountyId))
      if (!bounty) {
        setEscalateError('Select the bounty involved in this 3-way mediation.')
        return
      }
      bountyId = bounty.id
      protocolAddress = bounty.owner
      const rep = (state?.reports || []).find((r) => r.id === Number(escalateReportId))
      if (rep) {
        reportId = rep.id
        hunterAddress = rep.hacker
      } else if (walletAddr.toLowerCase() === bounty.owner.toLowerCase()) {
        hunterAddress = ''
      }
      senderRole =
        walletAddr.toLowerCase() === bounty.owner.toLowerCase() ? 'protocol' : 'hunter'
    } else {
      senderRole = currentProfile?.role === 'owner' ? 'protocol' : 'hunter'
    }

    setEscalating(true)
    try {
      const ticket = await createSupportTicket({
        type: escalateType,
        subject: escalateSubject.trim(),
        createdBy: walletAddr,
        hunterAddress,
        protocolAddress,
        bountyId,
        reportId,
        initialMessage: escalateBody.trim(),
        senderRole,
        senderName: currentProfile?.displayName || shortenAddr(walletAddr),
      })
      setShowEscalateForm(false)
      setEscalateBanner(false)
      await loadTickets()
      setActiveTab(isMediator ? 'mediator' : 'tickets')
      setActiveTicketId(ticket.id)
      onShowToast?.(
        escalateType === 'mediation'
          ? `3-Way Mediation Room #${ticket.id} opened with the Vespar Mediator`
          : `Ticket #${ticket.id} sent to the Vespar Mediator`
      )
    } catch (err) {
      setEscalateError(err?.message || 'Could not submit request')
    } finally {
      setEscalating(false)
    }
  }

  const handleSendThreadMessage = async (e) => {
    e.preventDefault()
    if (!activeTicket || !replyText.trim() || sendingReply) return
    setThreadError('')
    let senderRole = 'user'
    if (isMediator) {
      senderRole = 'mediator'
    } else if (
      activeTicket.protocol_address &&
      walletAddr.toLowerCase() === activeTicket.protocol_address.toLowerCase()
    ) {
      senderRole = 'protocol'
    } else if (
      activeTicket.hunter_address &&
      walletAddr.toLowerCase() === activeTicket.hunter_address.toLowerCase()
    ) {
      senderRole = 'hunter'
    } else if (currentProfile?.role === 'owner') {
      senderRole = 'protocol'
    } else {
      senderRole = 'hunter'
    }

    setSendingReply(true)
    try {
      await sendSupportMessage(activeTicket.id, {
        senderAddress: walletAddr || 'guest',
        senderRole,
        senderName: isMediator
          ? 'Vespar Mediator'
          : currentProfile?.displayName || shortenAddr(walletAddr),
        body: replyText.trim(),
      })
      setReplyText('')
      await loadMessages(activeTicket.id)
      loadTickets()
    } catch (err) {
      setThreadError(err?.message || 'Failed to send reply')
    } finally {
      setSendingReply(false)
    }
  }

  const handleToggleTicketStatus = async () => {
    if (!activeTicket) return
    const nextStatus = activeTicket.status === 'OPEN' ? 'RESOLVED' : 'OPEN'
    try {
      await updateSupportTicketStatus(activeTicket.id, nextStatus)
      await sendSupportMessage(activeTicket.id, {
        senderAddress: walletAddr,
        senderRole: 'system',
        senderName: 'Vespar Desk',
        body:
          nextStatus === 'RESOLVED'
            ? 'Ticket marked RESOLVED by Vespar Mediator.'
            : 'Ticket reopened by Vespar Mediator.',
      })
      await Promise.all([loadTickets(), loadMessages(activeTicket.id)])
      onShowToast?.(`Ticket #${activeTicket.id} marked ${nextStatus}`)
    } catch (err) {
      setThreadError(err?.message || 'Could not update status')
    }
  }

  const handleMediatorOnChainRuling = async (approve) => {
    if (!activeTicket || !activeTicket.report_id || !onJudgeVote) return
    setThreadError('')
    const parsedGnot = parseFloat(rulingGnot)
    if (approve && (!Number.isFinite(parsedGnot) || parsedGnot <= 0)) {
      setThreadError('Enter a valid positive GNOT payout amount for the hunter.')
      return
    }
    setRulingBusy(true)
    try {
      const ugnot = approve ? Math.round(parsedGnot * UGNOT_PER_GNOT) : 0
      await onJudgeVote(Number(activeTicket.report_id), approve, ugnot)
      await sendSupportMessage(activeTicket.id, {
        senderAddress: walletAddr,
        senderRole: 'mediator',
        senderName: 'Vespar Mediator (Seat #3)',
        body: approve
          ? `On-chain JudgeVote cast: APPROVE payout of ${parsedGnot} GNOT (${formatUSD(parsedGnot * priceUsd)}) to hunter for Report #${activeTicket.report_id}.`
          : `On-chain JudgeVote cast: RULE FOR PROTOCOL (reject dispute) on Report #${activeTicket.report_id}.`,
      })
      await Promise.all([loadMessages(activeTicket.id), loadTickets()])
      onShowToast?.(
        approve
          ? `Mediator on-chain vote recorded: Approve ${parsedGnot} GNOT`
          : 'Mediator on-chain vote recorded: Ruled for Protocol'
      )
    } catch (err) {
      setThreadError(err?.message || 'On-chain JudgeVote failed')
    } finally {
      setRulingBusy(false)
    }
  }

  const linkedDispute = activeTicket?.report_id ? state?.disputes?.[activeTicket.report_id] : null
  const linkedBounty = activeTicket?.bounty_id
    ? state?.bounties?.find((b) => b.id === Number(activeTicket.bounty_id))
    : null

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col items-end">
      {/* Expanded Chat / Support / Mediator Panel */}
      {open && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[400px] h-[560px] max-h-[82vh] rounded-3xl bg-[#0B0B0E] border border-white/15 shadow-2xl flex flex-col overflow-hidden text-white">
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#101014] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isMediator
                    ? 'bg-[#E8FF2A] text-black'
                    : 'bg-white/10 text-[#E8FF2A] border border-white/15'
                }`}
              >
                {isMediator ? <Gavel className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold tracking-tight text-white flex items-center gap-1.5">
                  <span className="truncate">
                    {isMediator ? 'Vespar Mediator Desk' : 'Vespar Support'}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                </div>
                <div className="text-[10px] text-zinc-400 truncate">
                  {isMediator
                    ? 'Council Seat #3 · All 2-Way & 3-Way Cases'
                    : 'AI Assistant + Human Mediator Escalation'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support widget"
              className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="px-3 py-2 bg-[#0D0D11] border-b border-white/10 flex items-center gap-1.5 shrink-0">
            {isMediator ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('mediator')
                    setShowEscalateForm(false)
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold transition inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'mediator'
                      ? 'bg-[#E8FF2A] text-black'
                      : 'bg-white/[0.04] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Inbox</span>
                  {openTicketCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${
                        activeTab === 'mediator'
                          ? 'bg-black text-[#E8FF2A]'
                          : 'bg-[#E8FF2A] text-black'
                      }`}
                    >
                      {openTicketCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('ai')
                    setActiveTicketId(null)
                    setShowEscalateForm(false)
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold transition inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'ai'
                      ? 'bg-white text-black'
                      : 'bg-white/[0.04] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Vespar AI</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('ai')
                    setActiveTicketId(null)
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold transition inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'ai'
                      ? 'bg-white text-black'
                      : 'bg-white/[0.04] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Vespar AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('tickets')
                    setShowEscalateForm(false)
                    loadTickets()
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold transition inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'tickets'
                      ? 'bg-white text-black'
                      : 'bg-white/[0.04] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>My Cases</span>
                  {openTicketCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${
                        activeTab === 'tickets'
                          ? 'bg-black text-[#E8FF2A]'
                          : 'bg-[#E8FF2A] text-black'
                      }`}
                    >
                      {openTicketCount}
                    </span>
                  )}
                </button>
              </>
            )}
          </div>

          {/* ==================== BODY CONTENT ==================== */}

          {/* 1. AI ASSISTANT TAB (or Human Escalation Form) */}
          {activeTab === 'ai' && !showEscalateForm && (
            <>
              <div
                ref={aiScrollRef}
                className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3"
              >
                {aiMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-[#E8FF2A] text-black font-medium rounded-br-md'
                          : 'bg-white/[0.06] border border-white/10 text-zinc-200 rounded-bl-md'
                      }`}
                    >
                      {msg.role === 'assistant' ? renderFormattedText(msg.content) : msg.content}
                    </div>
                  </div>
                ))}

                {aiLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md bg-white/[0.06] border border-white/10 px-3.5 py-2.5 text-xs text-zinc-400 inline-flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E8FF2A]" />
                      Thinking...
                    </div>
                  </div>
                )}

                {aiMessages.length <= 2 && !aiLoading && (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendAiMessage(q)}
                        className="text-left px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[11px] text-zinc-300 hover:text-white transition cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {escalateBanner && !isMediator && (
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3 flex items-center justify-between gap-2">
                    <div className="text-[11px] text-amber-200 leading-snug">
                      Need the human mediator to step in or resolve a dispute?
                    </div>
                    <button
                      type="button"
                      onClick={openHumanReviewForm}
                      className="px-3 py-1.5 rounded-full bg-[#E8FF2A] text-black text-[10px] font-extrabold hover:bg-[#d7ee1a] transition shrink-0 cursor-pointer"
                    >
                      Human Review
                    </button>
                  </div>
                )}
              </div>

              {/* Escalation strip + Input */}
              <div className="px-3 py-2.5 bg-[#0F0F13] border-t border-white/10 space-y-2 shrink-0">
                {!isMediator && (
                  <button
                    type="button"
                    onClick={openHumanReviewForm}
                    className="w-full py-1.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-[#E8FF2A] transition flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#E8FF2A]" />
                      Request Human Review / Open Mediation
                    </span>
                    <span className="text-[10px] text-zinc-500">2-way or 3-way →</span>
                  </button>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    sendAiMessage()
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask anything about Vespar..."
                    className="flex-1 h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading || !aiInput.trim()}
                    className="w-9 h-9 rounded-xl bg-[#E8FF2A] text-black flex items-center justify-center hover:bg-[#d7ee1a] disabled:opacity-40 transition cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </>
          )}

          {/* 1B. HUMAN REVIEW / 3-WAY MEDIATION REQUEST FORM */}
          {activeTab === 'ai' && showEscalateForm && (
            <form
              onSubmit={handleCreateTicket}
              className="flex-1 overflow-y-auto p-4 space-y-3.5"
            >
              <button
                type="button"
                onClick={() => setShowEscalateForm(false)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" /> Back to Vespar AI
              </button>

              <div>
                <h3 className="text-sm font-extrabold text-white">Request Human Review</h3>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                  Messages go directly to the Vespar Lead Mediator&apos;s inbox. Choose 2-way support or a 3-way bounty dispute room.
                </p>
              </div>

              {!connected && (
                <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-amber-200">
                    Connect Adena Wallet to attach your verified address.
                  </span>
                  <button
                    type="button"
                    onClick={onConnectAdena}
                    className="px-3 py-1.5 rounded-full bg-white text-black text-[10px] font-extrabold hover:bg-[#E8FF2A] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Wallet className="w-3 h-3" /> Connect
                  </button>
                </div>
              )}

              {/* Channel Type Switch */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEscalateType('human_support')}
                  className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                    escalateType === 'human_support'
                      ? 'bg-white text-black border-white'
                      : 'bg-white/[0.04] text-zinc-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="text-[11px] font-extrabold flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5" /> 2-Way Support
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      escalateType === 'human_support' ? 'text-zinc-600' : 'text-zinc-500'
                    }`}
                  >
                    You ↔ Mediator
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setEscalateType('mediation')}
                  className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                    escalateType === 'mediation'
                      ? 'bg-[#E8FF2A] text-black border-[#E8FF2A]'
                      : 'bg-white/[0.04] text-zinc-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="text-[11px] font-extrabold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> 3-Way Mediation
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      escalateType === 'mediation' ? 'text-zinc-800' : 'text-zinc-500'
                    }`}
                  >
                    Hunter ↔ Protocol ↔ Mediator
                  </div>
                </button>
              </div>

              {escalateType === 'mediation' && (
                <div className="space-y-2">
                  <select
                    value={escalateBountyId}
                    onChange={(e) => {
                      setEscalateBountyId(e.target.value)
                      setEscalateReportId('')
                    }}
                    className="w-full h-9 px-3 rounded-xl bg-[#141419] border border-white/15 text-xs text-white"
                  >
                    <option value="">Select Bounty *</option>
                    {selectableBounties.map((b) => (
                      <option key={b.id} value={b.id}>
                        #{b.id} — {b.title}
                      </option>
                    ))}
                  </select>
                  {reportsForSelectedBounty.length > 0 && (
                    <select
                      value={escalateReportId}
                      onChange={(e) => setEscalateReportId(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl bg-[#141419] border border-white/15 text-xs text-white"
                    >
                      <option value="">Optional: Link Specific Report #</option>
                      {reportsForSelectedBounty.map((r) => (
                        <option key={r.id} value={r.id}>
                          Report #{r.id} ({r.status})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <input
                type="text"
                value={escalateSubject}
                onChange={(e) => setEscalateSubject(e.target.value)}
                placeholder="Short subject (e.g. Unpaid critical report / Wallet issue) *"
                className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
              />

              <textarea
                rows={4}
                value={escalateBody}
                onChange={(e) => setEscalateBody(e.target.value)}
                placeholder="Explain what happened, include report ID or tx hash if relevant..."
                className="w-full p-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A] resize-none"
              />

              {escalateError && (
                <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-[11px] text-red-300">
                  {escalateError}
                </div>
              )}

              <button
                type="submit"
                disabled={escalating || !connected}
                className="w-full h-10 rounded-full bg-[#E8FF2A] text-black text-xs font-extrabold hover:bg-[#d7ee1a] disabled:opacity-40 transition cursor-pointer"
              >
                {escalating
                  ? 'Sending to Mediator...'
                  : escalateType === 'mediation'
                    ? 'Open 3-Way Mediation Room'
                    : 'Send to Human Mediator'}
              </button>
            </form>
          )}

          {/* 2. TICKET LIST (My Cases OR Mediator Desk) */}
          {(activeTab === 'tickets' || activeTab === 'mediator') && !activeTicket && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: 'ALL', label: 'All' },
                    { id: 'OPEN', label: 'Open' },
                    { id: 'MEDIATION', label: '3-Way' },
                    { id: 'SUPPORT', label: '2-Way' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTicketFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer ${
                        ticketFilter === f.id
                          ? 'bg-white text-black'
                          : 'bg-white/[0.05] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={loadTickets}
                  title="Refresh cases"
                  className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingTickets ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {!connected && !isMediator ? (
                  <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 text-center space-y-3 mt-4">
                    <Wallet className="w-6 h-6 text-[#E8FF2A] mx-auto" />
                    <div className="text-xs font-bold text-white">Connect Adena Wallet</div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Sign in with your Gno.land wallet to view your 2-way support tickets and 3-way dispute rooms.
                    </p>
                    <button
                      type="button"
                      onClick={onConnectAdena}
                      className="px-4 py-2 rounded-full bg-[#E8FF2A] text-black text-xs font-extrabold hover:bg-[#d7ee1a] transition cursor-pointer"
                    >
                      Connect Adena
                    </button>
                  </div>
                ) : filteredTickets.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center space-y-2 mt-4">
                    <div className="text-xs font-bold text-zinc-300">
                      {isMediator ? 'Inbox clear — no matching cases' : 'No support tickets yet'}
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      {isMediator
                        ? 'Incoming human review requests and 3-way protocol/hunter mediations appear here automatically.'
                        : 'Ask Vespar AI first, or click Request Human Review to open a direct channel.'}
                    </p>
                    {!isMediator && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('ai')
                          openHumanReviewForm()
                        }}
                        className="mt-1 px-4 py-1.5 rounded-full bg-white text-black text-[11px] font-bold hover:bg-[#E8FF2A] transition cursor-pointer"
                      >
                        Request Human Review
                      </button>
                    )}
                  </div>
                ) : (
                  filteredTickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setActiveTicketId(t.id)
                        setThreadError('')
                      }}
                      className="w-full text-left rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-white/25 p-3 transition space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${
                              t.type === 'mediation'
                                ? 'bg-purple-500/20 text-purple-200 border border-purple-400/35'
                                : 'bg-sky-500/20 text-sky-200 border border-sky-400/35'
                            }`}
                          >
                            {t.type === 'mediation' ? '3-Way Mediation' : '2-Way Support'}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-500">#{t.id}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                            t.status === 'OPEN'
                              ? 'bg-[#E8FF2A]/15 text-[#E8FF2A]'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white line-clamp-1">{t.subject}</div>
                      <div className="text-[10px] text-zinc-400 flex items-center justify-between gap-2">
                        <span className="truncate">
                          {t.type === 'mediation'
                            ? `${displayNameFor(t.hunter_address)} vs ${displayNameFor(t.protocol_address)}`
                            : `From ${displayNameFor(t.created_by)}`}
                        </span>
                        <span className="shrink-0 font-mono text-zinc-500">
                          {new Date(t.updated_at).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 3. ACTIVE TICKET THREAD (2-Way OR 3-Way + Mediator Ruling Controls) */}
          {(activeTab === 'tickets' || activeTab === 'mediator') && activeTicket && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Thread Sub-Header */}
              <div className="px-3.5 py-2.5 bg-[#111116] border-b border-white/10 space-y-1.5 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTicketId(null)
                      setThreadError('')
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                        activeTicket.type === 'mediation'
                          ? 'bg-purple-500/20 text-purple-200'
                          : 'bg-sky-500/20 text-sky-200'
                      }`}
                    >
                      {activeTicket.type === 'mediation' ? '3-Way Room' : '2-Way'}
                    </span>
                    {isMediator && (
                      <button
                        type="button"
                        onClick={handleToggleTicketStatus}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                          activeTicket.status === 'OPEN'
                            ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-white/10 text-zinc-300 hover:bg-white/20'
                        }`}
                      >
                        {activeTicket.status === 'OPEN' ? 'Mark Resolved' : 'Reopen'}
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-xs font-extrabold text-white line-clamp-1">
                  #{activeTicket.id} · {activeTicket.subject}
                </div>
                {activeTicket.type === 'mediation' && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-zinc-400">
                    <span>
                      Hunter: <strong className="text-cyan-300">{displayNameFor(activeTicket.hunter_address)}</strong>
                    </span>
                    <span>·</span>
                    <span>
                      Protocol: <strong className="text-purple-300">{displayNameFor(activeTicket.protocol_address)}</strong>
                    </span>
                    {activeTicket.report_id && (
                      <>
                        <span>·</span>
                        <span className="font-mono text-[#E8FF2A]">Report #{activeTicket.report_id}</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Mediator-ONLY On-Chain Ruling Box (for 3-Way Mediation with open dispute) */}
              {isMediator && activeTicket.type === 'mediation' && activeTicket.report_id && (
                <div className="px-3.5 py-2.5 bg-[#E8FF2A]/[0.06] border-b border-[#E8FF2A]/25 space-y-2 shrink-0">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-extrabold uppercase tracking-wider text-[#E8FF2A] inline-flex items-center gap-1">
                      <Gavel className="w-3 h-3" /> Seat #3 On-Chain Ruling
                    </span>
                    <span className="text-zinc-400 font-mono">
                      {linkedDispute ? `Dispute: ${linkedDispute.status}` : 'Off-chain / Pre-dispute'}
                    </span>
                  </div>

                  {linkedDispute?.status === 'OPEN' ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            step="0.5"
                            min="0.1"
                            value={rulingGnot}
                            onChange={(e) => setRulingGnot(e.target.value)}
                            placeholder="Award GNOT"
                            className="w-full h-8 pl-2.5 pr-16 rounded-lg bg-black/70 border border-white/15 text-xs font-mono text-white"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-mono text-zinc-400">
                            {formatUSD((parseFloat(rulingGnot) || 0) * priceUsd)}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={rulingBusy}
                          onClick={() => handleMediatorOnChainRuling(true)}
                          className="h-8 px-2.5 rounded-lg bg-emerald-400 text-black text-[10px] font-extrabold hover:bg-emerald-300 disabled:opacity-40 transition cursor-pointer shrink-0"
                        >
                          Pay Hunter
                        </button>
                        <button
                          type="button"
                          disabled={rulingBusy}
                          onClick={() => handleMediatorOnChainRuling(false)}
                          className="h-8 px-2.5 rounded-lg bg-red-500/20 border border-red-500/35 text-red-200 text-[10px] font-bold hover:bg-red-500/30 disabled:opacity-40 transition cursor-pointer shrink-0"
                        >
                          Reject
                        </button>
                      </div>
                      {linkedBounty && (
                        <div className="text-[10px] text-zinc-400">
                          Escrow available: <strong className="text-zinc-200">{formatGNOT(linkedBounty.lockedAmount)}</strong>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[10px] text-zinc-400">
                      {linkedDispute?.status === 'RESOLVED' ? (
                        <span className="text-emerald-300 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Resolved on-chain ({formatGNOT(linkedDispute.resolvedPayout)})
                        </span>
                      ) : (
                        'Once the hunter calls RevealAndDispute on-chain, Seat #3 Vote buttons activate here automatically.'
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Messages Stream */}
              <div
                ref={threadScrollRef}
                className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5"
              >
                {loadingThread && threadMessages.length === 0 ? (
                  <div className="py-10 text-center text-xs text-zinc-500 inline-flex items-center justify-center w-full gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading messages...
                  </div>
                ) : threadMessages.length === 0 ? (
                  <div className="py-10 text-center text-xs text-zinc-500">
                    No messages in this channel yet.
                  </div>
                ) : (
                  threadMessages.map((m) => {
                    const isMine =
                      walletAddr &&
                      m.sender_address?.toLowerCase() === walletAddr.toLowerCase()
                    const roleStyle = formatRoleBadge(m.sender_role)
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 px-1">
                          <span className="text-[10px] font-bold text-zinc-300">
                            {m.sender_name || displayNameFor(m.sender_address)}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-bold uppercase ${roleStyle.cls}`}>
                            {roleStyle.label}
                          </span>
                        </div>
                        <div
                          className={`max-w-[88%] rounded-2xl border px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${roleStyle.bubble}`}
                        >
                          {m.body}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {threadError && (
                <div className="mx-3 mb-2 p-2 rounded-xl bg-red-500/15 border border-red-500/30 text-[11px] text-red-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{threadError}</span>
                </div>
              )}

              {/* Reply Input */}
              <form
                onSubmit={handleSendThreadMessage}
                className="px-3 py-2.5 bg-[#0F0F13] border-t border-white/10 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    isMediator
                      ? 'Reply as Vespar Mediator...'
                      : 'Send message to this channel...'
                  }
                  className="flex-1 h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
                <button
                  type="submit"
                  disabled={sendingReply || !replyText.trim()}
                  className="w-9 h-9 rounded-xl bg-[#E8FF2A] text-black flex items-center justify-center hover:bg-[#d7ee1a] disabled:opacity-40 transition cursor-pointer shrink-0"
                >
                  {sendingReply ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Compact Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`h-12 px-4 rounded-full shadow-2xl border transition hover:scale-[1.03] flex items-center gap-2.5 cursor-pointer ${
          isMediator
            ? 'bg-[#E8FF2A] text-black border-black/15 font-extrabold'
            : 'bg-[#101015] text-white border-white/15 hover:border-[#E8FF2A]/50 font-bold'
        }`}
      >
        {open ? (
          <X className="w-4 h-4" />
        ) : isMediator ? (
          <ShieldCheck className="w-4 h-4" />
        ) : (
          <MessageSquare className="w-4 h-4 text-[#E8FF2A]" />
        )}
        <span className="text-xs tracking-tight">
          {open ? 'Close' : isMediator ? 'Mediator Desk' : 'Support'}
        </span>
        {!open && openTicketCount > 0 && (
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
              isMediator ? 'bg-black text-[#E8FF2A]' : 'bg-[#E8FF2A] text-black'
            }`}
          >
            {openTicketCount}
          </span>
        )}
      </button>
    </div>
  )
}
