import fetch from 'node-fetch'
import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(__dirname, '..', 'public', 'data')

const AIRPORTS_CSV_URL =
  'https://davidmegginson.github.io/ourairports-data/airports.csv'

function parseCSVLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  for (const ch of line) {
    if (ch === '"') { inQuotes = !inQuotes; continue }
    if (ch === ',' && !inQuotes) { result.push(current.trim()); current = ''; continue }
    current += ch
  }
  result.push(current.trim())
  return result
}

const VALID_IATA = /^[A-Z]{3}$/

async function main() {
  console.log('Fetching airports from OurAirports...')
  const res = await fetch(AIRPORTS_CSV_URL)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const text = await res.text()

  const lines = text.split('\n')
  const header = parseCSVLine(lines[0])

  const idxType = header.indexOf('type')
  const idxName = header.indexOf('name')
  const idxLat  = header.indexOf('latitude_deg')
  const idxLng  = header.indexOf('longitude_deg')
  const idxMuni = header.indexOf('municipality')
  const idxCountry = header.indexOf('iso_country')
  const idxIata = header.indexOf('iata_code')

  const KEEP_TYPES = new Set(['large_airport', 'medium_airport'])

  const airports = []
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const cols = parseCSVLine(line)
    const type = cols[idxType]
    const iata = cols[idxIata]
    if (!KEEP_TYPES.has(type)) continue
    if (!VALID_IATA.test(iata)) continue
    const lat = parseFloat(cols[idxLat])
    const lng = parseFloat(cols[idxLng])
    if (isNaN(lat) || isNaN(lng)) continue
    airports.push({
      iata,
      name: cols[idxName],
      municipality: cols[idxMuni] || '',
      country: cols[idxCountry],
      lat,
      lng,
    })
  }

  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(join(OUT_DIR, 'airports.json'), JSON.stringify(airports))
  console.log(`Saved ${airports.length} airports to public/data/airports.json`)
}

main().catch(err => { console.error(err); process.exit(1) })
