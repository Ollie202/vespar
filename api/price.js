// Vercel Serverless Function: /api/price
// Redundant live GNOT/USD spot price oracle (MEXC GNOTUSDT + CoinGecko gno-land) with 60s edge cache.
// Eliminates browser CORS issues and prevents 24x fallback errors on Mainnet real-money escrow locks.

const FALLBACK_PRICE_USD = 0.041

async function fetchCoinGecko() {
  const res = await fetch(
    'https://api.coingecko.com/api/v3/simple/price?ids=gno-land&vs_currencies=usd',
    { signal: AbortSignal.timeout(4500) }
  )
  if (!res.ok) return null
  const json = await res.json()
  const p = json?.['gno-land']?.usd
  return typeof p === 'number' && p > 0 ? { priceUsd: p, source: 'CoinGecko' } : null
}

async function fetchMexc() {
  const res = await fetch('https://api.mexc.com/api/v3/ticker/price?symbol=GNOTUSDT', {
    signal: AbortSignal.timeout(4500),
  })
  if (!res.ok) return null
  const json = await res.json()
  const p = parseFloat(json?.price)
  return Number.isFinite(p) && p > 0 ? { priceUsd: p, source: 'MEXC' } : null
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300')

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const [mexc, cg] = await Promise.all([
    fetchMexc().catch(() => null),
    fetchCoinGecko().catch(() => null),
  ])

  const live = mexc || cg
  if (live) {
    return res.status(200).json({
      ok: true,
      priceUsd: live.priceUsd,
      isLive: true,
      source: live.source,
      updatedAt: Math.floor(Date.now() / 1000),
    })
  }

  return res.status(200).json({
    ok: true,
    priceUsd: FALLBACK_PRICE_USD,
    isLive: false,
    source: 'Reference',
    updatedAt: Math.floor(Date.now() / 1000),
  })
}
