'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { shapeTripData } from '@/lib/life/tripMapAdapter'
import type { PublicTripDetail } from '@/lib/life/types'
import DayTimeline from './DayTimeline'
import TripMapClient from './TripMapClient'

interface TripDetailClientProps {
  trip: PublicTripDetail
}

export default function TripDetailClient({ trip }: TripDetailClientProps) {
  const playback = useMemo(() => shapeTripData(trip), [trip])
  const [activeMomentId, setActiveMomentId] = useState<string | null>(trip.moments[0]?.id ?? null)
  const [autoFollowPaused, setAutoFollowPaused] = useState(false)
  const [mobileMapOpen, setMobileMapOpen] = useState(false)
  const openMapButtonRef = useRef<HTMLButtonElement | null>(null)

  const handleSelectStopFromMap = useCallback((stopId: string) => {
    setActiveMomentId(stopId)
    const el = document.getElementById(`moment-${stopId}`)
    if (el) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
    }
  }, [])

  const handleCloseMobileMap = useCallback(() => {
    setMobileMapOpen(false)
    window.setTimeout(() => {
      openMapButtonRef.current?.focus()
    }, 0)
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-stone-500 dark:text-stone-400">
          {trip.momentCount} 条公开记录 · {trip.mealCount} 次用餐 · {trip.photoCount} 张照片
        </div>
        <button
          ref={openMapButtonRef}
          type="button"
          onClick={() => setMobileMapOpen(true)}
          className="rounded border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 lg:hidden"
        >
          在地图上回放 / 查看站点
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <DayTimeline
          moments={trip.moments}
          order="asc"
          activeMomentId={activeMomentId}
          autoFollowPaused={autoFollowPaused}
          onSelectMoment={setActiveMomentId}
          onVisibleMomentChange={id => {
            if (!autoFollowPaused) setActiveMomentId(id)
          }}
          onResumeAutoFollow={() => setAutoFollowPaused(false)}
          hideTripLink
        />

        <aside className="hidden lg:sticky lg:top-20 lg:block">
          <TripMapClient
            tripId={trip.slug}
            initialPlayback={playback}
            activeStopId={activeMomentId}
            onSelectStop={handleSelectStopFromMap}
            onManualInteract={() => setAutoFollowPaused(true)}
          />
        </aside>
      </div>

      {mobileMapOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${trip.title} 地图抽屉`}
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 lg:hidden"
          onClick={event => {
            if (event.target === event.currentTarget) handleCloseMobileMap()
          }}
        >
          <div className="max-h-[90dvh] overflow-y-auto rounded-t-2xl bg-white p-4 dark:bg-stone-950">
            <TripMapClient
              tripId={trip.slug}
              initialPlayback={playback}
              activeStopId={activeMomentId}
              onSelectStop={id => {
                handleSelectStopFromMap(id)
                handleCloseMobileMap()
              }}
              onManualInteract={() => setAutoFollowPaused(true)}
              onCloseMobileDrawer={handleCloseMobileMap}
              isMobileDrawer
            />
          </div>
        </div>
      )}
    </div>
  )
}
