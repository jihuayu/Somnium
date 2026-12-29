import 'server-only'
import dns from 'node:dns'
import net from 'node:net'
import { buildLifeMediaProxyPath } from '@/lib/life/routes'
import type {
  LifeEnvelope,
  LifeMediaVariant,
  LifeMomentKind,
  LifePageMeta,
  LifeRevisitChoice,
  LifeRouteMode,
  LifeRouteSource,
  PublicCalendarDay,
  PublicCalendarResponse,
  PublicDish,
  PublicLocation,
  PublicMapPlace,
  PublicMapResponse,
  PublicMapTripLine,
  PublicMeal,
  PublicMoment,
  PublicPhoto,
  PublicRestaurantDetail,
  PublicRestaurantSummary,
  PublicRouteLeg,
  PublicTripDetail,
  PublicTripRef,
  PublicTripSummary
} from '@/lib/life/types'

try {
  dns.setDefaultResultOrder('ipv4first')
  net.setDefaultAutoSelectFamily?.(false)
} catch {
  // Ignore if unsupported by the current runtime.
}

const DEFAULT_REQUEST_TIMEOUT_MS = 10_000
const DEFAULT_PAGE_LIMIT = 20
const MAX_PAGE_LIMIT = 50

const VALID_KINDS = new Set<LifeMomentKind>(['note', 'meal', 'stop'])
const VALID_REVISITS = new Set<LifeRevisitChoice>(['yes', 'maybe', 'no'])
const VALID_ROUTE_MODES = new Set<LifeRouteMode>([
  'walk',
  'rail',
  'flight',
  'road',
  'ferry',
  'bike',
  'bus',
  'metro',
  'unknown'
])
const VALID_ROUTE_SOURCES = new Set<LifeRouteSource>(['manual', 'inferred', 'recorded'])

export class AtriumLifeApiError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId: string

  constructor(
    message: string,
    { status, code = '', requestId = '' }: { status: number; code?: string; requestId?: string }
  ) {
    super(message)
    this.name = 'AtriumLifeApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
  }
}

export class AtriumLifeResponseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AtriumLifeResponseError'
  }
}

export function isAtriumLifeNotFoundError(error: unknown): error is AtriumLifeApiError {
  return error instanceof AtriumLifeApiError && error.status === 404
}

export function isLifePublicEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const flag = `${env.LIFE_PUBLIC_ENABLED ?? ''}`.trim().toLowerCase()
  if (flag === '0' || flag === 'false' || flag === 'off') return false
  return true
}

export function getAtriumLifeApiUrl(env: Record<string, string | undefined> = process.env): string {
  const explicit = `${env.ATRIUM_LIFE_API_URL || ''}`.trim()
  let candidate = explicit
  if (!candidate) {
    const blogUrl = `${env.ATRIUM_BLOG_API_URL || ''}`.trim()
    if (blogUrl) {
      candidate = blogUrl.replace(/\/api\/v1\/blog\/?$/, '/api/v1/life')
    }
  }
  if (!candidate) {
    throw new AtriumLifeResponseError('Missing required environment variable: ATRIUM_LIFE_API_URL')
  }

  try {
    const url = new URL(candidate)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error('unsupported protocol')
    }
    if (url.username || url.password || url.search || url.hash) {
      throw new Error('unsafe URL')
    }
    return url.toString().replace(/\/+$/, '')
  } catch {
    throw new AtriumLifeResponseError('Invalid ATRIUM_LIFE_API_URL')
  }
}

export function isAtriumLifeConfigured(env: Record<string, string | undefined> = process.env): boolean {
  if (!isLifePublicEnabled(env)) return false
  try {
    getAtriumLifeApiUrl(env)
    return true
  } catch {
    return false
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function asOptionalString(value: unknown): string | undefined {
  const s = asString(value)
  return s ? s : undefined
}

function asOptionalFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function asSafeInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : fallback
}

function assertSafeSegment(value: string, label: string): string {
  const normalized = value.trim()
  if (
    !normalized ||
    normalized.length > 256 ||
    normalized === '.' ||
    normalized === '..' ||
    /[\u0000-\u001f\u007f/\\?#]/.test(normalized)
  ) {
    throw new AtriumLifeResponseError(`Invalid Atrium Life ${label}`)
  }
  return normalized
}

function parsePageMeta(value: unknown): LifePageMeta | undefined {
  if (!isRecord(value)) return undefined
  return {
    cursor: value.cursor === null ? null : asOptionalString(value.cursor),
    nextCursor: value.nextCursor === null ? null : asOptionalString(value.nextCursor),
    hasMore: typeof value.hasMore === 'boolean' ? value.hasMore : undefined,
    total: typeof value.total === 'number' && Number.isSafeInteger(value.total) ? value.total : undefined,
    revision: asOptionalString(value.revision)
  }
}

function parsePublicPhoto(value: unknown, fallbackMomentId?: string, fallbackRevision?: string): PublicPhoto {
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError('Invalid PublicPhoto: expected an object')
  }
  const linkId = asString(value.linkId) || asString(value.id)
  const momentId = asString(value.momentId) || fallbackMomentId || ''
  const revision = asString(value.revision) || fallbackRevision || '1'
  if (!linkId || !momentId) {
    throw new AtriumLifeResponseError('Invalid PublicPhoto: missing linkId or momentId')
  }
  const width = Math.max(1, asSafeInt(value.width, 1600))
  const height = Math.max(1, asSafeInt(value.height, 1200))
  const caption = asOptionalString(value.caption)
  const alt = asString(value.alt) || caption || '生活照片'

  // Always route public photos through Somnium's controlled no-store proxy so
  // withdrawn revisions cannot be served from external/optimizer caches.
  return {
    linkId,
    momentId,
    revision,
    width,
    height,
    caption,
    alt,
    thumbUrl: buildLifeMediaProxyPath(momentId, revision, linkId, 'thumb'),
    displayUrl: buildLifeMediaProxyPath(momentId, revision, linkId, 'display')
  }
}

function parsePublicLocation(value: unknown): PublicLocation | null {
  if (value === null || value === undefined) return null
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError('Invalid PublicLocation: expected an object')
  }
  const level = value.level
  if (level !== 'city' && level !== 'place') {
    // Hidden or unknown location levels are strictly stripped.
    return null
  }
  const label = asString(value.label)
  if (!label) return null

  const lat = asOptionalFiniteNumber(value.lat)
  const lng = asOptionalFiniteNumber(value.lng)
  const hasCoords =
    lat !== undefined && lng !== undefined && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180

  const base: PublicLocation = {
    level,
    label,
    city: asOptionalString(value.city) || (level === 'city' ? label : undefined),
    lat: hasCoords ? lat : undefined,
    lng: hasCoords ? lng : undefined
  }

  // City-level location MUST NOT carry placeSlug or branch identifiers.
  if (level === 'place') {
    base.placeSlug = asOptionalString(value.placeSlug)
    base.branch = asOptionalString(value.branch)
  }

  return base
}

function parsePublicDish(value: unknown, index: number): PublicDish {
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError(`Invalid PublicDish[${index}]`)
  }
  const name = asString(value.name)
  if (!name) {
    throw new AtriumLifeResponseError(`Invalid PublicDish[${index}]: missing name`)
  }
  return {
    position: asSafeInt(value.position, index + 1),
    name,
    comment: asOptionalString(value.comment),
    priceMinor:
      typeof value.priceMinor === 'number' && Number.isSafeInteger(value.priceMinor) && value.priceMinor >= 0
        ? value.priceMinor
        : undefined
  }
}

function parsePublicMeal(value: unknown): PublicMeal | null {
  if (value === null || value === undefined) return null
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError('Invalid PublicMeal: expected an object')
  }
  const rawDishes = Array.isArray(value.dishes) ? value.dishes : []
  const dishes = rawDishes.map((dish, index) => parsePublicDish(dish, index))
  const revisit =
    typeof value.revisit === 'string' && VALID_REVISITS.has(value.revisit as LifeRevisitChoice)
      ? (value.revisit as LifeRevisitChoice)
      : null

  const totalMinor =
    typeof value.totalMinor === 'number' && Number.isSafeInteger(value.totalMinor) && value.totalMinor >= 0
      ? value.totalMinor
      : null
  const currency = totalMinor !== null ? asOptionalString(value.currency) || 'CNY' : null
  const partySize =
    typeof value.partySize === 'number' && Number.isSafeInteger(value.partySize) && value.partySize > 0
      ? value.partySize
      : null

  return {
    dishes,
    revisit,
    partySize,
    totalMinor,
    currency
  }
}

function parsePublicTripRef(value: unknown): PublicTripRef | null {
  if (value === null || value === undefined) return null
  if (!isRecord(value)) return null
  const id = asString(value.id)
  const slug = asString(value.slug)
  const title = asString(value.title)
  if (!id || !slug || !title) return null
  return { id, slug, title }
}

/**
 * Strict whitelist parser for PublicMoment.
 * Guarantees private fields (privateNote, rawRef, exif, gps, ownerId, etc.)
 * are never forwarded into rendered public pages or Route Handler JSON.
 */
export function parsePublicMoment(value: unknown): PublicMoment {
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError('Invalid PublicMoment: expected an object')
  }
  const id = asString(value.id)
  const revision = asString(value.revision)
  const kind = value.kind
  const localDay = asString(value.localDay)
  if (!id || !revision || !localDay) {
    throw new AtriumLifeResponseError('Invalid PublicMoment: missing id, revision, or localDay')
  }
  if (typeof kind !== 'string' || !VALID_KINDS.has(kind as LifeMomentKind)) {
    throw new AtriumLifeResponseError('Invalid PublicMoment: unsupported kind')
  }

  const rawPhotos = Array.isArray(value.photos) ? value.photos : []
  const photos = rawPhotos.map(photo => parsePublicPhoto(photo, id, revision))

  return {
    id,
    revision,
    kind: kind as LifeMomentKind,
    localDay,
    occurredTime: asOptionalString(value.occurredTime) || null,
    period: asOptionalString(value.period) || null,
    tz: asOptionalString(value.tz),
    body: typeof value.body === 'string' ? value.body : '',
    location: parsePublicLocation(value.location),
    meal: parsePublicMeal(value.meal),
    trip: parsePublicTripRef(value.trip),
    photos
  }
}

function parsePublicRouteLeg(value: unknown, index: number): PublicRouteLeg {
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError(`Invalid PublicRouteLeg[${index}]`)
  }
  const id = asString(value.id) || `leg-${index}`
  const fromMomentId = asString(value.fromMomentId)
  const toMomentId = asString(value.toMomentId)
  if (!fromMomentId || !toMomentId) {
    throw new AtriumLifeResponseError(`Invalid PublicRouteLeg[${index}]: missing endpoints`)
  }
  const mode =
    typeof value.mode === 'string' && VALID_ROUTE_MODES.has(value.mode as LifeRouteMode)
      ? (value.mode as LifeRouteMode)
      : 'unknown'
  const source =
    typeof value.source === 'string' && VALID_ROUTE_SOURCES.has(value.source as LifeRouteSource)
      ? (value.source as LifeRouteSource)
      : 'manual'

  let geometry: Array<readonly [number, number]> | null = null
  if (Array.isArray(value.geometry)) {
    const parsedCoords: Array<readonly [number, number]> = []
    for (const coord of value.geometry) {
      if (
        Array.isArray(coord) &&
        coord.length >= 2 &&
        typeof coord[0] === 'number' &&
        typeof coord[1] === 'number' &&
        Number.isFinite(coord[0]) &&
        Number.isFinite(coord[1])
      ) {
        parsedCoords.push([coord[0], coord[1]] as const)
      }
    }
    if (parsedCoords.length >= 2) geometry = parsedCoords
  }

  return {
    id,
    fromMomentId,
    toMomentId,
    mode,
    source,
    distanceM:
      typeof value.distanceM === 'number' && Number.isFinite(value.distanceM) && value.distanceM >= 0
        ? value.distanceM
        : null,
    geometry,
    position: asSafeInt(value.position, index + 1)
  }
}

export function parsePublicTripSummary(value: unknown): PublicTripSummary {
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError('Invalid PublicTripSummary: expected an object')
  }
  const id = asString(value.id)
  const revision = asString(value.revision)
  const slug = asString(value.slug)
  const title = asString(value.title)
  const startDate = asString(value.startDate)
  const endDate = asString(value.endDate) || startDate
  if (!id || !revision || !slug || !title || !startDate) {
    throw new AtriumLifeResponseError('Invalid PublicTripSummary: missing required fields')
  }

  const cities = Array.isArray(value.cities)
    ? value.cities.filter((c): c is string => typeof c === 'string' && Boolean(c.trim())).map(c => c.trim())
    : []
  const years = Array.isArray(value.years)
    ? value.years.filter((y): y is number => typeof y === 'number' && Number.isSafeInteger(y))
    : []

  return {
    id,
    revision,
    slug,
    title,
    startDate,
    endDate,
    tz: asOptionalString(value.tz),
    intro: typeof value.intro === 'string' ? value.intro : '',
    cities,
    momentCount: Math.max(0, asSafeInt(value.momentCount, 0)),
    mealCount: Math.max(0, asSafeInt(value.mealCount, 0)),
    photoCount: Math.max(0, asSafeInt(value.photoCount, 0)),
    years,
    cover: value.cover ? parsePublicPhoto(value.cover) : null,
    articleSlug: asOptionalString(value.articleSlug) || null
  }
}

export function parsePublicTripDetail(value: unknown): PublicTripDetail {
  const summary = parsePublicTripSummary(value)
  const record = value as Record<string, unknown>
  const moments = Array.isArray(record.moments) ? record.moments.map(parsePublicMoment) : []
  const legs = Array.isArray(record.legs) ? record.legs.map(parsePublicRouteLeg) : []
  return {
    ...summary,
    moments,
    legs,
    hasDisconnectedGap: Boolean(record.hasDisconnectedGap)
  }
}

export function parsePublicRestaurantSummary(value: unknown): PublicRestaurantSummary {
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError('Invalid PublicRestaurantSummary: expected an object')
  }
  const slug = asString(value.slug)
  const name = asString(value.name)
  const city = asString(value.city)
  const latestLocalDay = asString(value.latestLocalDay)
  if (!slug || !name || !city || !latestLocalDay) {
    throw new AtriumLifeResponseError('Invalid PublicRestaurantSummary: missing required fields')
  }
  const revisit =
    typeof value.revisit === 'string' && VALID_REVISITS.has(value.revisit as LifeRevisitChoice)
      ? (value.revisit as LifeRevisitChoice)
      : null

  return {
    slug,
    name,
    branch: asOptionalString(value.branch) || null,
    city,
    visitCount: Math.max(1, asSafeInt(value.visitCount, 1)),
    latestLocalDay,
    revisit,
    lat: asOptionalFiniteNumber(value.lat) ?? null,
    lng: asOptionalFiniteNumber(value.lng) ?? null,
    cover: value.cover ? parsePublicPhoto(value.cover) : null,
    recentDishes: Array.isArray(value.recentDishes)
      ? value.recentDishes.filter((d): d is string => typeof d === 'string' && Boolean(d.trim()))
      : []
  }
}

export function parsePublicRestaurantDetail(value: unknown): PublicRestaurantDetail {
  const summary = parsePublicRestaurantSummary(value)
  const record = value as Record<string, unknown>
  const visits = Array.isArray(record.visits) ? record.visits.map(parsePublicMoment) : []
  const linkedTrips = Array.isArray(record.linkedTrips)
    ? record.linkedTrips.map(parsePublicTripRef).filter((t): t is PublicTripRef => Boolean(t))
    : []
  return {
    ...summary,
    visits,
    linkedTrips
  }
}

export function parsePublicMapResponse(value: unknown): PublicMapResponse {
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError('Invalid PublicMapResponse: expected an object')
  }
  const rawPlaces = Array.isArray(value.points) ? value.points : Array.isArray(value.places) ? value.places : []
  const places: PublicMapPlace[] = []
  for (const item of rawPlaces) {
    if (!isRecord(item)) continue
    const id = asString(item.id)
    const label = asString(item.label)
    const level = item.level
    const lat = asOptionalFiniteNumber(item.lat)
    const lng = asOptionalFiniteNumber(item.lng)
    if (!id || !label || (level !== 'city' && level !== 'place') || lat === undefined || lng === undefined) {
      continue
    }
    const kind =
      typeof item.kind === 'string' && VALID_KINDS.has(item.kind as LifeMomentKind)
        ? (item.kind as LifeMomentKind)
        : 'note'
    const months = Array.isArray(item.months)
      ? item.months.filter((m): m is string => typeof m === 'string')
      : []
    const monthCounts = Array.isArray(item.monthCounts)
      ? item.monthCounts.filter((c): c is number => typeof c === 'number' && Number.isSafeInteger(c))
      : months.map(() => 1)
    const years = Array.isArray(item.years)
      ? item.years.filter((y): y is number => typeof y === 'number' && Number.isSafeInteger(y))
      : []

    places.push({
      id,
      label,
      level,
      city: asString(item.city) || label,
      slug: level === 'place' ? asOptionalString(item.slug) || null : null,
      kind,
      lat,
      lng,
      count: Math.max(1, asSafeInt(item.count, 1)),
      years,
      months,
      monthCounts,
      thumbUrl: asOptionalString(item.thumbUrl) || null
    })
  }

  const rawTrips = Array.isArray(value.tripLines) ? value.tripLines : Array.isArray(value.trips) ? value.trips : []
  const trips: PublicMapTripLine[] = []
  for (const item of rawTrips) {
    if (!isRecord(item)) continue
    const id = asString(item.tripId) || asString(item.id)
    const slug = asString(item.slug)
    const title = asString(item.title)
    const startDate = asString(item.startDate)
    const endDate = asString(item.endDate) || startDate
    if (!id || !slug || !title || (!startDate && !Number.isSafeInteger(item.year))) continue
    const years = Array.isArray(item.years)
      ? item.years.filter((y): y is number => typeof y === 'number' && Number.isSafeInteger(y))
      : Number.isSafeInteger(item.year) ? [Number(item.year)] : []
    const segments: Array<Array<readonly [number, number]>> = []
    if (Array.isArray(item.segments)) {
      for (const seg of item.segments) {
        if (!Array.isArray(seg)) continue
        const coords: Array<readonly [number, number]> = []
        for (const pt of seg) {
          if (
            Array.isArray(pt) &&
            pt.length >= 2 &&
            typeof pt[0] === 'number' &&
            typeof pt[1] === 'number' &&
            Number.isFinite(pt[0]) &&
            Number.isFinite(pt[1])
          ) {
            coords.push([pt[0], pt[1]] as const)
          }
        }
        if (coords.length >= 2) segments.push(coords)
      }
    }
    trips.push({ id, slug, title, startDate, endDate, years, segments })
  }

  const years = Array.isArray(value.years)
    ? value.years.filter((y): y is number => typeof y === 'number' && Number.isSafeInteger(y))
    : [...new Set([...places, ...trips].flatMap(item => item.years))].sort((a, b) => b - a)

  return {
    clustered: Boolean(value.clustered),
    places,
    trips,
    years
  }
}

export function parsePublicCalendarResponse(value: unknown): PublicCalendarResponse {
  if (!isRecord(value)) {
    throw new AtriumLifeResponseError('Invalid PublicCalendarResponse: expected an object')
  }
  const month = asString(value.month)
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new AtriumLifeResponseError('Invalid PublicCalendarResponse: invalid month')
  }
  const rawDays = Array.isArray(value.days) ? value.days : []
  const days: PublicCalendarDay[] = []
  for (const item of rawDays) {
    if (!isRecord(item)) continue
    const localDay = asString(item.localDay)
    const count = asSafeInt(item.count, 0)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(localDay) || count <= 0) continue
    const kinds = Array.isArray(item.kinds)
      ? item.kinds.filter((k): k is LifeMomentKind => typeof k === 'string' && VALID_KINDS.has(k as LifeMomentKind))
      : []
    days.push({
      localDay,
      count,
      kinds,
      cover: item.cover ? parsePublicPhoto(item.cover) : null
    })
  }
  return { month, days }
}

export interface AtriumLifeRequestOptions {
  signal?: AbortSignal
}

export interface ListMomentsParams extends AtriumLifeRequestOptions {
  year?: number
  month?: string
  kind?: LifeMomentKind
  city?: string
  cursor?: string
  limit?: number
}

export interface ListTripsParams extends AtriumLifeRequestOptions {
  year?: number
  cursor?: string
  limit?: number
}

export interface ListRestaurantsParams extends AtriumLifeRequestOptions {
  city?: string
  cursor?: string
  limit?: number
}

export interface GetMapParams extends AtriumLifeRequestOptions {
  year?: number
  kind?: LifeMomentKind
  bbox?: string
  zoom?: number
}

export interface AtriumLifeClient {
  listMoments(params?: ListMomentsParams): Promise<LifeEnvelope<PublicMoment[]>>
  getMoment(id: string, options?: AtriumLifeRequestOptions): Promise<PublicMoment>
  listTrips(params?: ListTripsParams): Promise<LifeEnvelope<PublicTripSummary[]>>
  getTrip(slug: string, options?: AtriumLifeRequestOptions & { day?: string }): Promise<PublicTripDetail>
  listRestaurants(params?: ListRestaurantsParams): Promise<LifeEnvelope<PublicRestaurantSummary[]>>
  getRestaurant(slug: string, options?: AtriumLifeRequestOptions & { cursor?: string; limit?: number }): Promise<PublicRestaurantDetail>
  getMap(params?: GetMapParams): Promise<PublicMapResponse>
  getCalendar(month: string, options?: AtriumLifeRequestOptions): Promise<PublicCalendarResponse>
  fetchMedia(
    momentId: string,
    revision: string,
    linkId: string,
    variant: LifeMediaVariant,
    options?: AtriumLifeRequestOptions
  ): Promise<Response>
}

export interface AtriumLifeClientOptions {
  baseUrl?: string
  env?: Record<string, string | undefined>
  fetchImplementation?: typeof fetch
  requestTimeoutMs?: number
}

function createTimeoutController(signal: AbortSignal | undefined, timeoutMs: number) {
  const controller = new AbortController()
  const onAbort = () => controller.abort(signal?.reason)
  const timeout = setTimeout(() => {
    const err = new Error('Atrium Life request timed out')
    err.name = 'TimeoutError'
    controller.abort(err)
  }, timeoutMs)

  if (signal?.aborted) {
    onAbort()
  } else {
    signal?.addEventListener('abort', onAbort, { once: true })
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timeout)
      signal?.removeEventListener('abort', onAbort)
    }
  }
}

async function readJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text.trim()) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function parseErrorResponse(payload: unknown, status: number): AtriumLifeApiError {
  const errObj = isRecord(payload) && isRecord(payload.error) ? payload.error : null
  const code = errObj ? asString(errObj.code) : ''
  const message = errObj ? asString(errObj.message) : ''
  const requestId = errObj ? asString(errObj.requestId) : ''
  return new AtriumLifeApiError(
    message || `Atrium Life API request failed with status ${status}`,
    { status, code, requestId }
  )
}

function clampLimit(limit: number | undefined): number {
  if (typeof limit !== 'number' || !Number.isFinite(limit)) return DEFAULT_PAGE_LIMIT
  return Math.max(1, Math.min(Math.floor(limit), MAX_PAGE_LIMIT))
}

export function createAtriumLifeClient({
  baseUrl,
  env = process.env,
  fetchImplementation,
  requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS
}: AtriumLifeClientOptions = {}): AtriumLifeClient {
  const resolvedFetch = fetchImplementation || globalThis.fetch
  const normalizedBaseUrl = (baseUrl || getAtriumLifeApiUrl(env)).replace(/\/+$/, '')

  async function requestJson<T>(
    path: string,
    searchParams: URLSearchParams,
    options: AtriumLifeRequestOptions,
    parseData: (data: unknown) => T
  ): Promise<LifeEnvelope<T>> {
    const url = `${normalizedBaseUrl}${path}${searchParams.size ? `?${searchParams.toString()}` : ''}`
    const { signal, cleanup } = createTimeoutController(options.signal, requestTimeoutMs)

    try {
      // Strictly anonymous GET with explicit `cache: 'no-store'`.
      // Never forwards incoming Cookie or Authorization headers.
      const response = await resolvedFetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal
      })

      const payload = await readJsonSafe(response)
      if (!response.ok) {
        throw parseErrorResponse(payload, response.status)
      }
      if (!isRecord(payload) || !Object.prototype.hasOwnProperty.call(payload, 'data')) {
        throw new AtriumLifeResponseError('Invalid Atrium Life response: missing data envelope')
      }

      return {
        data: parseData(payload.data),
        page: parsePageMeta(payload.page)
      }
    } finally {
      cleanup()
    }
  }

  return {
    async listMoments(params: ListMomentsParams = {}) {
      const sp = new URLSearchParams()
      if (params.year !== undefined && Number.isSafeInteger(params.year)) {
        sp.set('year', String(params.year))
      }
      if (params.month && /^\d{4}-\d{2}$/.test(params.month.trim())) {
        sp.set('month', params.month.trim())
      }
      if (params.kind && VALID_KINDS.has(params.kind)) {
        sp.set('kind', params.kind)
      }
      if (params.city?.trim()) {
        sp.set('city', params.city.trim())
      }
      if (params.cursor?.trim()) {
        sp.set('cursor', params.cursor.trim())
      }
      sp.set('limit', String(clampLimit(params.limit)))

      return requestJson('/moments', sp, { signal: params.signal }, data => {
        if (!Array.isArray(data)) {
          throw new AtriumLifeResponseError('Invalid moments list: expected an array')
        }
        return data.map(parsePublicMoment)
      })
    },

    async getMoment(id: string, options: AtriumLifeRequestOptions = {}) {
      const safeId = assertSafeSegment(id, 'moment id')
      const res = await requestJson(`/moments/${encodeURIComponent(safeId)}`, new URLSearchParams(), options, parsePublicMoment)
      return res.data
    },

    async listTrips(params: ListTripsParams = {}) {
      const sp = new URLSearchParams()
      if (params.year !== undefined && Number.isSafeInteger(params.year)) {
        sp.set('year', String(params.year))
      }
      if (params.cursor?.trim()) {
        sp.set('cursor', params.cursor.trim())
      }
      sp.set('limit', String(clampLimit(params.limit)))

      return requestJson('/trips', sp, { signal: params.signal }, data => {
        if (!Array.isArray(data)) {
          throw new AtriumLifeResponseError('Invalid trips list: expected an array')
        }
        return data.map(parsePublicTripSummary)
      })
    },

    async getTrip(slug: string, options: AtriumLifeRequestOptions & { day?: string } = {}) {
      const safeSlug = assertSafeSegment(slug, 'trip slug')
      const sp = new URLSearchParams()
      if (options.day && /^\d{4}-\d{2}-\d{2}$/.test(options.day.trim())) {
        sp.set('day', options.day.trim())
      }
      const res = await requestJson(`/trips/${encodeURIComponent(safeSlug)}`, sp, { signal: options.signal }, parsePublicTripDetail)
      return res.data
    },

    async listRestaurants(params: ListRestaurantsParams = {}) {
      const sp = new URLSearchParams()
      if (params.city?.trim()) {
        sp.set('city', params.city.trim())
      }
      if (params.cursor?.trim()) {
        sp.set('cursor', params.cursor.trim())
      }
      sp.set('limit', String(clampLimit(params.limit)))

      return requestJson('/restaurants', sp, { signal: params.signal }, data => {
        if (!Array.isArray(data)) {
          throw new AtriumLifeResponseError('Invalid restaurants list: expected an array')
        }
        return data.map(parsePublicRestaurantSummary)
      })
    },

    async getRestaurant(slug: string, options: AtriumLifeRequestOptions & { cursor?: string; limit?: number } = {}) {
      const safeSlug = assertSafeSegment(slug, 'restaurant slug')
      const sp = new URLSearchParams()
      if (options.cursor?.trim()) sp.set('cursor', options.cursor.trim())
      if (options.limit !== undefined) sp.set('limit', String(clampLimit(options.limit)))
      const res = await requestJson(`/restaurants/${encodeURIComponent(safeSlug)}`, sp, { signal: options.signal }, parsePublicRestaurantDetail)
      return res.data
    },

    async getMap(params: GetMapParams = {}) {
      const sp = new URLSearchParams()
      if (params.year !== undefined && Number.isSafeInteger(params.year)) {
        sp.set('year', String(params.year))
      }
      if (params.kind && VALID_KINDS.has(params.kind)) {
        sp.set('kind', params.kind)
      }
      if (params.bbox?.trim()) {
        sp.set('bbox', params.bbox.trim())
      }
      if (params.zoom !== undefined && Number.isFinite(params.zoom)) {
        sp.set('zoom', String(params.zoom))
      }
      const res = await requestJson('/map', sp, { signal: params.signal }, parsePublicMapResponse)
      return res.data
    },

    async getCalendar(month: string, options: AtriumLifeRequestOptions = {}) {
      const safeMonth = month.trim()
      if (!/^\d{4}-\d{2}$/.test(safeMonth)) {
        throw new AtriumLifeResponseError('Invalid calendar month: expected YYYY-MM')
      }
      const sp = new URLSearchParams({ month: safeMonth })
      const res = await requestJson('/calendar', sp, options, parsePublicCalendarResponse)
      return res.data
    },

    async fetchMedia(
      momentId: string,
      revision: string,
      linkId: string,
      variant: LifeMediaVariant,
      options: AtriumLifeRequestOptions = {}
    ) {
      if (variant !== 'thumb' && variant !== 'display') {
        throw new AtriumLifeResponseError('Invalid media variant')
      }
      const safeMomentId = assertSafeSegment(momentId, 'momentId')
      const safeRevision = assertSafeSegment(revision, 'revision')
      const safeLinkId = assertSafeSegment(linkId, 'linkId')
      const url = `${normalizedBaseUrl}/media/${encodeURIComponent(safeMomentId)}/${encodeURIComponent(safeRevision)}/${encodeURIComponent(safeLinkId)}/${variant}`
      const { signal, cleanup } = createTimeoutController(options.signal, requestTimeoutMs)

      try {
        return await resolvedFetch(url, {
          method: 'GET',
          cache: 'no-store',
          redirect: 'error',
          headers: { Accept: 'image/webp,image/jpeg,image/png,image/*;q=0.8' },
          signal
        })
      } finally {
        cleanup()
      }
    }
  }
}

export function getAtriumLifeClient(): AtriumLifeClient {
  return createAtriumLifeClient()
}
