'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatLocalDayZh, LIFE_REVISIT_LABELS } from '@/lib/life/grouping'
import type { PublicMoment, PublicRestaurantSummary } from '@/lib/life/types'
import MealCard from './MealCard'

interface FoodListClientProps {
  initialView: 'recent' | 'places'
  recentMeals: PublicMoment[]
  restaurants: PublicRestaurantSummary[]
}

export default function FoodListClient({
  initialView,
  recentMeals,
  restaurants
}: FoodListClientProps) {
  const [view, setView] = useState<'recent' | 'places'>(initialView)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2" role="tablist" aria-label="食记视图切换">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'recent'}
          onClick={() => setView('recent')}
          className={`rounded-full px-3.5 py-1 text-xs ${
            view === 'recent'
              ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
              : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
          }`}
        >
          最近吃过 ({recentMeals.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'places'}
          onClick={() => setView('places')}
          className={`rounded-full px-3.5 py-1 text-xs ${
            view === 'places'
              ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
              : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
          }`}
        >
          按店 ({restaurants.length})
        </button>
      </div>

      {view === 'recent' ? (
        recentMeals.length === 0 ? (
          <p className="rounded border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
            暂无公开用餐记录。
          </p>
        ) : (
          <div className="space-y-4">
            {recentMeals.map((meal, idx) => (
              <MealCard key={meal.id} moment={meal} priorityImage={idx === 0} />
            ))}
          </div>
        )
      ) : restaurants.length === 0 ? (
        <p className="rounded border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
          暂无公开到分店级的餐厅记录。
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {restaurants.map(place => (
            <Link
              key={place.slug}
              href={`/food/${encodeURIComponent(place.slug)}`}
              prefetch={false}
              className="group block rounded-md border border-stone-200 bg-white/80 p-4 transition-colors hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900/50 dark:hover:border-stone-600"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-stone-900 group-hover:underline dark:text-stone-100">
                    {place.name}
                    {place.branch ? `（${place.branch}）` : ''}
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    {place.city} · 去过 {place.visitCount} 次 · 最近 {formatLocalDayZh(place.latestLocalDay)}
                  </p>
                </div>
                {place.revisit && (
                  <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                    {LIFE_REVISIT_LABELS[place.revisit]}
                  </span>
                )}
              </div>

              {place.recentDishes.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {place.recentDishes.slice(0, 6).map(dish => (
                    <span
                      key={`${place.slug}-${dish}`}
                      className="rounded-full border border-stone-200 px-2 py-0.5 text-[11px] text-stone-600 dark:border-stone-700 dark:text-stone-300"
                    >
                      {dish}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
