import type { Metadata } from 'next'
import {
  buildPaginationMetadata,
  generatePaginationStaticParams,
  renderPaginationPage
} from '@/lib/pages/paginationPage'

export const revalidate = 300

export async function generateStaticParams() {
  return generatePaginationStaticParams('en')
}

interface PageProps {
  params: Promise<{ page: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { page } = await params
  return buildPaginationMetadata(page, 'en')
}

export default async function EnPaginationPage({ params }: PageProps) {
  const { page } = await params
  return renderPaginationPage(page, 'en')
}
