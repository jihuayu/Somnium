import { buildSearchMetadata, renderSearchPage } from '@/lib/pages/searchPage'

export const revalidate = 86400
export const metadata = buildSearchMetadata('zh')

export default async function SearchPage() {
  return renderSearchPage('zh')
}
