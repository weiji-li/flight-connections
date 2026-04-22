// Vercel serverless function: GET /api/destinations/:iata
// Proxies Amadeus /v1/airport/direct-destinations with server-side token + in-memory cache

const AMADEUS_BASE = process.env.AMADEUS_BASE_URL || 'https://test.api.amadeus.com'
const CLIENT_ID = process.env.AMADEUS_CLIENT_ID
const CLIENT_SECRET = process.env.AMADEUS_CLIENT_SECRET

// In-memory cache (lives for the lifetime of this serverless function instance)
const destinationsCache = new Map()
const CACHE_TTL = 24 * 60 * 60 * 1000

let tokenCache = { token: null, expiresAt: 0 }

async function getAmadeusToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token
  }
  const res = await fetch(`${AMADEUS_BASE}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }),
  })
  if (!res.ok) {
    throw new Error(`Amadeus auth failed: ${res.status}`)
  }
  const data = await res.json()
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  }
  return tokenCache.token
}

const VALID_IATA = /^[A-Z]{3}$/

export default async function handler(req, res) {
  const iata = (req.query.iata || '').toUpperCase()

  if (!VALID_IATA.test(iata)) {
    return res.status(400).json({ error: 'Invalid IATA code' })
  }

  const cached = destinationsCache.get(iata)
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL) {
    return res.json({ destinations: cached.destinations })
  }

  if (!CLIENT_ID || !CLIENT_SECRET) {
    return res.status(503).json({
      error: 'Amadeus credentials not configured. Set AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET in Vercel env vars.',
    })
  }

  try {
    const token = await getAmadeusToken()
    const url = `${AMADEUS_BASE}/v1/airport/direct-destinations?departureAirportCode=${iata}&max=250`
    const apiRes = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (apiRes.status === 404) {
      destinationsCache.set(iata, { destinations: [], cachedAt: Date.now() })
      return res.json({ destinations: [] })
    }

    if (!apiRes.ok) {
      const text = await apiRes.text()
      throw new Error(`Amadeus API ${apiRes.status}: ${text}`)
    }

    const data = await apiRes.json()
    const destinations = (data.data || []).map(d => ({
      iata: d.iataCode,
      name: d.name || d.iataCode,
    }))

    destinationsCache.set(iata, { destinations, cachedAt: Date.now() })
    res.json({ destinations })
  } catch (err) {
    console.error('[amadeus] error:', err.message)
    res.status(502).json({ error: err.message })
  }
}
