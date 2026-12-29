import Link from 'next/link'
import {
  formatLocalDayZh,
  formatMinorCurrency,
  LIFE_KIND_LABELS,
  LIFE_REVISIT_LABELS
} from '@/lib/life/grouping'
import type { PublicMoment } from '@/lib/life/types'
import LifeImage from './LifeImage'

interface MealCardProps {
  moment: PublicMoment
  priorityImage?: boolean
  hideTripLink?: boolean
  hidePlaceLink?: boolean
  compact?: boolean
}

export default function MealCard({
  moment,
  priorityImage = false,
  hideTripLink = false,
  hidePlaceLink = false,
  compact = false
}: MealCardProps) {
  const kindLabel = LIFE_KIND_LABELS[moment.kind] || '记录'
  const revisitLabel = moment.meal?.revisit ? LIFE_REVISIT_LABELS[moment.meal.revisit] : null
  const hasPublicPrice =
    typeof moment.meal?.totalMinor === 'number' && Number.isFinite(moment.meal.totalMinor)

  return (
    <article
      id={`moment-${moment.id}`}
      data-moment-id={moment.id}
      data-local-day={moment.localDay}
      className="rounded-md border border-stone-200 bg-white/80 p-4 transition-colors dark:border-stone-800 dark:bg-stone-900/50"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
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
              {moment.location.level === 'place' && moment.location.placeSlug && !hidePlaceLink ? (
                <Link
                  href={`/food/${encodeURIComponent(moment.location.placeSlug)}`}
                  prefetch={false}
                  className="underline decoration-stone-300 underline-offset-2 hover:text-stone-900 dark:decoration-stone-600 dark:hover:text-stone-100"
                >
                  {moment.location.label}
                </Link>
              ) : (
                <span>{moment.location.label}</span>
              )}
            </span>
          )}
        </div>

        <Link
          href={`/life/m/${encodeURIComponent(moment.id)}`}
          prefetch={false}
          className="text-stone-400 hover:text-stone-700 hover:underline dark:text-stone-500 dark:hover:text-stone-200"
        >
          详情 →
        </Link>
      </header>

      {moment.body && (
        <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-stone-800 dark:text-stone-200">
          {moment.body}
        </p>
      )}

      {moment.meal && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
          {moment.meal.dishes.map(dish => (
            <span
              key={`${moment.id}-dish-${dish.position}-${dish.name}`}
              className="rounded-full border border-stone-200 px-2.5 py-0.5 dark:border-stone-700"
            >
              {dish.name}
            </span>
          ))}
          {revisitLabel && (
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-stone-700 dark:bg-stone-800 dark:text-stone-300">
              {revisitLabel}
            </span>
          )}
          {hasPublicPrice && (
            <span className="text-stone-500 dark:text-stone-400">
              {formatMinorCurrency(moment.meal.totalMinor as number, moment.meal.currency || 'CNY')}
              {moment.meal.partySize ? ` / ${moment.meal.partySize}人` : ''}
            </span>
          )}
        </div>
      )}

      {!compact && moment.photos.length > 0 && (
        <div
          className={`mt-3 grid gap-2 ${
            moment.photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {moment.photos.map((photo, index) => (
            <LifeImage
              key={photo.linkId}
              photo={photo}
              variant={moment.photos.length === 1 ? 'display' : 'thumb'}
              priority={priorityImage && index === 0}
              showCaption={Boolean(photo.caption)}
            />
          ))}
        </div>
      )}

      {!hideTripLink && moment.trip && (
        <footer className="mt-3 border-t border-stone-100 pt-2 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
          所属旅程：
          <Link
            href={`/trip/${encodeURIComponent(moment.trip.slug)}`}
            prefetch={false}
            className="ml-1 underline decoration-stone-300 underline-offset-2 hover:text-stone-900 dark:decoration-stone-600 dark:hover:text-stone-100"
          >
            {moment.trip.title}
          </Link>
        </footer>
      )}
    </article>
  )
}
