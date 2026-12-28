import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import LifeRefreshOnFocus from '@/components/life/LifeRefreshOnFocus'
import LifeSubnav from '@/components/life/LifeSubnav'
import MapExplorerClient from '@/components/life/MapExplorerClient'
import type { LifeMomentKind } from '@/lib/life/types'
import { getAtriumLifeClient, isAtriumLifeConfigured } from '@/lib/server/atriumLife'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: '足迹地图',
    description: '按地点与年份探索公开旅程与食记。',
    slug: 'map',
    lang: 'zh',
    hasTranslation: false
  })
}

const VALID_KINDS = new Set<LifeMomentKind>(['meal', 'stop', 'note'])

interface MapPageProps {
  searchParams: Promise<{ year?: string; kind?: string }>
}

export default async function MapPage({ searchParams }: MapPageProps) {
  const sp = await searchParams
  const rawYear = sp.year ? Number(sp.year) : undefined
  const year =
    rawYear && Number.isSafeInteger(rawYear) && rawYear >= 1970 && rawYear <= 2100 ? rawYear : undefined
  const rawKind = sp.kind?.trim() || ''
  const kind = VALID_KINDS.has(rawKind as LifeMomentKind) ? (rawKind as LifeMomentKind) : undefined

  if (!isAtriumLifeConfigured()) {
    return (
      <ContainerServer title="足迹地图" fullWidth lang="zh" switchPath="/" hasTranslation={false}>
        <LifeSubnav active="map" />
        <p className="rounded-md border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
          生活公开服务尚未启用。
        </p>
      </ContainerServer>
    )
  }

  let errorMsg: string | null = null
  let mapData: Awaited<ReturnType<ReturnType<typeof getAtriumLifeClient>['getMap']>> = {
    clustered: false,
    places: [],
    trips: [],
    years: []
  }

  try {
    mapData = await getAtriumLifeClient().getMap({ year, kind })
  } catch {
    errorMsg = '暂时无法加载地图数据，请稍后重试。'
  }

  return (
    <ContainerServer title="足迹地图" fullWidth lang="zh" switchPath="/" hasTranslation={false}>
      <LifeRefreshOnFocus />
      <LifeSubnav active="map" />

      <header className="mb-6">
        <h1 className="text-2xl font-medium text-stone-900 dark:text-stone-100">足迹地图</h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          仅包含明确授权公开的城市级或分店级地点，隐藏位置的记录不会出现在地图或聚合统计中。
        </p>
      </header>

      {errorMsg ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {errorMsg}
        </div>
      ) : (
        <MapExplorerClient initialData={mapData} initialYear={year} initialKind={kind} />
      )}
    </ContainerServer>
  )
}
