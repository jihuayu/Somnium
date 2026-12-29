import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ContainerServer from '@/components/ContainerServer'
import LifeRefreshOnFocus from '@/components/life/LifeRefreshOnFocus'
import LifeSubnav from '@/components/life/LifeSubnav'
import MealCard from '@/components/life/MealCard'
import {
  computeDeterministicMealStats,
  formatLocalDayZh,
  formatMinorCurrency,
  LIFE_REVISIT_LABELS
} from '@/lib/life/grouping'
import {
  getAtriumLifeClient,
  isAtriumLifeConfigured,
  isAtriumLifeNotFoundError
} from '@/lib/server/atriumLife'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

interface FoodDetailPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: FoodDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  return buildPageMetadata({
    title: '餐厅食记',
    description: '分店回访历史、历次菜品与关联旅程。',
    slug: `food/${slug}`,
    lang: 'zh',
    hasTranslation: false
  })
}

export default async function FoodDetailPage({ params }: FoodDetailPageProps) {
  const { slug } = await params
  if (!isAtriumLifeConfigured()) {
    notFound()
  }

  let restaurant
  try {
    restaurant = await getAtriumLifeClient().getRestaurant(slug)
  } catch (error) {
    if (isAtriumLifeNotFoundError(error)) {
      notFound()
    }
    return (
      <ContainerServer fullWidth title="餐厅食记" lang="zh" switchPath="/" hasTranslation={false}>
        <LifeSubnav active="food" />
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          暂时无法加载该分店信息，请稍后重试。
        </div>
      </ContainerServer>
    )
  }

  const displayTitle = restaurant.branch
    ? `${restaurant.name}（${restaurant.branch}）`
    : restaurant.name
  const mealStats = computeDeterministicMealStats(restaurant.visits)

  return (
    <ContainerServer fullWidth title={displayTitle} lang="zh" switchPath="/" hasTranslation={false}>
      <LifeRefreshOnFocus />
      <LifeSubnav active="food" />

      <header className="mb-8 space-y-2 border-b border-stone-200 pb-6 dark:border-stone-800">
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
          <span>{restaurant.city}</span>
          <span>· 公开到访 {restaurant.visitCount} 次</span>
          <span>· 最近一次 {formatLocalDayZh(restaurant.latestLocalDay)}</span>
          {restaurant.revisit && (
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-700 dark:bg-stone-800 dark:text-stone-300">
              {LIFE_REVISIT_LABELS[restaurant.revisit]}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-medium text-stone-900 dark:text-stone-100">{displayTitle}</h1>

        {restaurant.recentDishes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {restaurant.recentDishes.map(dish => (
              <span
                key={dish}
                className="rounded-full border border-stone-200 px-2.5 py-0.5 text-xs text-stone-600 dark:border-stone-700 dark:text-stone-300"
              >
                {dish}
              </span>
            ))}
          </div>
        )}

        {mealStats.byCurrency.length > 0 && (
          <p className="pt-1 text-xs text-stone-500 dark:text-stone-400">
            公开花费统计（按餐次去重）：
            {mealStats.byCurrency
              .map(item => `${formatMinorCurrency(item.totalMinor, item.currency)}（${item.pricedMealCount} 餐）`)
              .join('；')}
            {mealStats.missingPriceCount > 0 ? `；另有 ${mealStats.missingPriceCount} 餐未公开金额` : ''}
          </p>
        )}

        {restaurant.linkedTrips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-stone-500 dark:text-stone-400">
            <span>关联旅程：</span>
            {restaurant.linkedTrips.map(trip => (
              <Link
                key={trip.id}
                href={`/trip/${encodeURIComponent(trip.slug)}`}
                prefetch={false}
                className="underline decoration-stone-300 underline-offset-2 hover:text-stone-900 dark:hover:text-stone-100"
              >
                {trip.title}
              </Link>
            ))}
          </div>
        )}
      </header>

      <section aria-label="历次到访记录" className="space-y-4">
        <h2 className="text-sm font-medium text-stone-900 dark:text-stone-100">
          历次到访 ({restaurant.visits.length})
        </h2>
        {restaurant.visits.map((visit, idx) => (
          <MealCard key={visit.id} moment={visit} priorityImage={idx === 0} hidePlaceLink />
        ))}
      </section>

      <footer className="mt-8 border-t border-stone-200 pt-4 text-xs text-stone-500 dark:border-stone-800">
        <Link href="/food?view=places" prefetch={false} className="hover:text-stone-900 hover:underline dark:hover:text-stone-100">
          ← 返回按店列表
        </Link>
      </footer>
    </ContainerServer>
  )
}
