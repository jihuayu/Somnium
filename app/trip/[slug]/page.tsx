import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ContainerServer from '@/components/ContainerServer'
import LifeRefreshOnFocus from '@/components/life/LifeRefreshOnFocus'
import LifeSubnav from '@/components/life/LifeSubnav'
import TripDetailClient from '@/components/life/TripDetailClient'
import { computeTripDayCount, formatDateRangeZh } from '@/lib/life/grouping'
import {
  getAtriumLifeClient,
  isAtriumLifeConfigured,
  isAtriumLifeNotFoundError
} from '@/lib/server/atriumLife'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

interface TripDetailPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: TripDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  return buildPageMetadata({
    title: '旅程详情',
    description: '按日排版的公开旅程图文与站点回放。',
    slug: `trip/${slug}`,
    lang: 'zh',
    hasTranslation: false
  })
}

export default async function TripDetailPage({ params }: TripDetailPageProps) {
  const { slug } = await params
  if (!isAtriumLifeConfigured()) {
    notFound()
  }

  let trip
  try {
    trip = await getAtriumLifeClient().getTrip(slug)
  } catch (error) {
    if (isAtriumLifeNotFoundError(error)) {
      notFound()
    }
    return (
      <ContainerServer fullWidth title="旅程详情" lang="zh" switchPath="/" hasTranslation={false}>
        <LifeSubnav active="trip" />
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          暂时无法加载该趟旅程，请稍后重试。
        </div>
      </ContainerServer>
    )
  }

  return (
    <ContainerServer title={trip.title} fullWidth lang="zh" switchPath="/" hasTranslation={false}>
      <LifeRefreshOnFocus />
      <LifeSubnav active="trip" />

      <header className="mb-8 space-y-2 border-b border-stone-200 pb-6 dark:border-stone-800">
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {formatDateRangeZh(trip.startDate, trip.endDate)} · {computeTripDayCount(trip.startDate, trip.endDate)} 天
          {trip.cities.length > 0 ? ` · ${trip.cities.join(' → ')}` : ''}
        </p>
        <h1 className="text-2xl font-medium text-stone-900 dark:text-stone-100">{trip.title}</h1>
        {trip.intro && (
          <p className="max-w-2xl text-sm leading-relaxed text-stone-600 dark:text-stone-300">
            {trip.intro}
          </p>
        )}
        {trip.articleSlug && (
          <p className="pt-1 text-xs">
            关联游记文章：
            <Link
              href={`/${encodeURIComponent(trip.articleSlug)}`}
              className="ml-1 underline underline-offset-2 hover:text-stone-900 dark:hover:text-stone-100"
            >
              阅读完整长文 →
            </Link>
          </p>
        )}
      </header>

      <TripDetailClient trip={trip} />
    </ContainerServer>
  )
}
