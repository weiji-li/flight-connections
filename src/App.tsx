import { useState } from 'react'
import { Map } from './components/Map'
import { SearchBar } from './components/SearchBar'
import { useAppData } from './hooks/useAppData'
import { useFlightRoutes } from './hooks/useFlightRoutes'

export default function App() {
  const [selectedIata, setSelectedIata] = useState<string | null>(null)
  const { data, loading, error } = useAppData()

  const selectedAirport = selectedIata
    ? (data?.airportsByIata.get(selectedIata) ?? null)
    : null

  const { flightRoutes, loading: routesLoading, destinationCount } = useFlightRoutes(
    selectedIata,
    data
  )

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <Map
        allAirports={data?.airports ?? []}
        flightRoutes={flightRoutes}
        selectedAirport={selectedAirport}
      />

      <div className="overlay-top">
        <div className="brand">✈ Flight Connections</div>
        <SearchBar airports={data?.airports ?? []} onSelect={setSelectedIata} />
        {selectedAirport && (
          <div className="route-info">
            {routesLoading ? (
              <span className="route-info-loading">Loading routes…</span>
            ) : (
              <span>
                <strong>{destinationCount}</strong> direct destinations from{' '}
                <strong>{selectedAirport.iata}</strong> — {selectedAirport.name}
              </span>
            )}
          </div>
        )}
      </div>

      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
          <span>Loading airports…</span>
        </div>
      )}

      {error && (
        <div className="error-banner">Failed to load airport data: {error}</div>
      )}
    </div>
  )
}
