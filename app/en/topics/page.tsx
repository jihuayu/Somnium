import { buildTopicsMetadata, renderHomePage } from '@/lib/pages/homePage'

export const revalidate = 300
export const metadata = buildTopicsMetadata('en')

export default async function EnTopicsPage() {
  return renderHomePage('en', true)
}
