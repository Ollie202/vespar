import { NETWORK_CONFIG } from '../config'

export const CHAIN_ID = NETWORK_CONFIG.chainId
export const RPC_URL = NETWORK_CONFIG.rpcUrl
export const REALM_PATH = NETWORK_CONFIG.realmPath
export const PACKAGE_PATH = NETWORK_CONFIG.packagePath
export const GNOWEB_URL = NETWORK_CONFIG.gnowebRealmUrl
export const VESPAR_X_URL = 'https://x.com/vespar_escrow'
export const VESPAR_GITHUB_URL = 'https://github.com/Ollie202/vespar'
export const UGNOT_PER_GNOT = 1_000_000
export const WITHDRAW_TIMELOCK_SEC = 7 * 24 * 60 * 60

// Protocol economics: $500 minimum bounty lock + 2.5% platform fee (vs 10% industry average)
export const MIN_BOUNTY_USD = 500
export const PLATFORM_FEE_BPS = 250 // 2.5%
export const DEFAULT_GNOT_USD_PRICE = 1.0 // Reference fallback if GNOT is not yet listed on spot APIs

export const DEMO_ACCOUNTS = {
  hacker: 'g1qy5pzlu4j34cxkc06mzc7e29qq3x043pmpw4wu',
  owner: 'g147re0s6qu3pa0j3fvr5dwen3cn6hxa4l2e3f3r',
  hacker2: 'g1k9v4m8x2n7p5q3r8t1w6y4z2a9c5e7h3j8m2n4',
  hacker3: 'g1x7c3v5b9n2m4k6j8h1g3f5d7s9a2p4o6i8u1y3',
  owner2: 'g1z8x6c4v2b9n7m5k3j1h8g6f4d2s9a7p5o3i1u9',
  judge1: 'g19yfacw76szueehfcam6v0y9we5utl9uk8yxak2',
  judge2: 'g1vcjgavfuaut3px2sqafg5z2ddxkkd9ee99a964',
  judge3: 'g12zqspf300hqxx6df65fycpsfhd76rmtmflftmy',
}

export const ROLE_LABELS = {
  [DEMO_ACCOUNTS.hacker]: 'Bug Hunter',
  [DEMO_ACCOUNTS.owner]: 'Protocol Owner',
  [DEMO_ACCOUNTS.judge1]: 'Trusted Judge #1',
  [DEMO_ACCOUNTS.judge2]: 'Trusted Judge #2',
  [DEMO_ACCOUNTS.judge3]: 'Trusted Judge #3',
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
      bio: 'Core protocol team maintaining FluxDEX, AgoraDAO, and AtlasBridge escrows on Gno.land.',
      xHandle: '@fluxlabs_sec',
      xConnected: true,
      github: 'fluxlabs',
      githubConnected: true,
      githubRepos: 18,
      portfolioUrl: 'https://fluxlabs.xyz',
      avatarDataUrl: '',
      companyLogoUrl: '',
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
      avatarDataUrl: '',
      companyLogoUrl: '',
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
      avatarDataUrl: '',
      companyLogoUrl: '',
    },
    [DEMO_ACCOUNTS.hacker3]: {
      displayName: 'NullByte',
      handle: '@nullbyte_gno',
      role: 'hunter',
      bio: 'Whitehat researcher hunting governance & timelock edge cases.',
      xHandle: '@nullbyte_gno',
      xConnected: false,
      github: 'nullbyte',
      githubConnected: true,
      githubRepos: 9,
      portfolioUrl: '',
      avatarDataUrl: '',
      companyLogoUrl: '',
    },
    [DEMO_ACCOUNTS.judge1]: {
      displayName: 'Judge #1 · GnoSec',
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

// Fetch live GNOT/USD spot price if listed, with clean reference fallback
export async function fetchLiveGnotPriceUsd() {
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
    throw new Error('Adena Wallet extension not detected. Install Adena or connect with the Sandbox Wallet.')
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

export async function executeAdenaCall({ caller, func, args = [], send = '' }) {
  if (!hasAdena()) {
    throw new Error('Adena Wallet not available')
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
    gasWanted: 10000000,
    memo: `Vespar: ${func}`,
  })
  if (res?.status !== 'success') {
    throw new Error(res?.message || `Transaction ${func} rejected`)
  }
  return res
}

export function createInitialDemoState() {
  const now = Math.floor(Date.now() / 1000)
  return {
    nextBountyID: 4,
    nextReportID: 6,
    judges: [DEMO_ACCOUNTS.judge1, DEMO_ACCOUNTS.judge2, DEMO_ACCOUNTS.judge3],
    judgeHistory: [
      {
        id: 1,
        changedAt: now - 86400 * 6,
        changedBy: DEMO_ACCOUNTS.owner,
        reason: 'Genesis Security Council activation (Onyx Testnet)',
        newJudges: [DEMO_ACCOUNTS.judge1, DEMO_ACCOUNTS.judge2, DEMO_ACCOUNTS.judge3],
      },
    ],
    ownerPaidOnTime: {
      [DEMO_ACCOUNTS.owner]: 4,
      [DEMO_ACCOUNTS.owner2]: 2,
    },
    hackerEarnings: {
      [DEMO_ACCOUNTS.hacker]: 100_000_000_000,
      [DEMO_ACCOUNTS.hacker2]: 70_000_000_000,
      [DEMO_ACCOUNTS.hacker3]: 31_250_000_000,
    },
    // Frozen USD values recorded at the exact time of each payout (immune to future GNOT price swings)
    hackerEarningsUsd: {
      [DEMO_ACCOUNTS.hacker]: 4000,
      [DEMO_ACCOUNTS.hacker2]: 2800,
      [DEMO_ACCOUNTS.hacker3]: 1250,
    },
    bounties: [
      {
        id: 1,
        title: 'FluxDEX AMM & Router',
        category: 'DEX',
        theme: 'orange',
        logoUrl: '',
        websiteUrl: 'https://fluxdex.xyz',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/fluxdex/amm',
        owner: DEMO_ACCOUNTS.owner,
        rules:
          'In-scope: constant-product pool math, swap router, and LP share minting/burning. Out-of-scope: frontend UI and off-chain indexers.',
        severityTiers: 'Critical: $1,250 | High: $500 | Medium: $250 | Low: $100',
        lockedAmount: 125_000_000_000, // 125,000 GNOT (~$5,000)
        initialAmount: 162_500_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 3,
        status: 'ACTIVE',
      },
      {
        id: 2,
        title: 'AgoraDAO Treasury & Governance',
        category: 'DAO',
        theme: 'purple',
        logoUrl: '',
        websiteUrl: 'https://agoradao.xyz',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/agoradao/treasury',
        owner: DEMO_ACCOUNTS.owner,
        rules:
          'In-scope: proposal execution, quorum calculation, timelock bypasses, and treasury spend guards.',
        severityTiers: 'Critical: $875 | High: $350 | Medium: $175 | Low: $70',
        lockedAmount: 87_500_000_000, // 87,500 GNOT (~$3,500)
        initialAmount: 87_500_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 2,
        status: 'ACTIVE',
      },
      {
        id: 3,
        title: 'AtlasBridge Cross-Chain Relayer',
        category: 'Bridge',
        theme: 'metallic',
        logoUrl: '',
        websiteUrl: 'https://atlasbridge.xyz',
        githubUrl: 'https://github.com/Ollie202/vespar',
        realmTarget: 'gno.land/r/atlasbridge/relayer',
        owner: DEMO_ACCOUNTS.owner,
        rules:
          'In-scope: Merkle proof verification, replay protection, nonce tracking, and mint/burn escrow accounting.',
        severityTiers: 'Critical: $2,000 | High: $800 | Medium: $400 | Low: $160',
        lockedAmount: 200_000_000_000, // 200,000 GNOT (~$8,000)
        initialAmount: 262_500_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400,
        status: 'ACTIVE',
      },
    ],
    reports: [
      {
        id: 1,
        bountyID: 1,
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
        bountyID: 2,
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
        bountyID: 3,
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
        bountyID: 2,
        hacker: DEMO_ACCOUNTS.hacker3,
        commitHash:
          '5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d',
        submittedAt: now - 86400 * 5,
        status: 'Paid',
        revealedText: '',
        paidAmount: 31_250_000_000,
        paidAmountUsd: 1250,
      },
    ],
    disputes: {
      3: {
        reportID: 3,
        bountyID: 3,
        hacker: DEMO_ACCOUNTS.hacker,
        revealedText:
          'AtlasBridge replay bug: relayer nonce is not scoped per source chain ID, allowing cross-chain proof replay to double-mint bridged assets.',
        status: 'RESOLVED',
        resolvedPayout: 2_500_000_000,
        votes: {
          [DEMO_ACCOUNTS.judge1]: { approve: true, payoutAmount: 2_500_000_000 },
          [DEMO_ACCOUNTS.judge2]: { approve: true, payoutAmount: 2_500_000_000 },
        },
      },
    },
  }
}
