// Vespar Network & Contract Configuration (Defaults to Onyx Testnet; 100% env-switchable for Gno.land Mainnet)

export const DEPLOYER_ADDRESS = (
  import.meta.env.VITE_DEPLOYER_ADDRESS || 'g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz'
).trim()
// Official Vespar Lead Mediator (Council Seat #3 on-chain) & Support Desk Owner
export const MEDIATOR_ADDRESS = (
  import.meta.env.VITE_MEDIATOR_ADDRESS || 'g1xgh6ug69xzft3x3m7dm7306rvcykjt8mh3vhqa'
).trim()
// Vespar Treasury wallet where the flat 2.5% platform fee is routed atomically on bounty creation
export const TREASURY_ADDRESS = (
  import.meta.env.VITE_TREASURY_ADDRESS || MEDIATOR_ADDRESS
).trim()

const GNOWEB_BASE = (import.meta.env.VITE_GNOWEB_BASE_URL || 'https://onyx.testnets.gno.land')
  .trim()
  .replace(/\/+$/, '')

const DEFAULT_REALM_PATH = `gno.land/r/${DEPLOYER_ADDRESS}/v2/vespar`
const RESOLVED_REALM_PATH = (import.meta.env.VITE_REALM_PATH || DEFAULT_REALM_PATH).trim()
const RESOLVED_GNOWEB_URL = (
  import.meta.env.VITE_GNOWEB_URL ||
  `${GNOWEB_BASE}/${RESOLVED_REALM_PATH.replace(/^gno\.land\//, '')}`
).trim()

export const NETWORK_CONFIG = {
  name: (import.meta.env.VITE_GNO_NETWORK_NAME || 'Onyx Testnet').trim(),
  chainId: (import.meta.env.VITE_GNO_CHAIN_ID || 'onyx-1').trim(),
  rpcUrl: (import.meta.env.VITE_GNO_RPC_URL || 'https://rpc.onyx.testnets.gno.land:443').trim(),
  gnowebBaseUrl: GNOWEB_BASE,
  realmPath: RESOLVED_REALM_PATH,
  packagePath: (
    import.meta.env.VITE_PACKAGE_PATH || `gno.land/p/${DEPLOYER_ADDRESS}/vesparseal`
  ).trim(),
  gnowebRealmUrl: RESOLVED_GNOWEB_URL,
}

// Feature Switches:
// - Set VITE_ENFORCE_TRUST_SCORE=true on Mainnet to strictly gate submissions below MIN_TRUST_SCORE.
// - Set VITE_MAINNET_CLEAN=true on Mainnet to hide hackathon showcase bounties/hunters and show ONLY live Mainnet data.
export const FEATURE_FLAGS = {
  ENFORCE_TRUST_SCORE_GATE: import.meta.env.VITE_ENFORCE_TRUST_SCORE === 'true' ? true : false,
  MIN_TRUST_SCORE: 25,
  MAINNET_CLEAN_MODE: import.meta.env.VITE_MAINNET_CLEAN === 'true' ? true : false,
  ONCHAIN_PAUSE_ENABLED:
    import.meta.env.VITE_ONCHAIN_PAUSE === 'true' ||
    import.meta.env.VITE_MAINNET_CLEAN === 'true',
}
