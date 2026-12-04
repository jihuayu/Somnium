import type { Metadata } from 'next'
import {
  buildTagMetadata,
  generateTagStaticParams,
  renderTagPage
} from '@/lib/pages/tagPage'

export const revalidate = 300

export async function generateStaticParams() {
  return generateTagStaticParams('zh')
}

interface TagPageProps {
  params: Promise<{ tag: string }>
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { tag } = await params
  return buildTagMetadata(tag, 'zh')
}

export default async function TagPage({ params }: TagPageProps) {
  const { tag } = await params
  return renderTagPage(tag, 'zh')
}
