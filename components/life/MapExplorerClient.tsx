'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { LIFE_KIND_LABELS } from '@/lib/life/grouping'
import { toTripMapOverview } from '@/lib/life/tripMapAdapter'
import type { LifeMomentKind, PublicMapPlace, PublicMapResponse } from '@/lib/life/types'
import PlaceDrawer from './PlaceDrawer'
import TripMapClient from './TripMapClient'

interface MapExplorerClientProps {
  initialData: PublicMapResponse
  initialYear?: number
  initialKind?: LifeMomentKind
}

const KINDS: LifeMomentKind[] = ['meal', 'stop', 'note']

export default function MapExplorerClient({
  initialData,
  initialYear,
  initialKind
}: MapExplorerClientProps) {
  const router = useRouter()
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)

  const overview = useMemo(() => toTripMapOverview(initialData), [initialData])
  const selectedPlace: PublicMapPlace | null = useMemo(
    () => initialData.places.find(p => p.id === selectedPlaceId) ?? null,
    [initialData.places, selectedPlaceId]
  )

  function updateFilters(nextYear?: number, nextKind?: LifeMomentKind) {
    const sp = new URLSearchParams()
    if (nextYear) sp.set('year', String(nextYear))
    if (nextKind) sp.set('kind', nextKind)
    router.push(sp.size ? `/map?${sp.toString()}` : '/map')
  }

  const hasFilters = Boolean(initialYear || initialKind)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => updateFilters(undefined, initialKind)}
            className={`rounded-full px-3 py-1 ${
              !initialYear
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
            }`}
          >
            全部年份
          </button>
          {initialData.years.map(year => (
            <button
              key={year}
              type="button"
              onClick={() => updateFilters(year, initialKind)}
              className={`rounded-full px-3 py-1 ${
                initialYear === year
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
              }`}
            >
              {year}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => updateFilters(initialYear, undefined)}
            className={`rounded-full px-3 py-1 ${
              !initialKind
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
            }`}
          >
            全部类型
          </button>
          {KINDS.map(kind => (
            <button
              key={kind}
              type="button"
              onClick={() => updateFilters(initialYear, kind)}
              className={`rounded-full px-3 py-1 ${
                initialKind === kind
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
              }`}
            >
              {LIFE_KIND_LABELS[kind]}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={() => updateFilters(undefined, undefined)}
              className="rounded border border-stone-300 px-2.5 py-1 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
            >
              清除筛选
            </button>
          )}
        </div>
      </div>

      {initialData.clustered && (
        <p className="text-xs text-stone-500 dark:text-stone-400">
          当前视口包含超过 500 个地点，已按网格聚合展示。
        </p>
      )}

      {initialData.places.length === 0 ? (
        <div className="rounded-md border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
          <p>当前筛选条件下暂无公开地点。</p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => updateFilters(undefined, undefined)}
              className="mt-3 rounded bg-stone-900 px-3 py-1.5 text-xs text-white dark:bg-stone-100 dark:text-stone-900"
            >
              清除年份和类型筛选
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <TripMapClient
            places={overview.places}
            activeStopId={selectedPlaceId}
            onSelectPlace={setSelectedPlaceId}
          />

          <section aria-label="公开地点同步列表" className="space-y-3">
            <h2 className="text-sm font-medium text-stone-900 dark:text-stone-100">
              地点列表 ({initialData.places.length})
            </h2>
            <ul className="space-y-2">
              {initialData.places.map(place => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedPlaceId(place.id)}
                    className={`flex w-full items-center justify-between rounded border px-3 py-2 text-left text-xs transition-colors ${
                      selectedPlaceId === place.id
                        ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                        : 'border-stone-200 bg-white hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900/60 dark:hover:border-stone-600'
                    }`}
                  >
                    <span>
                      <strong className="font-medium">{place.label}</strong>
                      <span className="ml-2 opacity-70">
                        {place.level === 'city' ? '城市' : place.city}
                      </span>
                    </span>
                    <span className="shrink-0 opacity-80">{place.count} 条</span>
                  </button>
                </li>
              ))}
            </ul>

            {initialData.trips.length > 0 && (
              <div className="pt-4">
                <h3 className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  相关旅程 ({initialData.trips.length})
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {initialData.trips.map(trip => (
                    <li key={trip.id}>
                      <Link
                        href={`/trip/${encodeURIComponent(trip.slug)}`}
                        prefetch={false}
                        className="underline decoration-stone-300 underline-offset-2 hover:text-stone-900 dark:hover:text-stone-100"
                      >
                        {trip.title} ({trip.startDate} – {trip.endDate})
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      <PlaceDrawer place={selectedPlace} onClose={() => setSelectedPlaceId(null)} />
    </div>
  )
}
