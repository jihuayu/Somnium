'use client'

import { useEffect } from 'react'
import { formatLocalDayZh, groupMomentsByDay } from '@/lib/life/grouping'
import type { PublicMoment } from '@/lib/life/types'
import MealCard from './MealCard'

interface DayTimelineProps {
  moments: PublicMoment[]
  order?: 'asc' | 'desc'
  activeMomentId?: string | null
  autoFollowPaused?: boolean
  onSelectMoment?: (momentId: string) => void
  onVisibleMomentChange?: (momentId: string) => void
  onResumeAutoFollow?: () => void
  hideTripLink?: boolean
}

export default function DayTimeline({
  moments,
  order = 'asc',
  activeMomentId = null,
  autoFollowPaused = false,
  onSelectMoment,
  onVisibleMomentChange,
  onResumeAutoFollow,
  hideTripLink = false
}: DayTimelineProps) {
  const groups = groupMomentsByDay(moments, order)

  useEffect(() => {
    if (!onVisibleMomentChange || autoFollowPaused) return undefined
    if (typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        const id = visible?.target.getAttribute('data-timeline-moment-id')
        if (id) onVisibleMomentChange(id)
      },
      { rootMargin: '-15% 0px -55% 0px', threshold: [0.2, 0.5] }
    )

    const nodes = document.querySelectorAll('[data-timeline-moment-id]')
    nodes.forEach(node => observer.observe(node))
    return () => observer.disconnect()
  }, [moments, autoFollowPaused, onVisibleMomentChange])

  if (groups.length === 0) {
    return (
      <p className="rounded border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
        暂无公开记录。
      </p>
    )
  }

  return (
    <div className="space-y-8">
      {autoFollowPaused && onResumeAutoFollow && (
        <div className="sticky top-16 z-10 flex items-center justify-between rounded border border-stone-300 bg-white/95 px-3 py-2 text-xs shadow-sm backdrop-blur dark:border-stone-700 dark:bg-stone-900/95">
          <span className="text-stone-600 dark:text-stone-300">已暂停地图自动跟随（你手动拖动了地图）</span>
          <button
            type="button"
            onClick={onResumeAutoFollow}
            className="rounded bg-stone-900 px-2.5 py-1 text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900"
          >
            回到当前站
          </button>
        </div>
      )}

      {groups.map((group, groupIdx) => (
        <section key={group.localDay} aria-label={formatLocalDayZh(group.localDay)} className="space-y-3">
          <header className="flex items-baseline justify-between border-b border-stone-200 pb-1.5 dark:border-stone-800">
            <h2 className="text-sm font-medium text-stone-900 dark:text-stone-100">
              {group.dayNumber ? `第 ${group.dayNumber} 天 · ` : ''}
              {formatLocalDayZh(group.localDay)}
            </h2>
            <span className="text-xs text-stone-400">{group.moments.length} 条</span>
          </header>

          <div className="space-y-3">
            {group.moments.map((moment, idx) => {
              const isActive = activeMomentId === moment.id
              return (
                <div
                  key={moment.id}
                  data-timeline-moment-id={moment.id}
                  className={
                    isActive
                      ? 'rounded-md ring-2 ring-stone-500/60 dark:ring-stone-400/60'
                      : undefined
                  }
                  onClick={() => onSelectMoment?.(moment.id)}
                >
                  <MealCard
                    moment={moment}
                    priorityImage={groupIdx === 0 && idx === 0}
                    hideTripLink={hideTripLink}
                  />
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
