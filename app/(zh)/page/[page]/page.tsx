import type { Metadata } from 'next'
import {
  buildPaginationMetadata,
  generatePaginationStaticParams,
  renderPaginationPage
} from '@/lib/pages/paginationPage'

export const revalidate = 300

export async function generateStaticParams() {
  return generatePaginationStaticParams('zh')
}

interface PageProps {
  params: Promise<{ page: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { page } = await params
  return buildPaginationMetadata(page, 'zh')
}

export default async function PaginationPage({ params }: PageProps) {
  const { page } = await params
  return renderPaginationPage(page, 'zh')
}
