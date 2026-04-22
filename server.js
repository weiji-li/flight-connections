import express from 'express'
import fetch from 'node-fetch'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = process.env.PORT || 3001
const AMADEUS_BASE = process.env.AMADEUS_BASE_URL || 'https://test.api.amadeus.com'
const CLIENT_ID = process.env.AMADEUS_CLIENT_ID
const CLIENT_SECRET = process.env.AMADEUS_CLIENT_SECRET

// Load .env.local manually (Vite only loads env for the client bundle)
try {
  const env = readFileSync(join(__dirname, '.env.local'), 'utf8')
  for (const line of env.split('\n')) {
    const [key, ...rest] = line.split('=')
    if (key && rest.length) process.env[key.trim()] = rest.join('=').trim()
  }
} catch {
  // .env.local may not exist in production
}

const amadeusClientId = process.env.AMADEUS_CLIENT_ID || CLIENT_ID
const amadeusClientSecret = process.env.AMADEUS_CLIENT_SECRET || CLIENT_SECRET
const amadeusBase = process.env.AMADEUS_BASE_URL || AMADEUS_BASE

// --- Amadeus token management ---
let tokenCache = { token: null, expiresAt: 0 }

async function getAmadeusToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token
  }
  console.log('[amadeus] fetching new access token')
  const res = await fetch(`${amadeusBase}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: amadeusClientId,
      client_secret: amadeusClientSecret,
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Amadeus auth failed ${res.status}: ${text}`)
  }
  const data = await res.json()
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  }
  return tokenCache.token
}

// --- Destinations cache (24h TTL) ---
const destinationsCache = new Map()
const CACHE_TTL = 24 * 60 * 60 * 1000

const VALID_IATA = /^[A-Z]{3}$/

app.get('/api/destinations/:iata', async (req, res) => {
  const iata = req.params.iata.toUpperCase()
  if (!VALID_IATA.test(iata)) {
    return res.status(400).json({ error: 'Invalid IATA code' })
  }

  const cached = destinationsCache.get(iata)
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL) {
    return res.json({ destinations: cached.destinations })
  }

  if (!amadeusClientId || !amadeusClientSecret) {
    return res.status(503).json({ error: 'Amadeus credentials not configured. Add AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET to .env.local' })
  }

  try {
    const token = await getAmadeusToken()
    const url = `${amadeusBase}/v1/airport/direct-destinations?departureAirportCode=${iata}&max=250`
    console.log(`[amadeus] fetching destinations for ${iata}`)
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
})

// Serve built frontend in production
app.use(express.static(join(__dirname, 'dist')))
app.get('*', (_req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'))
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
