import { FEATURE_FLAGS, MEDIATOR_ADDRESS, NETWORK_CONFIG, TREASURY_ADDRESS } from '../config'

export const NETWORK_NAME = NETWORK_CONFIG.name
export const GNOWEB_BASE_URL = NETWORK_CONFIG.gnowebBaseUrl
export const CHAIN_ID = NETWORK_CONFIG.chainId
export const RPC_URL = NETWORK_CONFIG.rpcUrl
export const REALM_PATH = NETWORK_CONFIG.realmPath
export const PACKAGE_PATH = NETWORK_CONFIG.packagePath
export const GNOWEB_URL = NETWORK_CONFIG.gnowebRealmUrl
export const VESPAR_MEDIATOR_ADDRESS = MEDIATOR_ADDRESS
export const VESPAR_TREASURY_ADDRESS = TREASURY_ADDRESS
export const VESPAR_X_URL = 'https://x.com/vespar_escrow'
export const VESPAR_GITHUB_URL = 'https://github.com/Ollie202/vespar'
export const UGNOT_PER_GNOT = 1_000_000
export const WITHDRAW_TIMELOCK_SEC = 7 * 24 * 60 * 60

// Protocol economics: $500 minimum bounty lock + 2.5% platform fee (vs 10% industry average)
export const MIN_BOUNTY_USD = 500
export const PLATFORM_FEE_BPS = 250 // 2.5%
export const DEFAULT_GNOT_USD_PRICE = 0.041 // Live Mainnet reference fallback if all spot APIs are offline

export const DEMO_ACCOUNTS = {
  hacker: 'g1qy5pzlu4j34cxkc06mzc7e29qq3x043pmpw4wu',
  owner: 'g147re0s6qu3pa0j3fvr5dwen3cn6hxa4l2e3f3r',
  hacker2: 'g1k9v4m8x2n7p5q3r8t1w6y4z2a9c5e7h3j8m2n4',
  hacker3: 'g1x7c3v5b9n2m4k6j8h1g3f5d7s9a2p4o6i8u1y3',
  hacker4: 'g1v9l4k7r2y5c8p3h6n1m4q7w2z5x8b3d6f9j2t5',
  hacker5: 'g1z0d4y7g2n5o8s3e6c1r4u7t2y5w8h3i6t9e2h5',
  owner2: 'g1z8x6c4v2b9n7m5k3j1h8g6f4d2s9a7p5o3i1u9',
  owner3: 'g1a8t4l2s6b9r3d5g7e1x4c2v8n6m0p3q5w7y9k2',
  owner4: 'g1m3r7d9n2l5q8s4t6k1p9v3w5x7z2c4b6n8h0f4',
  owner5: 'g1g9r2d4o6t8r3s5u7y1p2w4q6e8r0t2y4u6i8o0',
  owner6: 'g1e7g5s3m1l9t7s5g3w1l9t7k5y3p1r9n7b5v3c1',
  judge1: 'g1fcl89202upde7en0kc0hvvuy7uvge6p0agl7ad',
  judge2: 'g17m38u7k6p87v069nk3ptp4y7nrzut4rxm79gt5',
  judge3: MEDIATOR_ADDRESS,
}

export const ROLE_LABELS = {
  [DEMO_ACCOUNTS.hacker]: 'Bug Hunter',
  [DEMO_ACCOUNTS.owner]: 'Protocol Owner',
  [DEMO_ACCOUNTS.judge1]: 'Security Council #1',
  [DEMO_ACCOUNTS.judge2]: 'Security Council #2',
  [DEMO_ACCOUNTS.judge3]: 'Lead Mediator (Seat #3)',
}

const PROFILE_STORAGE_PREFIX = 'vespar_profile_v1_'

// Clear legacy parley cached profiles once so Vespar onboarding starts fresh
export function clearLegacyProfileCache() {
  if (typeof window === 'undefined') return
  try {
    const keysToRemove = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)
      if (k && k.startsWith('parley_profile_')) {
        keysToRemove.push(k)
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k))
  } catch {
    // ignore storage errors
  }
}

export function hasSavedProfile(address) {
  if (!address || typeof window === 'undefined') return false
  try {
    return Boolean(window.localStorage.getItem(PROFILE_STORAGE_PREFIX + address))
  } catch {
    return false
  }
}

export function loadProfileMeta(address) {
  if (!address || typeof window === 'undefined') {
    return {
      displayName: '',
      handle: '',
      role: 'hunter',
      bio: '',
      xHandle: '',
      xConnected: false,
      github: '',
      githubConnected: false,
      githubRepos: 0,
      portfolioUrl: '',
      avatarDataUrl: '',
      companyLogoUrl: '',
    }
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_PREFIX + address)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore storage errors
  }

  const defaults = {
    [DEMO_ACCOUNTS.owner]: {
      displayName: 'FluxLabs Security',
      handle: '@fluxlabs',
      role: 'owner',
      bio: 'Core engineering team behind FluxDEX — concentrated liquidity AMM, multi-hop swap router, and LP vault realms on Gno.land.',
      xHandle: '@fluxlabs_sec',
      xConnected: true,
      github: 'fluxlabs',
      githubConnected: true,
      githubRepos: 18,
      portfolioUrl: 'https://fluxdex.xyz',
      avatarDataUrl: '/logos/fluxdex.jpg',
      companyLogoUrl: '/logos/fluxdex.jpg',
    },
    [DEMO_ACCOUNTS.owner2]: {
      displayName: 'Kestrel Finance',
      handle: '@kestrelfi',
      role: 'owner',
      bio: 'Institutional isolated-margin lending, liquidation engine, and perpetual vaults securing over $42M in simulated GnoVM liquidity.',
      xHandle: '@kestrel_fi',
      xConnected: true,
      github: 'kestrel-finance',
      githubConnected: true,
      githubRepos: 29,
      portfolioUrl: 'https://kestrel.finance',
      avatarDataUrl: '/logos/kestrel.jpg',
      companyLogoUrl: '/logos/kestrel.jpg',
    },
    [DEMO_ACCOUNTS.owner3]: {
      displayName: 'Atlas Interop Labs',
      handle: '@atlasbridge',
      role: 'owner',
      bio: 'Zero-knowledge IBC & cross-chain relayer infrastructure connecting Gno.land realms to Cosmos and Ethereum rollups.',
      xHandle: '@atlas_interop',
      xConnected: true,
      github: 'atlas-interop',
      githubConnected: true,
      githubRepos: 14,
      portfolioUrl: 'https://atlasbridge.xyz',
      avatarDataUrl: '/logos/atlasbridge.jpg',
      companyLogoUrl: '/logos/atlasbridge.jpg',
    },
    [DEMO_ACCOUNTS.owner4]: {
      displayName: 'Meridian Protocol',
      handle: '@meridianliquid',
      role: 'owner',
      bio: 'Non-custodial GNOT liquid staking, validator delegation router, and slashing insurance module built natively in Gno.',
      xHandle: '@meridian_gno',
      xConnected: true,
      github: 'meridian-protocol',
      githubConnected: true,
      githubRepos: 11,
      portfolioUrl: 'https://meridian.stake',
      avatarDataUrl: '/logos/meridian.jpg',
      companyLogoUrl: '/logos/meridian.jpg',
    },
    [DEMO_ACCOUNTS.owner5]: {
      displayName: 'Agora Collective',
      handle: '@agoradao',
      role: 'owner',
      bio: 'Modular on-chain governance, timelocked treasury execution, and quadratic delegation realms powering Gno ecosystem DAOs.',
      xHandle: '@agoradao_gno',
      xConnected: true,
      github: 'agora-collective',
      githubConnected: true,
      githubRepos: 16,
      portfolioUrl: 'https://agoradao.xyz',
      avatarDataUrl: '/logos/agoradao.jpg',
      companyLogoUrl: '/logos/agoradao.jpg',
    },
    [DEMO_ACCOUNTS.owner6]: {
      displayName: 'Aegis Security Inc.',
      handle: '@aegissafe',
      role: 'owner',
      bio: 'Threshold multisig wallets, scoped session keys, and programmable spending guards for Gno.land protocol treasuries.',
      xHandle: '@aegis_multisig',
      xConnected: true,
      github: 'aegis-multisig',
      githubConnected: true,
      githubRepos: 22,
      portfolioUrl: 'https://aegissafe.io',
      avatarDataUrl: '/logos/aegis.jpg',
      companyLogoUrl: '/logos/aegis.jpg',
    },
    [DEMO_ACCOUNTS.hacker]: {
      displayName: '0xKestrel',
      handle: '@0xkestrel',
      role: 'hunter',
      bio: 'Independent GnoVM & Cosmos smart contract auditor specializing in AMM math and bridge replay bugs.',
      xHandle: '@0xkestrel',
      xConnected: true,
      github: '0xkestrel',
      githubConnected: true,
      githubRepos: 24,
      portfolioUrl: 'https://0xkestrel.sec',
      avatarDataUrl: '/avatars/0xkestrel.jpg',
      companyLogoUrl: '',
      hideFromLeaderboard: false,
    },
    [DEMO_ACCOUNTS.hacker2]: {
      displayName: 'Vespera Sec',
      handle: '@vespera',
      role: 'hunter',
      bio: 'Formal verification researcher focused on DeFi invariants.',
      xHandle: '@vespera_sec',
      xConnected: true,
      github: 'vespera',
      githubConnected: true,
      githubRepos: 12,
      portfolioUrl: '',
      avatarDataUrl: '/avatars/vespera.jpg',
      companyLogoUrl: '',
      hideFromLeaderboard: false,
    },
    [DEMO_ACCOUNTS.hacker3]: {
      displayName: 'NullByte',
      handle: '@nullbyte_gno',
      role: 'hunter',
      bio: 'Whitehat researcher hunting governance, quorum manipulation, and timelock edge cases across Cosmos & Gno.',
      xHandle: '@nullbyte_gno',
      xConnected: true,
      github: 'nullbyte',
      githubConnected: true,
      githubRepos: 15,
      portfolioUrl: 'https://nullbyte.audit',
      avatarDataUrl: '/avatars/nullbyte.jpg',
      companyLogoUrl: '',
      hideFromLeaderboard: false,
    },
    [DEMO_ACCOUNTS.hacker4]: {
      displayName: 'CipherValkyrie',
      handle: '@ciphervalkyrie',
      role: 'hunter',
      bio: 'Lead DeFi security researcher specializing in isolated lending liquidation math, oracle manipulation, and staking invariants. Open for private audits.',
      xHandle: '@ciphervalkyrie',
      xConnected: true,
      github: 'ciphervalkyrie',
      githubConnected: true,
      githubRepos: 41,
      portfolioUrl: 'https://valkyriesec.io',
      avatarDataUrl: '/avatars/ciphervalkyrie.jpg',
      companyLogoUrl: '',
      hideFromLeaderboard: false,
    },
    [DEMO_ACCOUNTS.hacker5]: {
      displayName: 'ZeroDayGno',
      handle: '@zeroday_gno',
      role: 'hunter',
      bio: 'GnoVM bytecode & cross-realm reentrancy specialist. Former Cosmos SDK security contributor.',
      xHandle: '@zeroday_gno',
      xConnected: true,
      github: 'zerodaygno',
      githubConnected: true,
      githubRepos: 19,
      portfolioUrl: '',
      avatarDataUrl: '/avatars/zerodaygno.jpg',
      companyLogoUrl: '',
      hideFromLeaderboard: false,
    },
    [DEMO_ACCOUNTS.judge1]: {
      displayName: 'Council #1 · GnoSec',
      handle: '@gnosec_j1',
      role: 'judge',
      bio: 'Independent security arbitrator on the Vespar 2-of-3 dispute panel.',
      xHandle: '@gnosec_council',
      xConnected: true,
      github: 'gnosec',
      githubConnected: true,
      githubRepos: 31,
      portfolioUrl: '',
      avatarDataUrl: '',
      companyLogoUrl: '',
    },
    [DEMO_ACCOUNTS.judge3]: {
      displayName: 'Vespar Lead Mediator',
      handle: '@vespar_mediator',
      role: 'judge',
      bio: 'Official 3rd tie-breaking mediator on the Vespar 2-of-3 Security Council & Human Support Desk.',
      xHandle: '@vespar_escrow',
      xConnected: true,
      github: 'Ollie202',
      githubConnected: true,
      githubRepos: 12,
      portfolioUrl: 'https://vespar.site',
      avatarDataUrl: '/logo.png',
      companyLogoUrl: '/logo.png',
    },
  }
  return (
    defaults[address] || {
      displayName: `Hunter ${address.slice(0, 6)}`,
      handle: `@${address.slice(0, 8)}`,
      role: 'hunter',
      bio: '',
      xHandle: '',
      xConnected: false,
      github: '',
      githubConnected: false,
      githubRepos: 0,
      portfolioUrl: '',
      avatarDataUrl: '',
      companyLogoUrl: '',
    }
  )
}

export function saveProfileMeta(address, meta) {
  if (!address || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PROFILE_STORAGE_PREFIX + address, JSON.stringify(meta))
  } catch {
    // ignore storage errors
  }
}

export async function fetchGitHubProfile(username) {
  const clean = username.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').split('/')[0]
  if (!clean) throw new Error('Enter a GitHub username')
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(5000),
  })
  if (res.status === 404) throw new Error(`GitHub user "${clean}" not found`)
  if (!res.ok) {
    // Fallback if rate-limited: still allow linking username cleanly
    return { login: clean, avatarUrl: '', publicRepos: 0, bio: '', blog: '' }
  }
  const data = await res.json()
  return {
    login: data.login || clean,
    avatarUrl: data.avatar_url || '',
    publicRepos: data.public_repos || 0,
    bio: data.bio || '',
    blog: data.blog || '',
  }
}

// Fetch live GNOT/USD spot price via our redundant /api/price oracle (MEXC + CoinGecko), with direct fallback
export async function fetchLiveGnotPriceUsd() {
  try {
    const res = await fetch('/api/price', { signal: AbortSignal.timeout(4500) })
    if (res.ok) {
      const json = await res.json()
      if (typeof json?.priceUsd === 'number' && json.priceUsd > 0) {
        return {
          priceUsd: json.priceUsd,
          isLive: Boolean(json.isLive),
          source: json.source || 'Live',
        }
      }
    }
  } catch {
    // fallback to direct CoinGecko below
  }
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=gno-land,gnoland&vs_currencies=usd',
      { signal: AbortSignal.timeout(4000) }
    )
    if (res.ok) {
      const json = await res.json()
      const price = json?.['gno-land']?.usd || json?.gnoland?.usd
      if (typeof price === 'number' && price > 0) {
        return { priceUsd: price, isLive: true, source: 'CoinGecko' }
      }
    }
  } catch {
    // fallback below
  }
  return { priceUsd: DEFAULT_GNOT_USD_PRICE, isLive: false, source: 'Reference' }
}

export function ugnotToUsd(ugnot, gnotPriceUsd = DEFAULT_GNOT_USD_PRICE) {
  return (ugnot / UGNOT_PER_GNOT) * gnotPriceUsd
}

export function formatUSD(usd) {
  if (usd >= 1000) {
    return '$' + usd.toLocaleString('en-US', { maximumFractionDigits: 0 })
  }
  return '$' + usd.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

export function formatGNOT(ugnot) {
  const gnot = ugnot / UGNOT_PER_GNOT
  if (Number.isInteger(gnot)) {
    return `${gnot.toLocaleString('en-US')} GNOT`
  }
  return `${gnot.toLocaleString('en-US', { maximumFractionDigits: 2 })} GNOT`
}

export function calculatePlatformFee(ugnot) {
  return Math.round((ugnot * PLATFORM_FEE_BPS) / 10_000)
}

export async function sha256Hex(text) {
  const data = new TextEncoder().encode(text)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function shortenAddr(addr = '') {
  if (addr.length <= 14) return addr
  return `${addr.slice(0, 8)}...${addr.slice(-4)}`
}

export function shortenHash(hash = '') {
  if (hash.length <= 18) return hash
  return `${hash.slice(0, 10)}...${hash.slice(-6)}`
}

export function hasAdena() {
  return typeof window !== 'undefined' && Boolean(window.adena)
}

export async function connectAdenaWallet() {
  if (!hasAdena()) {
    throw new Error('Adena Wallet extension not detected. Install Adena at adena.app to connect to Gno.land.')
  }
  await window.adena.AddEstablish('Vespar — Bug Hunter Escrow')
  if (typeof window.adena.SwitchNetwork === 'function') {
    try {
      await window.adena.SwitchNetwork(CHAIN_ID)
    } catch {
      // Already on onyx-1 or user manages network manually
    }
  }
  const account = await window.adena.GetAccount()
  if (account?.status === 'success' && account?.data?.address) {
    return account.data.address
  }
  throw new Error(account?.message || 'Failed to connect Adena Wallet')
}

export async function queryOnyxRender(renderPath = '') {
  try {
    const payload = `${REALM_PATH}:${renderPath}`
    const hexData = Array.from(new TextEncoder().encode(payload))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
    const url = `${RPC_URL}/abci_query?path=%22vm/qrender%22&data=0x${hexData}`
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return null
    const json = await res.json()
    const b64 = json?.result?.response?.ResponseBase?.Data
    if (!b64) return null
    return atob(b64)
  } catch {
    return null
  }
}

function parseEventAttr(txRes, attrKey) {
  try {
    const raw = JSON.stringify(txRes?.data || '')
    const m = raw.match(new RegExp(`"${attrKey}"[^0-9]{1,20}"?(\\d+)"?`))
    return m?.[1] ? Number(m[1]) : null
  } catch {
    return null
  }
}

export async function fetchLatestOnChainBountyID(minExpectedId = 0, txRes = null) {
  const fromTx = parseEventAttr(txRes, 'bounty_id')
  if (fromTx && fromTx >= minExpectedId) return fromTx

  for (let attempt = 0; attempt < 3; attempt++) {
    const md = await queryOnyxRender('')
    if (md) {
      const matches = [...md.matchAll(/\|\s*#(\d+)\s*\|/g)]
      if (matches.length > 0) {
        const latest = Math.max(...matches.map((m) => Number(m[1])))
        if (latest >= minExpectedId) return latest
      }
    }
    if (attempt < 2) await new Promise((r) => setTimeout(r, 1200))
  }
  return null
}

export async function fetchLatestOnChainReportID(chainBountyID, minExpectedId = 0, txRes = null) {
  const fromTx = parseEventAttr(txRes, 'report_id')
  if (fromTx && fromTx >= minExpectedId) return fromTx
  if (!chainBountyID) return null

  for (let attempt = 0; attempt < 3; attempt++) {
    const md = await queryOnyxRender(`bounty/${chainBountyID}`)
    if (md) {
      const matches = [...md.matchAll(/\|\s*#(\d+)\s*\|/g)]
      if (matches.length > 0) {
        const latest = Math.max(...matches.map((m) => Number(m[1])))
        if (latest >= minExpectedId) return latest
      }
    }
    if (attempt < 2) await new Promise((r) => setTimeout(r, 1200))
  }
  return null
}

export async function fetchLiveOnChainJudges() {
  const md = await queryOnyxRender('judges')
  if (!md) return null
  const seats = []
  for (let i = 1; i <= 3; i++) {
    const m = md.match(new RegExp(`Judge #${i}\\s*\\|\\s*\`?(g1[a-z0-9]{38})\`?`))
    if (m?.[1]) seats.push(m[1])
  }
  return seats.length === 3 ? seats : null
}

/**
 * Deterministically recomputes hackerEarnings, hackerEarningsUsd, and ownerPaidOnTime
 * directly from merged bounties, reports, and disputes so page reloads and Mainnet
 * always display 100% live, dynamic Leaderboard, Hacktivity, and Profile stats.
 */
export function recomputeDerivedMetrics(bounties, reports, disputes, baselineOwnerPaid = {}) {
  const hackerEarnings = {}
  const hackerEarningsUsd = {}
  const bountyById = new Map(bounties.map((b) => [b.id, b]))

  for (const r of reports) {
    if (r.paidAmount > 0 && (r.status === 'Paid' || r.status === 'RESOLVED')) {
      hackerEarnings[r.hacker] = (hackerEarnings[r.hacker] || 0) + r.paidAmount
      const usdVal =
        typeof r.paidAmountUsd === 'number' && r.paidAmountUsd > 0
          ? r.paidAmountUsd
          : ugnotToUsd(r.paidAmount, DEFAULT_GNOT_USD_PRICE)
      hackerEarningsUsd[r.hacker] = (hackerEarningsUsd[r.hacker] || 0) + usdVal
    }
  }

  const ownerPaidOnTime = FEATURE_FLAGS.MAINNET_CLEAN_MODE ? {} : { ...baselineOwnerPaid }
  for (const r of reports) {
    const isDemoSeedReport = !FEATURE_FLAGS.MAINNET_CLEAN_MODE && r.id <= 8
    if (isDemoSeedReport) continue
    const b = bountyById.get(r.bountyID)
    if (!b) continue
    if (r.status === 'Paid') {
      ownerPaidOnTime[b.owner] = (ownerPaidOnTime[b.owner] || 0) + 1
    } else if (r.status === 'RESOLVED' && disputes?.[r.id]?.isEscalation) {
      // Escalated lowball dispute overturned by judges does NOT earn Paid On Time credit
    }
  }

  return { hackerEarnings, hackerEarningsUsd, ownerPaidOnTime }
}

export async function executeAdenaCall({ caller, func, args = [], send = '' }) {
  if (!hasAdena()) {
    throw new Error('Adena Wallet not available')
  }
  if (!caller) {
    throw new Error('Connected Gno wallet address is required to sign transactions')
  }
  const msg = {
    type: '/vm.m_call',
    value: {
      caller,
      send,
      pkg_path: REALM_PATH,
      func,
      args: args.map(String),
    },
  }
  const res = await window.adena.DoContract({
    messages: [msg],
    gasFee: 1000000,
    gasWanted: 12000000,
    memo: `Vespar: ${func}`,
  })
  if (res?.status !== 'success') {
    throw new Error(res?.message || `Transaction ${func} rejected`)
  }
  return res
}

/**
 * Atomic 2-message Adena transaction for CreateBounty:
 *  1) Locks 100% of the Bounty Escrow Pool (lockedAmount ugnot) into r/vespar non-custodial escrow.
 *  2) Routes the flat 2.5% Vespar platform fee (platformFeeUgnot) directly to VESPAR_TREASURY_ADDRESS.
 */
export async function executeAdenaCreateBounty({
  caller,
  title,
  rules,
  severityTiers,
  lockedAmount,
  platformFeeUgnot = 0,
}) {
  if (!hasAdena()) {
    throw new Error('Adena Wallet not available')
  }
  if (!caller) {
    throw new Error('Connect Adena Wallet before locking GNOT in escrow')
  }
  if (!Number.isFinite(lockedAmount) || lockedAmount <= 0) {
    throw new Error('Escrow lock amount must be a positive integer in ugnot')
  }

  const messages = [
    {
      type: '/vm.m_call',
      value: {
        caller,
        send: `${Math.round(lockedAmount)}ugnot`,
        pkg_path: REALM_PATH,
        func: 'CreateBounty',
        args: [String(title), String(rules), String(severityTiers)],
      },
    },
  ]

  const roundedFee = Math.round(platformFeeUgnot || 0)
  if (roundedFee > 0 && VESPAR_TREASURY_ADDRESS && VESPAR_TREASURY_ADDRESS !== caller) {
    messages.push({
      type: '/bank.MsgSend',
      value: {
        from_address: caller,
        to_address: VESPAR_TREASURY_ADDRESS,
        amount: `${roundedFee}ugnot`,
      },
    })
  }

  const res = await window.adena.DoContract({
    messages,
    gasFee: 1500000,
    gasWanted: 15000000,
    memo: `Vespar Escrow: ${title}`,
  })
  if (res?.status !== 'success') {
    throw new Error(res?.message || 'Escrow lock transaction rejected in Adena')
  }
  return res
}

export function createInitialDemoState() {
  const now = Math.floor(Date.now() / 1000)
  if (FEATURE_FLAGS.MAINNET_CLEAN_MODE) {
    return {
      nextBountyID: 1,
      nextReportID: 1,
      judges: [DEMO_ACCOUNTS.judge1, DEMO_ACCOUNTS.judge2, DEMO_ACCOUNTS.judge3],
      judgeHistory: [],
      ownerPaidOnTime: {},
      hackerEarnings: {},
      hackerEarningsUsd: {},
      bounties: [],
      reports: [],
      disputes: {},
    }
  }
  return {
    nextBountyID: 7,
    nextReportID: 9,
    judges: [DEMO_ACCOUNTS.judge1, DEMO_ACCOUNTS.judge2, DEMO_ACCOUNTS.judge3],
    judgeHistory: [
      {
        id: 2,
        changedAt: now - 3600,
        changedBy: 'g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz',
        reason: 'Lead Mediator seated on Council Seat #3 (Onyx Height 1925201)',
        newJudges: [DEMO_ACCOUNTS.judge1, DEMO_ACCOUNTS.judge2, DEMO_ACCOUNTS.judge3],
      },
      {
        id: 1,
        changedAt: now - 86400 * 2,
        changedBy: 'g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz',
        reason: 'Genesis Security Council activation (Onyx Testnet v2/vespar)',
        newJudges: [DEMO_ACCOUNTS.judge1, DEMO_ACCOUNTS.judge2, 'g1c27a57j2d72s97c2f34t366s7647849s3m86s9'],
      },
    ],
    ownerPaidOnTime: {
      [DEMO_ACCOUNTS.owner]: 4,
      [DEMO_ACCOUNTS.owner2]: 9,
      [DEMO_ACCOUNTS.owner3]: 5,
      [DEMO_ACCOUNTS.owner4]: 3,
      [DEMO_ACCOUNTS.owner5]: 2,
      [DEMO_ACCOUNTS.owner6]: 6,
    },
    hackerEarnings: {
      [DEMO_ACCOUNTS.hacker4]: 245_000_000_000,
      [DEMO_ACCOUNTS.hacker]: 100_000_000_000,
      [DEMO_ACCOUNTS.hacker2]: 70_000_000_000,
      [DEMO_ACCOUNTS.hacker5]: 58_000_000_000,
      [DEMO_ACCOUNTS.hacker3]: 31_250_000_000,
    },
    // Frozen USD values recorded at the exact time of each payout (immune to future GNOT price swings)
    hackerEarningsUsd: {
      [DEMO_ACCOUNTS.hacker4]: 10500,
      [DEMO_ACCOUNTS.hacker]: 4000,
      [DEMO_ACCOUNTS.hacker2]: 2800,
      [DEMO_ACCOUNTS.hacker5]: 2500,
      [DEMO_ACCOUNTS.hacker3]: 1250,
    },
    bounties: [
      {
        id: 1,
        onChainId: 1,
        title: 'Kestrel Margin & Lending Vaults',
        category: 'Lending',
        theme: 'emerald',
        logoUrl: '/logos/kestrel.jpg',
        websiteUrl: 'https://kestrel.finance',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/kestrel/vaults',
        owner: DEMO_ACCOUNTS.owner2,
        rules:
          'In-scope: isolated collateral vaults, bad-debt liquidation auction math, interest rate kink curve, and oracle staleness checks. Multi-winner pool allocated across 156 total payout slots so independent researchers are rewarded fairly without one bug draining the entire vault.',
        severityTiers:
          'Critical: $10,000 (4 slots) | High: $2,500 (12 slots) | Medium: $500 (40 slots) | Low: $100 (100 slots)',
        lockedAmount: 2_335_000_000_000, // ~2.335M GNOT (~$100,000 pool)
        initialAmount: 2_335_000_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 1,
        status: 'ACTIVE',
      },
      {
        id: 2,
        onChainId: 2,
        title: 'AtlasBridge Cross-Chain Relayer',
        category: 'Bridge',
        theme: 'metallic',
        logoUrl: '/logos/atlasbridge.jpg',
        websiteUrl: 'https://atlasbridge.xyz',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/atlasbridge/relayer',
        owner: DEMO_ACCOUNTS.owner3,
        rules:
          'In-scope: Merkle proof verification, replay protection, source-chain nonce scoping, and mint/burn escrow accounting. Out-of-scope: off-chain relayer RPC uptime.',
        severityTiers:
          'Critical: $7,500 (4 slots) | High: $1,500 (10 slots) | Medium: $400 (25 slots) | Low: $100 (50 slots)',
        lockedAmount: 1_400_000_000_000, // ~1.4M GNOT (~$60,000 pool)
        initialAmount: 1_462_500_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 2,
        status: 'ACTIVE',
      },
      {
        id: 3,
        title: 'Meridian Liquid Staking',
        category: 'Staking',
        theme: 'ocean',
        logoUrl: '/logos/meridian.jpg',
        websiteUrl: 'https://meridian.stake',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/meridian/staker',
        owner: DEMO_ACCOUNTS.owner4,
        rules:
          'In-scope: stGNOT share exchange-rate rounding, unbonding queue fairness, validator slashing distribution, and reward compounding hooks.',
        severityTiers:
          'Critical: $5,000 (4 slots) | High: $1,250 (12 slots) | Medium: $350 (30 slots) | Low: $100 (45 slots)',
        lockedAmount: 1_165_000_000_000, // ~1.165M GNOT (~$50,000 pool)
        initialAmount: 1_165_000_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 3,
        status: 'ACTIVE',
      },
      {
        id: 4,
        title: 'Aegis Threshold Multisig',
        category: 'Wallet',
        theme: 'gold',
        logoUrl: '/logos/aegis.jpg',
        websiteUrl: 'https://aegissafe.io',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/aegis/multisig',
        owner: DEMO_ACCOUNTS.owner6,
        rules:
          'In-scope: M-of-N signer threshold bypasses, scoped session key expiry, spending limit guard modules, and owner rotation replay attacks.',
        severityTiers:
          'Critical: $5,000 (3 slots) | High: $1,000 (10 slots) | Medium: $300 (20 slots) | Low: $100 (40 slots)',
        lockedAmount: 815_000_000_000, // ~815k GNOT (~$35,000 pool)
        initialAmount: 815_000_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 4,
        status: 'ACTIVE',
      },
      {
        id: 5,
        onChainId: 3,
        title: 'FluxDEX AMM & Router',
        category: 'DEX',
        theme: 'orange',
        logoUrl: '/logos/fluxdex.jpg',
        websiteUrl: 'https://fluxdex.xyz',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/fluxdex/amm',
        owner: DEMO_ACCOUNTS.owner,
        rules:
          'In-scope: constant-product & concentrated pool math, multi-hop swap router, flash-swap invariant checks, and LP share minting/burning.',
        severityTiers:
          'Critical: $3,500 (3 slots) | High: $750 (10 slots) | Medium: $250 (20 slots) | Low: $100 (20 slots)',
        lockedAmount: 585_000_000_000, // ~585k GNOT (~$25,000 pool)
        initialAmount: 622_500_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 5,
        status: 'ACTIVE',
      },
      {
        id: 6,
        title: 'AgoraDAO Treasury & Governance',
        category: 'DAO',
        theme: 'purple',
        logoUrl: '/logos/agoradao.jpg',
        websiteUrl: 'https://agoradao.xyz',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/agoradao/treasury',
        owner: DEMO_ACCOUNTS.owner5,
        rules:
          'In-scope: proposal execution, quorum calculation, vote delegation flash-loan protection, timelock bypasses, and treasury spend guards.',
        severityTiers:
          'Critical: $2,500 (2 slots) | High: $600 (8 slots) | Medium: $200 (16 slots) | Low: $75 (26 slots)',
        lockedAmount: 350_000_000_000, // ~350k GNOT (~$15,000 pool)
        initialAmount: 350_000_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 6,
        status: 'ACTIVE',
      },
    ],
    reports: [
      {
        id: 1,
        bountyID: 5,
        hacker: DEMO_ACCOUNTS.hacker,
        commitHash:
          '9a6d5f3c8e2b1a4d7c9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c',
        submittedAt: now - 86400 * 2,
        status: 'Paid',
        revealedText: '',
        paidAmount: 37_500_000_000,
        paidAmountUsd: 1500,
        paidAt: now - 86400 * 2,
      },
      {
        id: 2,
        bountyID: 6,
        hacker: DEMO_ACCOUNTS.hacker,
        commitHash:
          '4f8c2a9e1b3d5f7092a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c2e4b6d8',
        submittedAt: now - 3600 * 10,
        status: 'COMMITTED',
        revealedText: '',
        paidAmount: 0,
        paidAmountUsd: 0,
      },
      {
        id: 3,
        bountyID: 2,
        hacker: DEMO_ACCOUNTS.hacker,
        commitHash:
          '7c3e9a1f5b2d8e4a6c0f2b4d8e6a1c3f5b7d9e0a2c4f6b8d0e2a4c6f8b0d2e4a',
        submittedAt: now - 3600 * 18,
        status: 'RESOLVED',
        revealedText:
          'AtlasBridge replay bug: relayer nonce is not scoped per source chain ID, allowing cross-chain proof replay to double-mint bridged assets.',
        paidAmount: 62_500_000_000,
        paidAmountUsd: 2500,
      },
      {
        id: 4,
        bountyID: 1,
        hacker: DEMO_ACCOUNTS.hacker2,
        commitHash:
          '1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c',
        submittedAt: now - 86400 * 4,
        status: 'Paid',
        revealedText: '',
        paidAmount: 70_000_000_000,
        paidAmountUsd: 2800,
      },
      {
        id: 5,
        bountyID: 3,
        hacker: DEMO_ACCOUNTS.hacker3,
        commitHash:
          '5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d',
        submittedAt: now - 86400 * 5,
        status: 'Paid',
        revealedText: '',
        paidAmount: 31_250_000_000,
        paidAmountUsd: 1250,
      },
      {
        id: 6,
        bountyID: 1,
        hacker: DEMO_ACCOUNTS.hacker4,
        commitHash:
          'aa11bb22cc33dd44ee55ff6600112233445566778899aabbccddeeff00112233',
        submittedAt: now - 86400 * 3,
        status: 'Paid',
        revealedText: '',
        paidAmount: 175_000_000_000,
        paidAmountUsd: 7500,
      },
      {
        id: 7,
        bountyID: 4,
        hacker: DEMO_ACCOUNTS.hacker4,
        commitHash:
          'bb22cc33dd44ee55ff6600112233445566778899aabbccddeeff001122334455',
        submittedAt: now - 86400 * 6,
        status: 'Paid',
        revealedText: '',
        paidAmount: 70_000_000_000,
        paidAmountUsd: 3000,
      },
      {
        id: 8,
        bountyID: 4,
        hacker: DEMO_ACCOUNTS.hacker5,
        commitHash:
          'cc33dd44ee55ff6600112233445566778899aabbccddeeff0011223344556677',
        submittedAt: now - 86400 * 4,
        status: 'Paid',
        revealedText: '',
        paidAmount: 58_000_000_000,
        paidAmountUsd: 2500,
      },
    ],
    disputes: {
      3: {
        reportID: 3,
        bountyID: 2,
        hacker: DEMO_ACCOUNTS.hacker,
        revealedText:
          'AtlasBridge replay bug: relayer nonce is not scoped per source chain ID, allowing cross-chain proof replay to double-mint bridged assets.',
        status: 'RESOLVED',
        resolvedPayout: 62_500_000_000,
        votes: {
          [DEMO_ACCOUNTS.judge1]: { approve: true, payoutAmount: 62_500_000_000 },
          [DEMO_ACCOUNTS.judge2]: { approve: true, payoutAmount: 62_500_000_000 },
        },
      },
    },
  }
}
