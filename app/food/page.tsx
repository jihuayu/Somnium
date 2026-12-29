import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import FoodListClient from '@/components/life/FoodListClient'
import LifeRefreshOnFocus from '@/components/life/LifeRefreshOnFocus'
import LifeSubnav from '@/components/life/LifeSubnav'
import { getAtriumLifeClient, isAtriumLifeConfigured } from '@/lib/server/atriumLife'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: '食记',
    description: '最近吃过的饭与按分店整理的回访记录。',
    slug: 'food',
    lang: 'zh',
    hasTranslation: false
  })
}

interface FoodPageProps {
  searchParams: Promise<{ view?: string; city?: string }>
}

export default async function FoodPage({ searchParams }: FoodPageProps) {
  const sp = await searchParams
  const initialView = sp.view === 'places' ? 'places' : 'recent'
  const city = sp.city?.trim() || undefined

  if (!isAtriumLifeConfigured()) {
    return (
      <ContainerServer fullWidth title="食记" lang="zh" switchPath="/" hasTranslation={false}>
        <LifeSubnav active="food" />
        <p className="rounded-md border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
          生活公开服务尚未启用。
        </p>
      </ContainerServer>
    )
  }

  const client = getAtriumLifeClient()
  let errorMsg: string | null = null
  let recentMeals: Awaited<ReturnType<typeof client.listMoments>>['data'] = []
  let restaurants: Awaited<ReturnType<typeof client.listRestaurants>>['data'] = []

  try {
    const [mealsRes, placesRes] = await Promise.all([
      client.listMoments({ kind: 'meal', city, limit: 30 }),
      client.listRestaurants({ city, limit: 50 })
    ])
    recentMeals = mealsRes.data
    restaurants = placesRes.data
  } catch {
    errorMsg = '暂时无法加载食记数据，请稍后重试。'
  }

  return (
    <ContainerServer fullWidth title="食记" lang="zh" switchPath="/" hasTranslation={false}>
      <LifeRefreshOnFocus />
      <LifeSubnav active="food" />

      <header className="mb-6">
        <h1 className="text-2xl font-medium text-stone-900 dark:text-stone-100">食记</h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          按时间回看最近吃过，或按分店查看历次点单与回访记录。
        </p>
      </header>

      {errorMsg ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {errorMsg}
        </div>
      ) : (
        <FoodListClient
          initialView={initialView}
          recentMeals={recentMeals}
          restaurants={restaurants}
        />
      )}
    </ContainerServer>
  )
}
