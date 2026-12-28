export type LifeMomentKind = 'note' | 'meal' | 'stop'
export type LifeLocationPolicy = 'hidden' | 'city' | 'place'
export type LifeTimePolicy = 'day' | 'minute'
export type LifeTimePrecision = 'day' | 'minute'
export type LifeRevisitChoice = 'yes' | 'maybe' | 'no'
export type LifeAmountBasis = 'total' | 'per_person' | 'unknown'
export type LifeRouteMode = 'walk' | 'rail' | 'flight' | 'road' | 'ferry' | 'bike' | 'bus' | 'metro' | 'unknown'
export type LifeRouteSource = 'manual' | 'inferred' | 'recorded'
export type LifeMediaVariant = 'thumb' | 'display'
export type LifeAssetProcessingState = 'pending' | 'uploaded' | 'processing' | 'ready' | 'failed'
export type LifeAssetOrigin = 'private_upload' | 'gallery_public'
export type LifeFieldSource = 'user' | 'exif' | 'receipt' | 'inferred' | 'derived'

export interface LifePageMeta {
  cursor?: string | null
  nextCursor?: string | null
  hasMore?: boolean
  total?: number
  revision?: string
}

export interface LifeEnvelope<T> {
  data: T
  page?: LifePageMeta
}

export interface LifeErrorDetail {
  code: string
  message: string
  requestId?: string
  fields?: Record<string, string>
  currentVersion?: string
}

export interface LifeErrorResponse {
  error: LifeErrorDetail
}

export interface PublicLocation {
  level: 'city' | 'place'
  label: string
  city?: string
  placeSlug?: string
  branch?: string
  lat?: number
  lng?: number
}

export interface PublicPhoto {
  linkId: string
  momentId: string
  revision: string
  width: number
  height: number
  caption?: string
  alt: string
  thumbUrl: string
  displayUrl: string
}

export interface PublicDish {
  position: number
  name: string
  comment?: string
  priceMinor?: number
}

export interface PublicMeal {
  dishes: PublicDish[]
  revisit?: LifeRevisitChoice | null
  partySize?: number | null
  totalMinor?: number | null
  currency?: string | null
}

export interface PublicTripRef {
  id: string
  slug: string
  title: string
}

export interface PublicMoment {
  id: string
  revision: string
  kind: LifeMomentKind
  localDay: string
  occurredTime?: string | null
  period?: string | null
  tz?: string
  body: string
  location?: PublicLocation | null
  meal?: PublicMeal | null
  trip?: PublicTripRef | null
  photos: PublicPhoto[]
}

export interface PublicRouteLeg {
  id: string
  fromMomentId: string
  toMomentId: string
  mode: LifeRouteMode
  source: LifeRouteSource
  distanceM?: number | null
  geometry?: ReadonlyArray<readonly [number, number]> | null
  position: number
}

export interface PublicTripSummary {
  id: string
  revision: string
  slug: string
  title: string
  startDate: string
  endDate: string
  tz?: string
  intro?: string
  cities: string[]
  momentCount: number
  mealCount: number
  photoCount: number
  years: number[]
  cover?: PublicPhoto | null
  articleSlug?: string | null
}

export interface PublicTripDetail extends PublicTripSummary {
  moments: PublicMoment[]
  legs: PublicRouteLeg[]
  /** True if one or more intermediate stops are hidden/withdrawn, creating a route discontinuity. */
  hasDisconnectedGap?: boolean
}

export interface PublicRestaurantSummary {
  slug: string
  name: string
  branch?: string | null
  city: string
  visitCount: number
  latestLocalDay: string
  revisit?: LifeRevisitChoice | null
  lat?: number | null
  lng?: number | null
  cover?: PublicPhoto | null
  recentDishes: string[]
}

export interface PublicRestaurantDetail extends PublicRestaurantSummary {
  visits: PublicMoment[]
  linkedTrips: PublicTripRef[]
}

export interface PublicMapPlace {
  id: string
  label: string
  level: 'city' | 'place'
  city: string
  slug?: string | null
  kind: LifeMomentKind
  lat: number
  lng: number
  count: number
  years: number[]
  months: string[]
  monthCounts: number[]
  thumbUrl?: string | null
}

export interface PublicMapTripLine {
  id: string
  slug: string
  title: string
  startDate: string
  endDate: string
  years: number[]
  segments: ReadonlyArray<ReadonlyArray<readonly [number, number]>>
}

export interface PublicMapResponse {
  clustered: boolean
  places: PublicMapPlace[]
  trips: PublicMapTripLine[]
  years: number[]
}

export interface PublicCalendarDay {
  localDay: string
  count: number
  kinds: LifeMomentKind[]
  cover?: PublicPhoto | null
}

export interface PublicCalendarResponse {
  month: string
  days: PublicCalendarDay[]
}

// ---------- Author Admin DTOs ----------

export type AdminInboxGroupKind =
  | 'missing_date'
  | 'possible_duplicate'
  | 'amount_conflict'
  | 'unlinked_place'
  | 'photo_failed'

export interface AdminPlace {
  id: string
  version: string
  slug: string
  kind: string
  name: string
  branch?: string | null
  city: string
  address?: string | null
  lat?: number | null
  lng?: number | null
  visitCount?: number
}

export interface AdminDishInput {
  position: number
  name: string
  priceMinor?: number | null
  comment?: string | null
}

export interface AdminMealInput {
  totalMinor?: number | null
  unitMinor?: number | null
  amountBasis?: LifeAmountBasis
  currency?: string | null
  partySize?: number | null
  revisit?: LifeRevisitChoice | null
  pricePublic: boolean
  dishes: AdminDishInput[]
}

export interface AdminMediaLinkInput {
  id?: string
  assetId: string
  position: number
  caption?: string | null
  alt?: string | null
  publishAllowed: boolean
  thumbUrl?: string | null
  processingState?: LifeAssetProcessingState
}

export interface AdminMoment {
  id: string
  version: string
  publishedRevision?: string | null
  hasUnpublishedChanges: boolean
  tripId?: string | null
  placeId?: string | null
  placeName?: string | null
  placeBranch?: string | null
  city?: string | null
  kind: LifeMomentKind
  localDay: string
  occurredAt?: string | null
  period?: string | null
  tz: string
  timePrecision: LifeTimePrecision
  sortNo: number
  body: string
  privateNote?: string | null
  locationPolicy: LifeLocationPolicy
  timePolicy: LifeTimePolicy
  reviewState?: 'recorded_private' | 'needs_review' | 'verified'
  meal?: AdminMealInput | null
  mediaLinks: AdminMediaLinkInput[]
  updatedAt: string
}

export interface AdminMomentWriteInput {
  kind: LifeMomentKind
  localDay: string
  occurredAt?: string | null
  period?: string | null
  tz: string
  timePrecision: LifeTimePrecision
  tripId?: string | null
  placeId?: string | null
  city?: string | null
  body: string
  privateNote?: string | null
  locationPolicy: LifeLocationPolicy
  timePolicy: LifeTimePolicy
  meal?: AdminMealInput | null
  mediaLinks?: AdminMediaLinkInput[]
}

export interface AdminTrip {
  id: string
  version: string
  publishedRevision?: string | null
  hasUnpublishedChanges: boolean
  slug: string
  title: string
  startDate: string
  endDate: string
  tz: string
  intro: string
  coverLinkId?: string | null
  articleSlug?: string | null
  momentIds: string[]
  legs: PublicRouteLeg[]
}

export interface AdminInboxAmountOption {
  source: LifeFieldSource
  label: string
  totalMinor: number
  currency: string
}

export interface AdminInboxItem {
  id: string
  inboxId: string
  itemKey: string
  version: string
  group: AdminInboxGroupKind
  state: 'pending' | 'resolved' | 'dismissed'
  rawText: string
  receiptPreviewUrl?: string | null
  receivedAt: string
  tz: string
  momentId?: string | null
  suggestedLocalDay?: string | null
  suggestedCity?: string | null
  suggestedPlaceName?: string | null
  candidatePlaces?: AdminPlace[]
  amountConflictOptions?: AdminInboxAmountOption[]
  duplicateOfMomentId?: string | null
  failedAssetId?: string | null
  errorMessage?: string | null
  fieldSources: Record<string, LifeFieldSource>
  lockedFields: string[]
}

export interface AdminPublishWarning {
  code: string
  severity: 'info' | 'warning'
  message: string
  entityId?: string
}

export interface AdminPublishEntityRef {
  entityType: 'moment' | 'trip'
  entityId: string
  version: string
  title: string
  alreadyPublishedRevision?: string | null
  selectedByDefault: boolean
}

export interface AdminPublishPreview {
  entities: AdminPublishEntityRef[]
  warnings: AdminPublishWarning[]
  draftSummary: {
    title: string
    localDay?: string
    exactTime?: string | null
    locationLabel?: string | null
    locationPolicy: LifeLocationPolicy
    priceLabel?: string | null
    pricePublic: boolean
    privateNote?: string | null
    photoCount: number
    publishablePhotoCount: number
  }
  publicProjection: PublicMoment | PublicTripDetail
}

export interface AdminGalleryItem {
  galleryId: string
  title: string
  thumbUrl: string
  width: number
  height: number
  takenAt?: string | null
  available: boolean
}

export interface AdminImportCandidate {
  candidateKey: string
  localDay: string
  cameraModel?: string | null
  photoCount: number
  suggestedTitle: string
  suggestedCity?: string | null
  suggestedKind: LifeMomentKind
  hasGps: boolean
  lockedFields: string[]
  confirmedMomentId?: string | null
  warning?: string | null
}

export interface AdminImportBatch {
  id: string
  status: 'pending' | 'processing' | 'ready' | 'confirmed' | 'failed'
  cameraOffsetsSec: Record<string, number>
  gapMinutes: number
  distanceKm: number
  candidates: AdminImportCandidate[]
  errorMessage?: string | null
}
