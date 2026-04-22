import greatCircle from '@turf/great-circle'
import { featureCollection, point } from '@turf/helpers'
import type { Airport, FlightRoutes } from '../types'

export function buildFlightRoutes(origin: Airport, destinations: Airport[]): FlightRoutes {
  const arcFeatures = destinations.map(dst =>
    greatCircle(
      [origin.lng, origin.lat],
      [dst.lng, dst.lat],
      { npoints: 100, offset: 10 }
    )
  )

  const arcLines = featureCollection(arcFeatures) as FlightRoutes['arcLines']

  const destinationPoints = featureCollection(
    destinations.map(dst =>
      point([dst.lng, dst.lat], { iata: dst.iata, name: dst.name })
    )
  ) as FlightRoutes['destinationPoints']

  return { arcLines, destinationPoints }
}

export function airportsToPoints(airports: Airport[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return featureCollection(
    airports.map(a => point([a.lng, a.lat], { iata: a.iata, name: a.name }))
  ) as GeoJSON.FeatureCollection<GeoJSON.Point>
}
