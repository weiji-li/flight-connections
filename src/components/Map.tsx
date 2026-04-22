import { useMemo } from 'react'
import MapGL, { Source, Layer, Marker, NavigationControl } from 'react-map-gl'
import type { LayerProps } from 'react-map-gl'
import type { Airport, FlightRoutes } from '../types'
import { airportsToPoints } from '../utils/geo'
import 'mapbox-gl/dist/mapbox-gl.css'

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN

const emptyFC: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

const allAirportsLayer: LayerProps = {
  id: 'all-airports',
  type: 'circle',
  paint: {
    'circle-radius': 2,
    'circle-color': '#ffffff',
    'circle-opacity': 0.25,
  },
}

const routeLinesLayer: LayerProps = {
  id: 'route-lines',
  type: 'line',
  paint: {
    'line-color': '#4a90e2',
    'line-width': 0.8,
    'line-opacity': 0.65,
  },
  layout: {
    'line-cap': 'round',
    'line-join': 'round',
  },
}

const destDotsLayer: LayerProps = {
  id: 'dest-dots',
  type: 'circle',
  paint: {
    'circle-radius': 4,
    'circle-color': '#4a90e2',
    'circle-opacity': 0.9,
    'circle-stroke-width': 1,
    'circle-stroke-color': '#ffffff',
  },
}

interface MapProps {
  allAirports: Airport[]
  flightRoutes: FlightRoutes | null
  selectedAirport: Airport | null
}

export function Map({ allAirports, flightRoutes, selectedAirport }: MapProps) {
  const allAirportPoints = useMemo(() => airportsToPoints(allAirports), [allAirports])

  if (!MAPBOX_TOKEN) {
    return (
      <div className="map-error">
        Missing <code>VITE_MAPBOX_TOKEN</code> in <code>.env.local</code>
      </div>
    )
  }

  return (
    <MapGL
      mapboxAccessToken={MAPBOX_TOKEN}
      initialViewState={{ longitude: 0, latitude: 20, zoom: 1.5 }}
      style={{ width: '100%', height: '100vh' }}
      mapStyle="mapbox://styles/mapbox/dark-v11"
      // @ts-expect-error — projection is supported in mapbox-gl v2.9+ but not in types
      projection="globe"
    >
      <NavigationControl position="bottom-right" />

      <Source id="all-airports-src" type="geojson" data={allAirportPoints}>
        <Layer {...allAirportsLayer} />
      </Source>

      <Source
        id="route-lines-src"
        type="geojson"
        data={flightRoutes?.arcLines ?? emptyFC}
      >
        <Layer {...routeLinesLayer} />
      </Source>

      <Source
        id="dest-dots-src"
        type="geojson"
        data={flightRoutes?.destinationPoints ?? emptyFC}
      >
        <Layer {...destDotsLayer} />
      </Source>

      {selectedAirport && (
        <Marker
          longitude={selectedAirport.lng}
          latitude={selectedAirport.lat}
          anchor="center"
        >
          <div className="origin-marker" />
        </Marker>
      )}
    </MapGL>
  )
}
