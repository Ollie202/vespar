// Vespar Network & Contract Configuration — Onyx Testnet (onyx-1)

export const DEPLOYER_ADDRESS = 'g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz'
// Official Vespar Lead Mediator (Council Seat #3 on-chain) & Support Desk Owner
export const MEDIATOR_ADDRESS = (
  import.meta.env.VITE_MEDIATOR_ADDRESS || 'g1xgh6ug69xzft3x3m7dm7306rvcykjt8mh3vhqa'
).trim()
// Vespar Treasury wallet where the flat 2.5% platform fee is routed atomically on bounty creation
export const TREASURY_ADDRESS = (
  import.meta.env.VITE_TREASURY_ADDRESS || MEDIATOR_ADDRESS
).trim()

export const NETWORK_CONFIG = {
  name: 'Onyx Testnet',
  chainId: (import.meta.env.VITE_GNO_CHAIN_ID || 'onyx-1').trim(),
  rpcUrl: (import.meta.env.VITE_GNO_RPC_URL || 'https://rpc.onyx.testnets.gno.land:443').trim(),
  gnowebBaseUrl: 'https://onyx.testnets.gno.land',
  realmPath: (
    import.meta.env.VITE_REALM_PATH ||
    `gno.land/r/${DEPLOYER_ADDRESS}/v2/vespar`
  ).trim(),
  packagePath: (
    import.meta.env.VITE_PACKAGE_PATH ||
    `gno.land/p/${DEPLOYER_ADDRESS}/vesparseal`
  ).trim(),
  gnowebRealmUrl: (
    import.meta.env.VITE_GNOWEB_URL ||
    `https://onyx.testnets.gno.land/r/${DEPLOYER_ADDRESS}/v2/vespar`
  ).trim(),
}

// Feature Switches — flip ENFORCE_TRUST_SCORE_GATE to true (or set VITE_ENFORCE_TRUST_SCORE=true)
// when launching on Mainnet to strictly block submissions from accounts below MIN_TRUST_SCORE.
export const FEATURE_FLAGS = {
  ENFORCE_TRUST_SCORE_GATE: import.meta.env.VITE_ENFORCE_TRUST_SCORE === 'true' ? true : false,
  MIN_TRUST_SCORE: 25,
}
