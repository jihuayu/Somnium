import type { Metadata } from 'next'
import {
  buildTagMetadata,
  generateTagStaticParams,
  renderTagPage
} from '@/lib/pages/tagPage'

export const revalidate = 300

export async function generateStaticParams() {
  return generateTagStaticParams('en')
}

interface TagPageProps {
  params: Promise<{ tag: string }>
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { tag } = await params
  return buildTagMetadata(tag, 'en')
}

export default async function EnTagPage({ params }: TagPageProps) {
  const { tag } = await params
  return renderTagPage(tag, 'en')
}
