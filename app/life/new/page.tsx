import AuthorGate from '@/components/life/AuthorGate'
import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import LifeSubnav from '@/components/life/LifeSubnav'
import MomentEditor from '@/components/life/MomentEditor'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: '快速记录 · 作者工作区',
    description: '私密生活记录录入（作者专用）。',
    slug: 'life/new',
    lang: 'zh',
    hasTranslation: false,
    noIndex: true
  })
}

export default async function LifeNewPage() {
  return (
    <ContainerServer fullWidth title="快速记录" lang="zh" switchPath="/" hasTranslation={false}>
      <LifeSubnav active="manage" showAdminLinks />
      <header className="mb-6">
        <h1 className="text-xl font-medium text-stone-900 dark:text-stone-100">快速记录</h1>
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          所有新记录默认保存为私密草稿、位置隐藏、价格隐藏；仅在公开预览明确发布后才对访客可见。
        </p>
      </header>
      <AuthorGate><MomentEditor mode="create" /></AuthorGate>
    </ContainerServer>
  )
}
