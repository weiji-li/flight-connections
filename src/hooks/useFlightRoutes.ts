import { useState, useEffect } from 'react'
import type { AppData, FlightRoutes } from '../types'
import { buildFlightRoutes } from '../utils/geo'

interface UseFlightRoutesResult {
  flightRoutes: FlightRoutes | null
  loading: boolean
  destinationCount: number
}

export function useFlightRoutes(
  selectedIata: string | null,
  data: AppData | null
): UseFlightRoutesResult {
  const [state, setState] = useState<UseFlightRoutesResult>({
    flightRoutes: null,
    loading: false,
    destinationCount: 0,
  })

  useEffect(() => {
    if (!selectedIata || !data) {
      setState({ flightRoutes: null, loading: false, destinationCount: 0 })
      return
    }

    setState(s => ({ ...s, loading: true }))

    fetch(`/api/destinations/${selectedIata}`)
      .then(r => {
        if (!r.ok) throw new Error(`API error ${r.status}`)
        return r.json() as Promise<{ destinations: { iata: string; name: string }[] }>
      })
      .then(({ destinations }) => {
        const origin = data.airportsByIata.get(selectedIata)
        if (!origin) {
          setState({ flightRoutes: null, loading: false, destinationCount: 0 })
          return
        }

        const destAirports = destinations
          .map(d => data.airportsByIata.get(d.iata))
          .filter((a): a is NonNullable<typeof a> => a !== undefined)

        const flightRoutes = buildFlightRoutes(origin, destAirports)
        setState({ flightRoutes, loading: false, destinationCount: destAirports.length })
      })
      .catch(err => {
        console.error('Failed to fetch destinations:', err)
        setState({ flightRoutes: null, loading: false, destinationCount: 0 })
      })
  }, [selectedIata, data])

  return state
}
