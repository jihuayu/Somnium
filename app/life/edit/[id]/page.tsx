import AuthorGate from '@/components/life/AuthorGate'
import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import LifeSubnav from '@/components/life/LifeSubnav'
import MomentEditor from '@/components/life/MomentEditor'
import { buildPageMetadata } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

interface LifeEditPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: LifeEditPageProps): Promise<Metadata> {
  const { id } = await params
  return buildPageMetadata({
    title: '编辑记录 · 作者工作区',
    description: '编辑与纠错私密工作稿（作者专用）。',
    slug: `life/edit/${id}`,
    lang: 'zh',
    hasTranslation: false,
    noIndex: true
  })
}

export default async function LifeEditPage({ params }: LifeEditPageProps) {
  const { id } = await params
  return (
    <ContainerServer fullWidth title="编辑记录" lang="zh" switchPath="/" hasTranslation={false}>
      <LifeSubnav active="manage" showAdminLinks />
      <header className="mb-6">
        <h1 className="text-xl font-medium text-stone-900 dark:text-stone-100">编辑与纠错</h1>
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          修改仅影响工作稿，不会改变已公开版本；支持并发版本校验（409 冲突提示）。
        </p>
      </header>
      <AuthorGate><MomentEditor mode="edit" momentId={id} /></AuthorGate>
    </ContainerServer>
  )
}
