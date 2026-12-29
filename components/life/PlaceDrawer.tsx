'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import type { PublicMapPlace } from '@/lib/life/types'

interface PlaceDrawerProps {
  place: PublicMapPlace | null
  onClose: () => void
}

export default function PlaceDrawer({ place, onClose }: PlaceDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!place) return undefined
    previousFocusRef.current = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [place, onClose])

  if (!place) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={place.label}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/35 sm:items-center sm:justify-end"
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside
        data-trip-map-drawer=""
        className="max-h-[82dvh] w-full overflow-y-auto rounded-t-xl border-t border-stone-200 bg-white p-5 shadow-xl dark:border-stone-800 dark:bg-stone-950 sm:h-full sm:max-h-none sm:w-96 sm:rounded-none sm:border-l sm:border-t-0"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p data-trip-map-drawer-eyebrow="" className="text-xs text-stone-500 dark:text-stone-400">
              {place.level === 'city' ? '城市聚合' : `分店 · ${place.city}`} · {place.count} 条公开记录
            </p>
            <h2
              data-trip-map-drawer-title=""
              className="mt-1 text-lg font-medium text-stone-900 dark:text-stone-100"
            >
              {place.label}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            data-trip-map-drawer-close=""
            onClick={onClose}
            aria-label="关闭地点抽屉"
            className="rounded border border-stone-200 px-2.5 py-1 text-xs text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            关闭 (Esc)
          </button>
        </div>

        <div data-trip-map-drawer-content="" className="mt-4 space-y-4 text-sm text-stone-700 dark:text-stone-300">
          <div>
            <span className="text-xs text-stone-500 dark:text-stone-400">出现年份：</span>
            <span>{place.years.join('、') || '—'}</span>
          </div>

          {place.months.length > 0 && (
            <div>
              <p className="text-xs text-stone-500 dark:text-stone-400">按月分布</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {place.months.map((month, idx) => (
                  <li
                    key={month}
                    className="rounded border border-stone-200 px-2 py-0.5 text-xs dark:border-stone-700"
                  >
                    {month} ({place.monthCounts[idx] ?? 1})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            {place.level === 'place' && place.slug && (
              <Link
                href={`/food/${encodeURIComponent(place.slug)}`}
                prefetch={false}
                className="rounded bg-stone-900 px-3 py-1.5 text-xs text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
              >
                查看分店历次食记 →
              </Link>
            )}
            <Link
              href={`/life?city=${encodeURIComponent(place.city)}`}
              prefetch={false}
              className="rounded border border-stone-300 px-3 py-1.5 text-xs text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              筛选 {place.city} 记录
            </Link>
          </div>
        </div>
      </aside>
    </div>
  )
}
