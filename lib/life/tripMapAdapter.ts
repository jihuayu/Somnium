/**
 * Adapter layer aligning Somnium Life public DTOs with `@hyoban/trip-map` (v0.1.0, MIT).
 *
 * Keeps Somnium's database and API DTOs decoupled from the map player's wire format:
 * - Locations with `hidden` policy never enter `places`, `stops`, or `legs`.
 * - City-level locations use only the audited city center supplied by Atrium.
 * - Disconnected route legs (caused by hidden or withdrawn intermediate stops)
 *   are NEVER bridged automatically; playback is disabled and falls back to the
 *   stop list when a hidden gap would otherwise be connected.
 */

import { isSafeLifeInternalPath } from './routes'
import type {
  PublicMapPlace,
  PublicMapResponse,
  PublicMoment,
  PublicRouteLeg,
  PublicTripDetail,
  PublicTripSummary
} from './types'

export type Coordinates = readonly [number, number]

export const YEAR_COLORS = [
  '#2563eb',
  '#0f766e',
  '#b45309',
  '#7c3aed',
  '#be123c',
  '#4d7c0f'
] as const

export interface TripMapLocationDef {
  latitude: number
  longitude: number
  name: string
  detail?: string
}

export interface TripMapTripDef {
  id: string
  start: string
  end: string
  title: string
}

export interface TripMapPlaceMarker {
  id: string
  name: string
  latitude: number
  longitude: number
  count: number
  firstYear: number
  years: number[]
  months: string[]
  monthCounts: number[]
  color: string
  kind?: string
  detail?: string
  photo?: string
}

export interface TripMapTripSummary {
  id: string
  slug: string
  title: string
  start: string
  end: string
  years: number[]
  color: string
  places: string[]
  segments: ReadonlyArray<ReadonlyArray<Coordinates>>
}

export interface TripMapImage {
  alt: string
  height: number
  src: string
  srcset: string
  thumbnail: string
  width: number
}

export interface TripMapStopPlace {
  latitude: number
  longitude: number
  name: string
}

export interface TripMapDataStop {
  id: string
  anchor: string
  dateKey: string
  day: number
  href?: string
  images: TripMapImage[]
  places: TripMapStopPlace[]
  text: string
  time?: string
  waypoints: Array<TripMapStopPlace & { dateKey: string; day: number; time?: string }>
}

export interface TripMapDataLeg {
  id: string
  fromStopId: string
  toStopId: string
  line: ReadonlyArray<Coordinates> | null
  mode: string
  inferred: boolean
  distanceKm?: number
}

export interface TripMapPlaybackData {
  id: string
  title: string
  start: string
  end: string
  dayCount: number
  covers: TripMapImage[]
  stops: TripMapDataStop[]
  legs: TripMapDataLeg[]
  /** When true, intermediate stops were hidden/withdrawn and playback must fall back to stop list. */
  playbackDisabled: boolean
  playbackDisabledReason?: string
}

export interface BuiltTripModel {
  definition: TripMapTripDef
  stops: TripMapDataStop[]
  legs: TripMapDataLeg[]
  hasHiddenGap: boolean
}

export function defineLocations<T extends Record<string, TripMapLocationDef>>(locations: T): T {
  return locations
}

export function defineTrips<T extends ReadonlyArray<TripMapTripDef>>(trips: T): T {
  return trips
}

export function getYearColor(year: number): string {
  const index = Math.abs(Math.floor(year)) % YEAR_COLORS.length
  return YEAR_COLORS[index] || YEAR_COLORS[0]
}

function hasValidCoordinates(lat: number | undefined | null, lng: number | undefined | null): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  )
}

export function toTripMapPlaceMarkers(places: ReadonlyArray<PublicMapPlace>): TripMapPlaceMarker[] {
  return places
    .filter(place => hasValidCoordinates(place.lat, place.lng))
    .map(place => {
      const years = [...place.years].sort((a, b) => b - a)
      const firstYear = years.length ? years[years.length - 1] : new Date().getUTCFullYear()
      return {
        id: place.id,
        name: place.label,
        latitude: place.lat,
        longitude: place.lng,
        count: place.count,
        firstYear,
        years,
        months: place.months,
        monthCounts: place.monthCounts,
        color: getYearColor(firstYear),
        kind: place.kind,
        detail: place.level === 'city' ? `城市 · ${place.city}` : place.city,
        photo: place.thumbUrl || undefined
      }
    })
}

export function getTripSummary(
  trip: Pick<PublicTripSummary, 'id' | 'slug' | 'title' | 'startDate' | 'endDate' | 'years'>,
  segments: ReadonlyArray<ReadonlyArray<Coordinates>> = [],
  placeIds: string[] = []
): TripMapTripSummary {
  const primaryYear = trip.years[0] ?? (Number(trip.startDate.slice(0, 4)) || 2026)
  return {
    id: trip.id,
    slug: trip.slug,
    title: trip.title,
    start: trip.startDate,
    end: trip.endDate,
    years: trip.years,
    color: getYearColor(primaryYear),
    places: placeIds,
    segments
  }
}

export function toTripMapOverview(mapData: PublicMapResponse): {
  places: TripMapPlaceMarker[]
  trips: TripMapTripSummary[]
  clustered: boolean
  years: number[]
} {
  return {
    places: toTripMapPlaceMarkers(mapData.places),
    trips: mapData.trips.map(trip =>
      getTripSummary(
        {
          id: trip.id,
          slug: trip.slug,
          title: trip.title,
          startDate: trip.startDate,
          endDate: trip.endDate,
          years: trip.years
        },
        trip.segments
      )
    ),
    clustered: mapData.clustered,
    years: mapData.years
  }
}

/**
 * Checks whether a trip's visible stops and legs contain a hidden/withdrawn gap.
 * Legs referencing non-visible stops are dropped; if visible stops exist without
 * a contiguous leg chain or the backend flags `hasDisconnectedGap`, playback is disabled
 * so the player never draws an inferred line across hidden stops.
 */
export function detectDisconnectedHiddenGap(
  visibleMomentIds: ReadonlyArray<string>,
  legs: ReadonlyArray<PublicRouteLeg>,
  explicitGapFlag = false
): { hasHiddenGap: boolean; visibleLegs: PublicRouteLeg[] } {
  const visibleSet = new Set(visibleMomentIds)
  const visibleLegs = legs.filter(
    leg => visibleSet.has(leg.fromMomentId) && visibleSet.has(leg.toMomentId) && leg.fromMomentId !== leg.toMomentId
  )

  if (explicitGapFlag) {
    return { hasHiddenGap: true, visibleLegs }
  }

  if (legs.length > visibleLegs.length) {
    return { hasHiddenGap: true, visibleLegs }
  }

  if (visibleMomentIds.length >= 3 && visibleLegs.length > 0 && visibleLegs.length < visibleMomentIds.length - 1) {
    return { hasHiddenGap: true, visibleLegs }
  }

  return { hasHiddenGap: false, visibleLegs }
}

function toDayIndex(startDate: string, localDay: string): number {
  const start = Date.parse(`${startDate}T00:00:00Z`)
  const current = Date.parse(`${localDay}T00:00:00Z`)
  if (!Number.isFinite(start) || !Number.isFinite(current)) return 1
  return Math.max(1, Math.floor((current - start) / 86_400_000) + 1)
}

export function buildTrip(detail: PublicTripDetail): BuiltTripModel {
  const definition: TripMapTripDef = {
    id: detail.id,
    start: detail.startDate,
    end: detail.endDate,
    title: detail.title
  }

  const orderedMoments = [...detail.moments].sort(
    (a, b) => a.localDay.localeCompare(b.localDay) || a.id.localeCompare(b.id)
  )

  const stops: TripMapDataStop[] = orderedMoments.map(moment => {
    const places: TripMapStopPlace[] =
      moment.location && hasValidCoordinates(moment.location.lat, moment.location.lng)
        ? [
            {
              latitude: moment.location.lat as number,
              longitude: moment.location.lng as number,
              name: moment.location.label
            }
          ]
        : []

    const href = `/life/m/${encodeURIComponent(moment.id)}`
    return {
      id: moment.id,
      anchor: `moment-${moment.id}`,
      dateKey: moment.localDay,
      day: toDayIndex(detail.startDate, moment.localDay),
      href: isSafeLifeInternalPath(href) ? href : undefined,
      images: moment.photos.map(photo => ({
        alt: photo.alt || photo.caption || moment.body.slice(0, 40) || '照片',
        height: photo.height,
        width: photo.width,
        src: photo.displayUrl,
        srcset: `${photo.thumbUrl} 480w, ${photo.displayUrl} 1600w`,
        thumbnail: photo.thumbUrl
      })),
      places,
      text: moment.body,
      time: moment.occurredTime || undefined,
      waypoints: []
    }
  })

  const visibleGeoMomentIds = stops
    .filter(stop => stop.places.length > 0)
    .map(stop => stop.id)

  const { hasHiddenGap, visibleLegs } = detectDisconnectedHiddenGap(
    visibleGeoMomentIds,
    detail.legs,
    Boolean(detail.hasDisconnectedGap)
  )

  const legs: TripMapDataLeg[] = visibleLegs.map(leg => ({
    id: leg.id,
    fromStopId: leg.fromMomentId,
    toStopId: leg.toMomentId,
    line: leg.geometry ?? null,
    mode: leg.mode,
    inferred: leg.source === 'inferred',
    distanceKm:
      leg.source !== 'inferred' && typeof leg.distanceM === 'number' && leg.distanceM > 0
        ? Math.round((leg.distanceM / 1000) * 10) / 10
        : undefined
  }))

  return {
    definition,
    stops,
    legs,
    hasHiddenGap
  }
}

export function shapeTripData(detail: PublicTripDetail): TripMapPlaybackData {
  const built = buildTrip(detail)
  const covers: TripMapImage[] = []
  if (detail.cover) {
    covers.push({
      alt: detail.cover.alt || detail.title,
      height: detail.cover.height,
      width: detail.cover.width,
      src: detail.cover.displayUrl,
      srcset: `${detail.cover.thumbUrl} 480w, ${detail.cover.displayUrl} 1600w`,
      thumbnail: detail.cover.thumbUrl
    })
  }

  const dayCount = Math.max(
    1,
    built.stops.reduce((max, stop) => Math.max(max, stop.day), 1)
  )

  const geoStops = built.stops.filter(stop => stop.places.length > 0)
  const playbackDisabled = built.hasHiddenGap || geoStops.length === 0
  const playbackDisabledReason = built.hasHiddenGap
    ? '该旅程包含已隐藏或已撤回的站点，为保护位置隐私已关闭连续路线回放，请使用分站列表浏览。'
    : geoStops.length === 0
      ? '该旅程暂无可公开坐标站点，已切换为纯文字时间线。'
      : undefined

  return {
    id: detail.id,
    title: detail.title,
    start: detail.startDate,
    end: detail.endDate,
    dayCount,
    covers,
    stops: built.stops,
    legs: playbackDisabled ? [] : built.legs,
    playbackDisabled,
    playbackDisabledReason
  }
}

/**
 * Computes safe SVG bounding-box projection for the lightweight fallback map
 * when Mapbox GL / WebGL is unavailable.
 */
export function projectFallbackPoints(
  points: ReadonlyArray<{ id: string; label: string; lat: number; lng: number }>
): Array<{ id: string; label: string; x: number; y: number }> {
  if (points.length === 0) return []
  if (points.length === 1) {
    return [{ id: points[0].id, label: points[0].label, x: 50, y: 50 }]
  }

  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity
  for (const pt of points) {
    if (pt.lat < minLat) minLat = pt.lat
    if (pt.lat > maxLat) maxLat = pt.lat
    if (pt.lng < minLng) minLng = pt.lng
    if (pt.lng > maxLng) maxLng = pt.lng
  }

  const latSpan = Math.max(0.01, maxLat - minLat)
  const lngSpan = Math.max(0.01, maxLng - minLng)

  return points.map(pt => ({
    id: pt.id,
    label: pt.label,
    x: 10 + ((pt.lng - minLng) / lngSpan) * 80,
    y: 90 - ((pt.lat - minLat) / latSpan) * 80
  }))
}
