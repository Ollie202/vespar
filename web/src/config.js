// Vespar Network & Contract Configuration — Onyx Testnet (onyx-1)

export const DEPLOYER_ADDRESS = 'g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz'

export const NETWORK_CONFIG = {
  name: 'Onyx Testnet',
  chainId: import.meta.env.VITE_GNO_CHAIN_ID || 'onyx-1',
  rpcUrl: import.meta.env.VITE_GNO_RPC_URL || 'https://rpc.onyx.testnets.gno.land:443',
  gnowebBaseUrl: 'https://onyx.testnets.gno.land',
  realmPath:
    import.meta.env.VITE_REALM_PATH ||
    `gno.land/r/${DEPLOYER_ADDRESS}/vespar`,
  packagePath:
    import.meta.env.VITE_PACKAGE_PATH ||
    `gno.land/p/${DEPLOYER_ADDRESS}/vesparseal`,
  gnowebRealmUrl:
    import.meta.env.VITE_GNOWEB_URL ||
    `https://onyx.testnets.gno.land/r/${DEPLOYER_ADDRESS}/vespar`,
}
