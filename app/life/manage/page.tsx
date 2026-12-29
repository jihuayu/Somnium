import AuthorGate from '@/components/life/AuthorGate'
import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import LifeSubnav from '@/components/life/LifeSubnav'
import ManageWorkspaceClient from '@/components/life/ManageWorkspaceClient'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: '生活管理工作台 · 作者工作区',
    description: '待核对、全部记录、行程编排与公开预览（作者专用）。',
    slug: 'life/manage',
    lang: 'zh',
    hasTranslation: false,
    noIndex: true
  })
}

export default async function LifeManagePage() {
  return (
    <ContainerServer title="生活管理工作台" fullWidth lang="zh" switchPath="/" hasTranslation={false}>
      <LifeSubnav active="manage" showAdminLinks />
      <header className="mb-6">
        <h1 className="text-xl font-medium text-stone-900 dark:text-stone-100">生活管理工作台</h1>
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          默认打开「待核对」队列；工作稿修改不会自动公开，发布与撤回均通过版本化快照事务执行。
        </p>
      </header>
      <AuthorGate><ManageWorkspaceClient /></AuthorGate>
    </ContainerServer>
  )
}
