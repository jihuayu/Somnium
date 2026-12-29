import type { Metadata } from 'next'
import Link from 'next/link'
import ContainerServer from '@/components/ContainerServer'
import LifeImage from '@/components/life/LifeImage'
import LifeRefreshOnFocus from '@/components/life/LifeRefreshOnFocus'
import LifeSubnav from '@/components/life/LifeSubnav'
import {
  computeTripDayCount,
  extractTripYears,
  filterTripsByYear,
  formatDateRangeZh
} from '@/lib/life/grouping'
import { getAtriumLifeClient, isAtriumLifeConfigured } from '@/lib/server/atriumLife'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: '旅程',
    description: '按年整理的公开旅程与每日图文。',
    slug: 'trip',
    lang: 'zh',
    hasTranslation: false
  })
}

interface TripListPageProps {
  searchParams: Promise<{ year?: string }>
}

export default async function TripListPage({ searchParams }: TripListPageProps) {
  const sp = await searchParams
  const rawYear = sp.year ? Number(sp.year) : undefined
  const selectedYear =
    rawYear && Number.isSafeInteger(rawYear) && rawYear >= 1970 && rawYear <= 2100 ? rawYear : undefined

  if (!isAtriumLifeConfigured()) {
    return (
      <ContainerServer fullWidth title="旅程" lang="zh" switchPath="/" hasTranslation={false}>
        <LifeSubnav active="trip" />
        <p className="rounded-md border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
          生活公开服务尚未启用。
        </p>
      </ContainerServer>
    )
  }

  let trips: Awaited<ReturnType<ReturnType<typeof getAtriumLifeClient>['listTrips']>>['data'] = []
  let errorMsg: string | null = null

  try {
    const res = await getAtriumLifeClient().listTrips({ limit: 50 })
    trips = res.data
  } catch {
    errorMsg = '暂时无法加载旅程列表，请稍后重试。'
  }

  const allYears = extractTripYears(trips)
  const visibleTrips = filterTripsByYear(trips, selectedYear)

  return (
    <ContainerServer fullWidth title="旅程" lang="zh" switchPath="/" hasTranslation={false}>
      <LifeRefreshOnFocus />
      <LifeSubnav active="trip" />

      <header className="mb-6">
        <h1 className="text-2xl font-medium text-stone-900 dark:text-stone-100">旅程</h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          按年份整理的旅行封面与每日路线。跨年旅程会在涉及的年份中各自出现且不重复计数。
        </p>
      </header>

      {allYears.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2 text-xs">
          <Link
            href="/trip"
            prefetch={false}
            className={`rounded-full px-3 py-1 ${
              !selectedYear
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
            }`}
          >
            全部年份
          </Link>
          {allYears.map(year => (
            <Link
              key={year}
              href={`/trip?year=${year}`}
              prefetch={false}
              className={`rounded-full px-3 py-1 ${
                selectedYear === year
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
              }`}
            >
              {year} 年
            </Link>
          ))}
        </div>
      )}

      {errorMsg ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {errorMsg}
        </div>
      ) : visibleTrips.length === 0 ? (
        <p className="rounded-md border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
          暂无公开旅程。
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {visibleTrips.map((trip, idx) => (
            <Link
              key={trip.id}
              href={`/trip/${encodeURIComponent(trip.slug)}`}
              prefetch={false}
              className="group flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white/80 transition-colors hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900/50 dark:hover:border-stone-600"
            >
              {trip.cover ? (
                <LifeImage photo={trip.cover} variant="thumb" priority={idx === 0} />
              ) : (
                <div className="flex aspect-[16/9] items-center justify-center bg-stone-100 text-xs text-stone-400 dark:bg-stone-800/70">
                  纯文字旅程
                </div>
              )}
              <div className="flex flex-1 flex-col p-4">
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {formatDateRangeZh(trip.startDate, trip.endDate)} · {computeTripDayCount(trip.startDate, trip.endDate)} 天
                </p>
                <h2 className="mt-1 text-lg font-medium text-stone-900 group-hover:underline dark:text-stone-100">
                  {trip.title}
                </h2>
                {trip.intro && (
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                    {trip.intro}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-[11px] text-stone-500 dark:text-stone-400">
                  {trip.cities.length > 0 && <span>{trip.cities.join(' · ')}</span>}
                  <span>· {trip.momentCount} 条记录</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </ContainerServer>
  )
}
