'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { buildCalendarGrid, extractAvailableYears } from '@/lib/life/grouping'
import type { PublicCalendarDay, PublicMoment } from '@/lib/life/types'
import MealCard from './MealCard'

interface LifeHomeClientProps {
  initialMoments: PublicMoment[]
  initialNextCursor: string | null
  initialYear?: number
  initialCity?: string
  initialMonth: string
  initialCalendarDays: PublicCalendarDay[]
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

export default function LifeHomeClient({
  initialMoments,
  initialNextCursor,
  initialYear,
  initialCity,
  initialMonth,
  initialCalendarDays
}: LifeHomeClientProps) {
  const router = useRouter()
  const [moments, setMoments] = useState<PublicMoment[]>(initialMoments)
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(initialMonth)
  const [calendarDays, setCalendarDays] = useState<PublicCalendarDay[]>(initialCalendarDays)
  const [calendarLoading, setCalendarLoading] = useState(false)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const years = extractAvailableYears(moments)
  const displayYears = Array.from(
    new Set([...years, ...(initialYear ? [initialYear] : [])])
  ).sort((a, b) => b - a)

  const calendarCells = buildCalendarGrid(calendarMonth, calendarDays)
  const activeDayCount = calendarDays.length

  const visibleMoments = selectedDay
    ? moments.filter(m => m.localDay === selectedDay)
    : moments

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) return
    setLoadingMore(true)
    setLoadError(null)
    try {
      const sp = new URLSearchParams({ cursor: nextCursor, limit: '20' })
      if (initialYear) sp.set('year', String(initialYear))
      if (initialCity) sp.set('city', initialCity)
      const res = await fetch(`/api/life/moments?${sp.toString()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error(`加载失败 (${res.status})`)
      const json = (await res.json()) as {
        data?: PublicMoment[]
        page?: { nextCursor?: string | null }
      }
      const incoming = json.data || []
      setMoments(prev => {
        const seen = new Set(prev.map(m => m.id))
        return [...prev, ...incoming.filter(m => !seen.has(m.id))]
      })
      setNextCursor(json.page?.nextCursor ?? null)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '加载更多失败')
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleMonthChange(nextMonth: string) {
    setCalendarMonth(nextMonth)
    setSelectedDay(null)
    setCalendarLoading(true)
    try {
      const res = await fetch(`/api/life/calendar?month=${encodeURIComponent(nextMonth)}`, {
        cache: 'no-store'
      })
      if (!res.ok) {
        setCalendarDays([])
        return
      }
      const json = (await res.json()) as { data?: { days?: PublicCalendarDay[] } }
      setCalendarDays(json.data?.days || [])
    } catch {
      setCalendarDays([])
    } finally {
      setCalendarLoading(false)
    }
  }

  function shiftMonth(delta: number) {
    const [yStr, mStr] = calendarMonth.split('-')
    const date = new Date(Date.UTC(Number(yStr), Number(mStr) - 1 + delta, 1))
    const next = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
    void handleMonthChange(next)
  }

  function selectYear(year?: number) {
    const sp = new URLSearchParams()
    if (year) sp.set('year', String(year))
    if (initialCity) sp.set('city', initialCity)
    router.push(sp.size ? `/life?${sp.toString()}` : '/life')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => selectYear(undefined)}
            className={`rounded-full px-3 py-1 ${
              !initialYear
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            全部年份
          </button>
          {displayYears.map(year => (
            <button
              key={year}
              type="button"
              onClick={() => selectYear(year)}
              className={`rounded-full px-3 py-1 ${
                initialYear === year
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800'
              }`}
            >
              {year} 年
            </button>
          ))}
          {initialCity && (
            <button
              type="button"
              onClick={() => router.push(initialYear ? `/life?year=${initialYear}` : '/life')}
              className="rounded-full border border-stone-300 px-3 py-1 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
            >
              城市：{initialCity} ×
            </button>
          )}
        </div>

        <button
          type="button"
          aria-expanded={calendarOpen}
          onClick={() => setCalendarOpen(open => !open)}
          className="rounded border border-stone-300 px-3 py-1 text-xs text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
        >
          {calendarOpen ? '收起月历' : `按月展开日历 (${calendarMonth})`}
        </button>
      </div>

      {calendarOpen && (
        <section
          aria-label="按月公开记录日历"
          className="rounded-lg border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-900/50"
        >
          <div className="mb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="rounded border border-stone-300 px-2 py-0.5 dark:border-stone-700"
              >
                上月
              </button>
              <strong className="font-medium text-stone-900 dark:text-stone-100">
                {calendarMonth}
              </strong>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="rounded border border-stone-300 px-2 py-0.5 dark:border-stone-700"
              >
                下月
              </button>
            </div>
            <span className="text-stone-500 dark:text-stone-400">
              {calendarLoading ? '加载中…' : `本月有 ${activeDayCount} 天公开记录`}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-stone-400">
            {WEEKDAYS.map(day => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
            {calendarCells.map(cell => {
              if (!cell.inMonth) {
                return <div key={cell.dateKey} className="h-9" />
              }
              const hasRecords = cell.count > 0
              const isSelected = selectedDay === cell.dateKey
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  disabled={!hasRecords}
                  onClick={() => setSelectedDay(prev => (prev === cell.dateKey ? null : cell.dateKey))}
                  className={`flex h-9 flex-col items-center justify-center rounded text-xs transition-colors ${
                    isSelected
                      ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                      : hasRecords
                        ? 'border border-stone-300 bg-white font-medium text-stone-900 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100'
                        : 'text-stone-300 dark:text-stone-700'
                  }`}
                >
                  <span>{cell.dayOfMonth}</span>
                  {hasRecords && <span className="text-[9px] leading-none opacity-70">{cell.count}</span>}
                </button>
              )
            })}
          </div>

          {selectedDay && (
            <div className="mt-3 flex items-center justify-between text-xs text-stone-600 dark:text-stone-300">
              <span>已筛选：{selectedDay}</span>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="underline underline-offset-2"
              >
                显示全部日期
              </button>
            </div>
          )}
        </section>
      )}

      {visibleMoments.length === 0 ? (
        <div className="rounded-md border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
          当前筛选条件下暂无公开生活记录。
        </div>
      ) : (
        <div className="space-y-4">
          {visibleMoments.map((moment, idx) => (
            <MealCard key={moment.id} moment={moment} priorityImage={idx === 0} />
          ))}
        </div>
      )}

      {loadError && (
        <p className="text-center text-xs text-red-600 dark:text-red-400">{loadError}</p>
      )}

      {nextCursor && !selectedDay && (
        <div className="pt-2 text-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={handleLoadMore}
            className="rounded border border-stone-300 px-4 py-2 text-xs text-stone-700 hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            {loadingMore ? '加载中…' : '加载更多记录'}
          </button>
        </div>
      )}
    </div>
  )
}
