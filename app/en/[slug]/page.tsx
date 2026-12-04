import type { Metadata } from 'next'
import {
  buildSlugMetadata,
  generateSlugStaticParams,
  renderSlugPage
} from '@/lib/pages/slugPage'

export const revalidate = 300

export async function generateStaticParams() {
  return generateSlugStaticParams('en')
}

interface SlugPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: SlugPageProps): Promise<Metadata> {
  const { slug } = await params
  return buildSlugMetadata(slug, 'en')
}

export default async function EnSlugPage({ params }: SlugPageProps) {
  const { slug } = await params
  return renderSlugPage(slug, 'en')
}
