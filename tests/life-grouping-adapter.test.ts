import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FIXTURE_CALENDAR_2026_12,
  FIXTURE_PUBLIC_MAP,
  FIXTURE_PUBLIC_MOMENTS,
  FIXTURE_PUBLIC_RESTAURANTS,
  FIXTURE_PUBLIC_TRIPS,
  FIXTURE_PUBLIC_TRIP_SUMMARIES
} from '../lib/life/fixtureData'
import {
  applyCameraClockOffset,
  buildCalendarGrid,
  computeDeterministicMealStats,
  filterTripsByYear,
  groupMomentsByDay
} from '../lib/life/grouping'
import {
  detectDisconnectedHiddenGap,
  shapeTripData,
  toTripMapOverview
} from '../lib/life/tripMapAdapter'

test('deterministic meal stats count once per meal regardless of dish or photo counts and track missing prices', () => {
  const noodleBranch = FIXTURE_PUBLIC_RESTAURANTS.find(r => r.slug === 'laojie-laohua-gulou')
  assert.ok(noodleBranch)
  assert.equal(noodleBranch.visitCount, 2)
  const totalPhotos = noodleBranch.visits.reduce((sum, v) => sum + v.photos.length, 0)
  assert.equal(totalPhotos, 3)

  // Two visits (2800 + 4600 = 7400 minor) + 1 unpriced home meal + 1 city meal with hidden price
  const sample = [
    ...noodleBranch.visits,
    FIXTURE_PUBLIC_MOMENTS.find(m => m.id === 'mom-home-noodles-no-place')!,
    FIXTURE_PUBLIC_MOMENTS.find(m => m.id === '66021333-8b5e-4736-85bc-fe20ae5dcc7e')!
  ]
  const stats = computeDeterministicMealStats(sample)
  assert.equal(stats.totalMeals, 4)
  assert.equal(stats.missingPriceCount, 2)
  assert.deepEqual(stats.byCurrency, [{ currency: 'CNY', totalMinor: 7400, pricedMealCount: 2 }])
})

test('cross-year trips appear in both spanned years and deduplicate by ID', () => {
  const duplicatedInput = [...FIXTURE_PUBLIC_TRIP_SUMMARIES, ...FIXTURE_PUBLIC_TRIP_SUMMARIES]
  const in2025 = filterTripsByYear(duplicatedInput, 2025)
  const in2026 = filterTripsByYear(duplicatedInput, 2026)
  const all = filterTripsByYear(duplicatedInput)

  assert.equal(in2025.length, 1)
  assert.equal(in2026.length, 1)
  assert.equal(all.length, 1)
  assert.equal(in2025[0].id, in2026[0].id)
})

test('empty-photo and empty-place moments group cleanly by localDay', () => {
  const homeMeal = FIXTURE_PUBLIC_MOMENTS.find(m => m.id === 'mom-home-noodles-no-place')!
  assert.equal(homeMeal.location, null)
  assert.equal(homeMeal.photos.length, 0)

  const grouped = groupMomentsByDay([homeMeal], 'desc')
  assert.equal(grouped.length, 1)
  assert.equal(grouped[0].localDay, '2026-12-18')
})

test('calendar grid counts only days with public moments', () => {
  const cells = buildCalendarGrid('2026-12', FIXTURE_CALENDAR_2026_12.days)
  const activeDays = cells.filter(c => c.inMonth && c.count > 0)
  assert.equal(activeDays.length, 3)
  assert.deepEqual(
    activeDays.map(c => c.dateKey),
    ['2026-12-18', '2026-12-20', '2026-12-27']
  )
})

test('tripMapAdapter disables playback and clears legs when a hidden/withdrawn stop creates a gap', () => {
  const crossYearTrip = FIXTURE_PUBLIC_TRIPS[0]
  const shaped = shapeTripData(crossYearTrip)

  assert.equal(shaped.playbackDisabled, true)
  assert.ok(shaped.playbackDisabledReason)
  assert.equal(shaped.legs.length, 0)

  // Also test implicit gap when a leg references a non-visible (withdrawn) moment ID
  const gapCheck = detectDisconnectedHiddenGap(
    ['m1', 'm3'],
    [
      { id: 'l1', fromMomentId: 'm1', toMomentId: 'm2-hidden', mode: 'rail', source: 'recorded', position: 1 },
      { id: 'l2', fromMomentId: 'm2-hidden', toMomentId: 'm3', mode: 'rail', source: 'recorded', position: 2 }
    ]
  )
  assert.equal(gapCheck.hasHiddenGap, true)
  assert.equal(gapCheck.visibleLegs.length, 0)
})

test('tripMapAdapter overview projects valid places and keeps city-level detail distinct', () => {
  const overview = toTripMapOverview(FIXTURE_PUBLIC_MAP)
  assert.equal(overview.places.length, FIXTURE_PUBLIC_MAP.places.length)
  const cityMarker = overview.places.find(p => p.id === 'city-fuzhou')
  assert.ok(cityMarker)
  assert.equal(cityMarker.detail, '城市 · 福州')
})

test('camera clock offset calibration adjusts timestamps deterministically', () => {
  const adjusted = applyCameraClockOffset('2026-01-01T12:12:00.000Z', -120)
  assert.equal(adjusted, '2026-01-01T12:10:00.000Z')
  assert.equal(applyCameraClockOffset('not-a-date', 60), null)
})
