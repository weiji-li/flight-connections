export interface Airport {
  iata: string
  name: string
  municipality: string
  country: string
  lat: number
  lng: number
}

export interface AppData {
  airports: Airport[]
  airportsByIata: Map<string, Airport>
}

export interface FlightRoutes {
  arcLines: GeoJSON.FeatureCollection<GeoJSON.LineString | GeoJSON.MultiLineString>
  destinationPoints: GeoJSON.FeatureCollection<GeoJSON.Point>
}
