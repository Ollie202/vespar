export const REALM_PATH = 'gno.land/r/parley'
export const GNOWEB_URL = 'http://127.0.0.1:8888/r/parley'
export const UGNOT_PER_GNOT = 1_000_000
export const WITHDRAW_TIMELOCK_SEC = 7 * 24 * 60 * 60

export const DEMO_ACCOUNTS = {
  owner: 'g147re0s6qu3pa0j3fvr5dwen3cn6hxa4l2e3f3r',
  hacker: 'g1qy5pzlu4j34cxkc06mzc7e29qq3x043pmpw4wu',
  judge1: 'g19yfacw76szueehfcam6v0y9we5utl9uk8yxak2',
  judge2: 'g1vcjgavfuaut3px2sqafg5z2ddxkkd9ee99a964',
  judge3: 'g12zqspf300hqxx6df65fycpsfhd76rmtmflftmy',
}

export async function sha256Hex(text) {
  const data = new TextEncoder().encode(text)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function formatGNOT(ugnot) {
  const whole = Math.floor(ugnot / UGNOT_PER_GNOT)
  const frac = Math.abs(ugnot % UGNOT_PER_GNOT)
  if (frac === 0) return `${whole} GNOT`
  const fracStr = String(frac).padStart(6, '0').replace(/0+$/, '')
  return `${whole}.${fracStr} GNOT`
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
    throw new Error('Adena Wallet extension not detected. Use Demo Mode or install Adena.')
  }
  await window.adena.AddEstablish('Parley — Bug Hunter Escrow')
  const account = await window.adena.GetAccount()
  if (account?.status === 'success' && account?.data?.address) {
    return account.data.address
  }
  throw new Error(account?.message || 'Failed to connect Adena Wallet')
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
    memo: `Parley: ${func}`,
  })
  if (res?.status !== 'success') {
    throw new Error(res?.message || `Transaction ${func} rejected`)
  }
  return res
}

export async function checkLocalGnodevStatus() {
  try {
    const res = await fetch('/gno-rpc/status', { signal: AbortSignal.timeout(2000) })
    if (!res.ok) return { online: false }
    const json = await res.json()
    return {
      online: true,
      chainId: json?.result?.node_info?.network || 'dev',
      height: json?.result?.sync_info?.latest_block_height || '0',
    }
  } catch {
    return { online: false }
  }
}

export function createInitialDemoState() {
  const now = Math.floor(Date.now() / 1000)
  return {
    nextBountyID: 4,
    nextReportID: 4,
    judges: [DEMO_ACCOUNTS.judge1, DEMO_ACCOUNTS.judge2, DEMO_ACCOUNTS.judge3],
    ownerPaidOnTime: {
      [DEMO_ACCOUNTS.owner]: 1,
    },
    hackerEarnings: {
      [DEMO_ACCOUNTS.hacker]: 40_000_000,
    },
    bounties: [
      {
        id: 1,
        title: 'FluxDEX AMM & Router',
        category: 'DEX',
        theme: 'orange',
        owner: DEMO_ACCOUNTS.owner,
        rules:
          'In-scope: constant-product pool math, swap router, and LP share minting/burning. Out-of-scope: frontend UI and off-chain indexers.',
        severityTiers: 'Critical: 30 GNOT | High: 15 GNOT | Medium: 5 GNOT',
        lockedAmount: 35_000_000,
        initialAmount: 50_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 3,
        status: 'ACTIVE',
      },
      {
        id: 2,
        title: 'AgoraDAO Treasury & Governance',
        category: 'DAO',
        theme: 'purple',
        owner: DEMO_ACCOUNTS.owner,
        rules:
          'In-scope: proposal execution, quorum calculation, timelock bypasses, and treasury spend guards.',
        severityTiers: 'Critical: 25 GNOT | High: 10 GNOT | Medium: 3 GNOT',
        lockedAmount: 35_000_000,
        initialAmount: 35_000_000,
        withdrawRequestedAt: 0,
        createdAt: now - 86400 * 2,
        status: 'ACTIVE',
      },
      {
        id: 3,
        title: 'AtlasBridge Cross-Chain Relayer',
        category: 'Bridge',
        theme: 'metallic',
        owner: DEMO_ACCOUNTS.owner,
        rules:
          'In-scope: Merkle proof verification, replay protection, nonce tracking, and mint/burn escrow accounting.',
        severityTiers: 'Critical: 50 GNOT | High: 25 GNOT | Medium: 5 GNOT',
        lockedAmount: 55_000_000,
        initialAmount: 80_000_000,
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
        paidAmount: 15_000_000,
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
        paidAmount: 25_000_000,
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
        resolvedPayout: 25_000_000,
        votes: {
          [DEMO_ACCOUNTS.judge1]: { approve: true, payoutAmount: 25_000_000 },
          [DEMO_ACCOUNTS.judge2]: { approve: true, payoutAmount: 25_000_000 },
        },
      },
    },
  }
}
