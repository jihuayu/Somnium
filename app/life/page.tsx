import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import LifeHomeClient from '@/components/life/LifeHomeClient'
import LifeRefreshOnFocus from '@/components/life/LifeRefreshOnFocus'
import LifeSubnav from '@/components/life/LifeSubnav'
import { extractYearMonth } from '@/lib/life/grouping'
import { getAtriumLifeClient, isAtriumLifeConfigured } from '@/lib/server/atriumLife'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: '生活',
    description: '旅程、食记与日常片段。',
    slug: 'life',
    lang: 'zh',
    hasTranslation: false
  })
}

interface LifePageProps {
  searchParams: Promise<{ year?: string; city?: string }>
}

export default async function LifePage({ searchParams }: LifePageProps) {
  const sp = await searchParams
  const rawYear = sp.year ? Number(sp.year) : undefined
  const year = rawYear && Number.isSafeInteger(rawYear) && rawYear >= 1970 && rawYear <= 2100 ? rawYear : undefined
  const city = sp.city?.trim() || undefined

  const defaultMonth = new Date().toISOString().slice(0, 7)

  if (!isAtriumLifeConfigured()) {
    return (
      <ContainerServer fullWidth title="生活" lang="zh" switchPath="/" hasTranslation={false}>
        <LifeSubnav active="life" />
        <div className="rounded-md border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
          生活公开服务尚未启用或未配置 `ATRIUM_LIFE_API_URL`。
        </div>
      </ContainerServer>
    )
  }

  const client = getAtriumLifeClient()
  let momentsError: string | null = null
  let initialMoments: Awaited<ReturnType<typeof client.listMoments>>['data'] = []
  let nextCursor: string | null = null
  let initialMonth = defaultMonth
  let initialCalendarDays: Awaited<ReturnType<typeof client.getCalendar>>['days'] = []

  try {
    const res = await client.listMoments({ year, city, limit: 20 })
    initialMoments = res.data
    nextCursor = res.page?.nextCursor ?? null
    const latestMonth = initialMoments[0] ? extractYearMonth(initialMoments[0].localDay) : null
    if (latestMonth) initialMonth = latestMonth
    const cal = await client.getCalendar(initialMonth).catch(() => null)
    if (cal) initialCalendarDays = cal.days
  } catch {
    momentsError = '暂时无法连接到 Atrium Life 公开服务，请稍后重试。'
  }

  return (
    <ContainerServer fullWidth title="生活" lang="zh" switchPath="/" hasTranslation={false}>
      <LifeRefreshOnFocus />
      <LifeSubnav active="life" />

      <header className="mb-6">
        <h1 className="text-2xl font-medium text-stone-900 dark:text-stone-100">生活</h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          近期公开的用餐、旅程与日常片段。
        </p>
      </header>

      {momentsError ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {momentsError}
        </div>
      ) : (
        <LifeHomeClient
          initialMoments={initialMoments}
          initialNextCursor={nextCursor}
          initialYear={year}
          initialCity={city}
          initialMonth={initialMonth}
          initialCalendarDays={initialCalendarDays}
        />
      )}
    </ContainerServer>
  )
}
