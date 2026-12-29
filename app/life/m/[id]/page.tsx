import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ContainerServer from '@/components/ContainerServer'
import LifeImage from '@/components/life/LifeImage'
import LifeRefreshOnFocus from '@/components/life/LifeRefreshOnFocus'
import LifeSubnav from '@/components/life/LifeSubnav'
import {
  formatLocalDayZh,
  formatMinorCurrency,
  LIFE_KIND_LABELS,
  LIFE_REVISIT_LABELS
} from '@/lib/life/grouping'
import {
  getAtriumLifeClient,
  isAtriumLifeConfigured,
  isAtriumLifeNotFoundError
} from '@/lib/server/atriumLife'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

interface MomentDetailPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: MomentDetailPageProps): Promise<Metadata> {
  const { id } = await params
  return buildPageMetadata({
    title: '生活记录',
    description: '单条公开生活记录详情。',
    slug: `life/m/${id}`,
    lang: 'zh',
    hasTranslation: false
  })
}

export default async function MomentDetailPage({ params }: MomentDetailPageProps) {
  const { id } = await params
  if (!isAtriumLifeConfigured()) {
    notFound()
  }

  let moment
  try {
    moment = await getAtriumLifeClient().getMoment(id)
  } catch (error) {
    if (isAtriumLifeNotFoundError(error)) {
      notFound()
    }
    return (
      <ContainerServer fullWidth title="生活记录" lang="zh" switchPath="/" hasTranslation={false}>
        <LifeSubnav active="life" />
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          暂时无法加载该条记录，请稍后重试。
        </div>
      </ContainerServer>
    )
  }

  const kindLabel = LIFE_KIND_LABELS[moment.kind] || '记录'
  const revisitLabel = moment.meal?.revisit ? LIFE_REVISIT_LABELS[moment.meal.revisit] : null
  const hasPublicPrice =
    typeof moment.meal?.totalMinor === 'number' && Number.isFinite(moment.meal.totalMinor)

  return (
    <ContainerServer fullWidth title={`${kindLabel} · ${moment.localDay}`} lang="zh" switchPath="/" hasTranslation={false}>
      <LifeRefreshOnFocus />
      <LifeSubnav active="life" />

      <article className="space-y-6">
        <header className="space-y-2 border-b border-stone-200 pb-4 dark:border-stone-800">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span className="rounded bg-stone-100 px-2 py-0.5 font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
              {kindLabel}
            </span>
            <time dateTime={moment.localDay}>
              {formatLocalDayZh(moment.localDay)}
              {moment.occurredTime ? ` ${moment.occurredTime}` : ''}
              {!moment.occurredTime && moment.period ? ` · ${moment.period}` : ''}
            </time>
            {moment.location && (
              <span>
                ·{' '}
                {moment.location.level === 'place' && moment.location.placeSlug ? (
                  <Link
                    href={`/food/${encodeURIComponent(moment.location.placeSlug)}`}
                    prefetch={false}
                    className="underline decoration-stone-300 underline-offset-2 hover:text-stone-900 dark:hover:text-stone-100"
                  >
                    {moment.location.label}
                  </Link>
                ) : (
                  moment.location.label
                )}
              </span>
            )}
          </div>
          <h1 className="text-xl font-medium text-stone-900 dark:text-stone-100">
            {moment.location?.label || `${formatLocalDayZh(moment.localDay)}的${kindLabel}`}
          </h1>
        </header>

        {moment.body && (
          <div className="whitespace-pre-line text-base leading-relaxed text-stone-800 dark:text-stone-200">
            {moment.body}
          </div>
        )}

        {moment.meal && (
          <section className="rounded-md border border-stone-200 bg-stone-50/70 p-4 text-sm dark:border-stone-800 dark:bg-stone-900/50">
            <h2 className="text-xs font-medium text-stone-500 dark:text-stone-400">用餐信息</h2>
            {moment.meal.dishes.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2">
                {moment.meal.dishes.map(dish => (
                  <li
                    key={`${dish.position}-${dish.name}`}
                    className="rounded-full border border-stone-200 bg-white px-3 py-0.5 text-xs text-stone-700 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-300"
                  >
                    {dish.name}
                    {dish.comment ? ` · ${dish.comment}` : ''}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-stone-600 dark:text-stone-400">
              {revisitLabel && <span>是否再来：{revisitLabel}</span>}
              {hasPublicPrice && (
                <span>
                  公开花费：{formatMinorCurrency(moment.meal.totalMinor as number, moment.meal.currency || 'CNY')}
                  {moment.meal.partySize ? `（${moment.meal.partySize} 人）` : ''}
                </span>
              )}
            </div>
          </section>
        )}

        {moment.photos.length > 0 && (
          <div className="space-y-4">
            {moment.photos.map((photo, index) => (
              <LifeImage
                key={photo.linkId}
                photo={photo}
                variant="display"
                priority={index === 0}
                showCaption
              />
            ))}
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
          <Link href="/life" prefetch={false} className="hover:text-stone-900 hover:underline dark:hover:text-stone-100">
            ← 返回生活列表
          </Link>
          {moment.trip && (
            <Link
              href={`/trip/${encodeURIComponent(moment.trip.slug)}`}
              prefetch={false}
              className="hover:text-stone-900 hover:underline dark:hover:text-stone-100"
            >
              回到旅程：{moment.trip.title} →
            </Link>
          )}
        </footer>
      </article>
    </ContainerServer>
  )
}
