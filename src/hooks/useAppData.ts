import { useState, useEffect } from 'react'
import type { Airport, AppData } from '../types'

interface UseAppDataResult {
  data: AppData | null
  loading: boolean
  error: string | null
}

export function useAppData(): UseAppDataResult {
  const [state, setState] = useState<UseAppDataResult>({
    data: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    fetch('/data/airports.json')
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load airports: ${r.status}`)
        return r.json() as Promise<Airport[]>
      })
      .then(airports => {
        const airportsByIata = new Map<string, Airport>()
        for (const a of airports) airportsByIata.set(a.iata, a)
        setState({ data: { airports, airportsByIata }, loading: false, error: null })
      })
      .catch(err => {
        setState({ data: null, loading: false, error: err.message })
      })
  }, [])

  return state
}
