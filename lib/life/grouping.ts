import type {
  LifeMomentKind,
  PublicCalendarDay,
  PublicMoment,
  PublicTripSummary
} from './types'

export interface MomentDayGroup {
  localDay: string
  dayNumber?: number
  moments: PublicMoment[]
}

export interface CalendarCell {
  dateKey: string
  dayOfMonth: number
  inMonth: boolean
  count: number
  kinds: LifeMomentKind[]
  coverUrl?: string | null
}

export interface CurrencyMealSummary {
  currency: string
  totalMinor: number
  pricedMealCount: number
}

export interface DeterministicMealStats {
  totalMeals: number
  missingPriceCount: number
  byCurrency: CurrencyMealSummary[]
}

export function extractYear(localDay: string): number | null {
  const match = /^(\d{4})-\d{2}-\d{2}$/.exec(localDay.trim())
  if (!match) return null
  const year = Number(match[1])
  return Number.isSafeInteger(year) ? year : null
}

export function extractYearMonth(localDay: string): string | null {
  const match = /^(\d{4}-\d{2})-\d{2}$/.exec(localDay.trim())
  return match ? match[1] : null
}

export function extractAvailableYears(moments: ReadonlyArray<Pick<PublicMoment, 'localDay'>>): number[] {
  const years = new Set<number>()
  for (const moment of moments) {
    const year = extractYear(moment.localDay)
    if (year !== null) years.add(year)
  }
  return Array.from(years).sort((a, b) => b - a)
}

export function groupMomentsByDay(
  moments: ReadonlyArray<PublicMoment>,
  order: 'desc' | 'asc' = 'desc'
): MomentDayGroup[] {
  const map = new Map<string, PublicMoment[]>()
  for (const moment of moments) {
    const list = map.get(moment.localDay)
    if (list) {
      list.push(moment)
    } else {
      map.set(moment.localDay, [moment])
    }
  }

  const days = Array.from(map.entries()).sort(([dayA], [dayB]) =>
    order === 'desc' ? dayB.localeCompare(dayA) : dayA.localeCompare(dayB)
  )

  return days.map(([localDay, list], index) => ({
    localDay,
    dayNumber: order === 'asc' ? index + 1 : undefined,
    moments: list
  }))
}

/**
 * Filters trips by year while supporting cross-year trips (e.g. 2025-12-30 to 2026-01-03)
 * and deduplicating by trip ID.
 */
export function filterTripsByYear(
  trips: ReadonlyArray<PublicTripSummary>,
  year?: number | null
): PublicTripSummary[] {
  const seen = new Set<string>()
  const result: PublicTripSummary[] = []

  for (const trip of trips) {
    if (seen.has(trip.id)) continue
    if (year != null) {
      const startYear = extractYear(trip.startDate)
      const endYear = extractYear(trip.endDate)
      const matchesSpan =
        trip.years.includes(year) ||
        (startYear !== null && endYear !== null && year >= startYear && year <= endYear)
      if (!matchesSpan) continue
    }
    seen.add(trip.id)
    result.push(trip)
  }

  return result.sort((a, b) => b.startDate.localeCompare(a.startDate) || b.id.localeCompare(a.id))
}

export function extractTripYears(trips: ReadonlyArray<PublicTripSummary>): number[] {
  const years = new Set<number>()
  for (const trip of trips) {
    for (const y of trip.years) {
      if (Number.isSafeInteger(y)) years.add(y)
    }
    const startY = extractYear(trip.startDate)
    const endY = extractYear(trip.endDate)
    if (startY !== null && endY !== null) {
      for (let y = startY; y <= endY; y += 1) {
        years.add(y)
      }
    }
  }
  return Array.from(years).sort((a, b) => b - a)
}

/**
 * Builds a Monday-first calendar grid for a `YYYY-MM` month, counting only days
 * that appear in the public calendar response.
 */
export function buildCalendarGrid(month: string, days: ReadonlyArray<PublicCalendarDay>): CalendarCell[] {
  const match = /^(\d{4})-(\d{2})$/.exec(month.trim())
  if (!match) return []
  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1
  if (monthIndex < 0 || monthIndex > 11) return []

  const byDay = new Map<string, PublicCalendarDay>()
  for (const item of days) {
    byDay.set(item.localDay, item)
  }

  const firstDate = new Date(Date.UTC(year, monthIndex, 1))
  const totalDays = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  // Monday = 0, Sunday = 6
  const startWeekday = (firstDate.getUTCDay() + 6) % 7
  const cells: CalendarCell[] = []

  for (let i = 0; i < startWeekday; i += 1) {
    cells.push({
      dateKey: `${month}-pad-start-${i}`,
      dayOfMonth: 0,
      inMonth: false,
      count: 0,
      kinds: []
    })
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const dateKey = `${match[1]}-${match[2]}-${String(day).padStart(2, '0')}`
    const info = byDay.get(dateKey)
    cells.push({
      dateKey,
      dayOfMonth: day,
      inMonth: true,
      count: info?.count ?? 0,
      kinds: info?.kinds ?? [],
      coverUrl: info?.cover?.thumbUrl ?? null
    })
  }

  return cells
}

export function formatMinorCurrency(totalMinor: number, currency = 'CNY'): string {
  const amount = totalMinor / 100
  const formatted = Number.isInteger(amount) ? String(amount) : amount.toFixed(2)
  switch (currency.toUpperCase()) {
    case 'CNY':
    case 'RMB':
      return `¥${formatted}`
    case 'USD':
      return `$${formatted}`
    case 'JPY':
      return `JPY ${Math.round(totalMinor)}`
    case 'EUR':
      return `€${formatted}`
    default:
      return `${currency.toUpperCase()} ${formatted}`
  }
}

export function formatLocalDayZh(localDay: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(localDay.trim())
  if (!match) return localDay
  return `${match[1]}年${Number(match[2])}月${Number(match[3])}日`
}

export function formatDateRangeZh(startDate: string, endDate: string): string {
  if (!endDate || startDate === endDate) return formatLocalDayZh(startDate)
  const startMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate)
  const endMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endDate)
  if (!startMatch || !endMatch) return `${startDate} – ${endDate}`
  if (startMatch[1] === endMatch[1]) {
    return `${startMatch[1]}年${Number(startMatch[2])}月${Number(startMatch[3])}日 – ${Number(endMatch[2])}月${Number(endMatch[3])}日`
  }
  return `${formatLocalDayZh(startDate)} – ${formatLocalDayZh(endDate)}`
}

export function computeTripDayCount(startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T00:00:00Z`)
  const end = Date.parse(`${endDate}T00:00:00Z`)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 1
  return Math.floor((end - start) / 86_400_000) + 1
}

/**
 * Deterministic meal expenditure summary:
 * - Deduplicates by moment ID
 * - Counts once per meal regardless of dish count or photo count
 * - Never treats missing price as 0; tracks missingPriceCount separately
 */
export function computeDeterministicMealStats(moments: ReadonlyArray<PublicMoment>): DeterministicMealStats {
  const seenMealIds = new Set<string>()
  const totalsByCurrency = new Map<string, { totalMinor: number; pricedMealCount: number }>()
  let totalMeals = 0
  let missingPriceCount = 0

  for (const moment of moments) {
    if (moment.kind !== 'meal') continue
    if (seenMealIds.has(moment.id)) continue
    seenMealIds.add(moment.id)
    totalMeals += 1

    const totalMinor = moment.meal?.totalMinor
    const currency = moment.meal?.currency?.trim().toUpperCase() || 'CNY'
    if (typeof totalMinor === 'number' && Number.isFinite(totalMinor) && totalMinor >= 0) {
      const current = totalsByCurrency.get(currency) || { totalMinor: 0, pricedMealCount: 0 }
      current.totalMinor += totalMinor
      current.pricedMealCount += 1
      totalsByCurrency.set(currency, current)
    } else {
      missingPriceCount += 1
    }
  }

  return {
    totalMeals,
    missingPriceCount,
    byCurrency: Array.from(totalsByCurrency.entries())
      .map(([currency, stats]) => ({
        currency,
        totalMinor: stats.totalMinor,
        pricedMealCount: stats.pricedMealCount
      }))
      .sort((a, b) => a.currency.localeCompare(b.currency))
  }
}

/**
 * Applies a camera clock offset (in seconds) to a naive camera timestamp string
 * and returns an ISO UTC timestamp for calibration previews.
 */
export function applyCameraClockOffset(rawIsoTimestamp: string, offsetSeconds: number): string | null {
  const parsed = Date.parse(rawIsoTimestamp)
  if (!Number.isFinite(parsed)) return null
  return new Date(parsed + offsetSeconds * 1000).toISOString()
}

export const LIFE_KIND_LABELS: Record<LifeMomentKind, string> = {
  meal: '食记',
  stop: '旅程',
  note: '随记'
}

export const LIFE_REVISIT_LABELS = {
  yes: '会再来',
  maybe: '看情况',
  no: '不推荐'
} as const

export const LIFE_ROUTE_MODE_LABELS = {
  walk: '步行',
  rail: '铁路',
  flight: '航班',
  road: '公路',
  ferry: '轮渡',
  bike: '骑行',
  bus: '大巴',
  metro: '地铁',
  unknown: '移动'
} as const
