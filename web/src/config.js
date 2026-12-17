// Vespar Network & Contract Configuration — Gno.land Mainnet (gnoland-1)

export const DEPLOYER_ADDRESS = (
  import.meta.env.VITE_DEPLOYER_ADDRESS || 'g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz'
).trim()
// Official Vespar Lead Mediator (Council Seat #3 on-chain from Block 0) & Support Desk Owner
export const MEDIATOR_ADDRESS = (
  import.meta.env.VITE_MEDIATOR_ADDRESS || 'g1xgh6ug69xzft3x3m7dm7306rvcykjt8mh3vhqa'
).trim()
// Vespar Treasury wallet where the flat 2.5% platform fee is routed atomically on bounty creation
export const TREASURY_ADDRESS = (
  import.meta.env.VITE_TREASURY_ADDRESS || MEDIATOR_ADDRESS
).trim()

const GNOWEB_BASE = (import.meta.env.VITE_GNOWEB_BASE_URL || 'https://gno.land')
  .trim()
  .replace(/\/+$/, '')

const DEFAULT_REALM_PATH = `gno.land/r/${DEPLOYER_ADDRESS}/vespar`
const RESOLVED_REALM_PATH = (import.meta.env.VITE_REALM_PATH || DEFAULT_REALM_PATH).trim()
const RESOLVED_GNOWEB_URL = (
  import.meta.env.VITE_GNOWEB_URL ||
  `${GNOWEB_BASE}/${RESOLVED_REALM_PATH.replace(/^gno\.land\//, '')}`
).trim()

export const NETWORK_CONFIG = {
  name: (import.meta.env.VITE_GNO_NETWORK_NAME || 'Gno.land Mainnet').trim(),
  chainId: (import.meta.env.VITE_GNO_CHAIN_ID || 'gnoland-1').trim(),
  rpcUrl: (import.meta.env.VITE_GNO_RPC_URL || 'https://rpc.gno.land:443').trim(),
  gnowebBaseUrl: GNOWEB_BASE,
  realmPath: RESOLVED_REALM_PATH,
  packagePath: (
    import.meta.env.VITE_PACKAGE_PATH || `gno.land/p/${DEPLOYER_ADDRESS}/vesparseal`
  ).trim(),
  gnowebRealmUrl: RESOLVED_GNOWEB_URL,
}

// Feature Switches:
// - MAINNET_CLEAN_MODE defaults to true on Mainnet (zero placeholder bounties or demo hunters).
// - ONCHAIN_PAUSE_ENABLED defaults to true (PauseBounty/ResumeBounty/TopUpBounty/CancelWithdraw live on gnoland-1).
// - ENFORCE_TRUST_SCORE_GATE stays off until explicitly enabled via VITE_ENFORCE_TRUST_SCORE=true.
export const FEATURE_FLAGS = {
  ENFORCE_TRUST_SCORE_GATE: import.meta.env.VITE_ENFORCE_TRUST_SCORE === 'true' ? true : false,
  MIN_TRUST_SCORE: 25,
  MAINNET_CLEAN_MODE: import.meta.env.VITE_MAINNET_CLEAN === 'false' ? false : true,
  ONCHAIN_PAUSE_ENABLED: import.meta.env.VITE_ONCHAIN_PAUSE === 'false' ? false : true,
}
