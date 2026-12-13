import { buildTopicsMetadata, renderHomePage } from '@/lib/pages/homePage'

export const revalidate = 300
export const metadata = buildTopicsMetadata('zh')

export default async function TopicsPage() {
  return renderHomePage('zh', true)
}
