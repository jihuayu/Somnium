import { buildSearchMetadata, renderSearchPage } from '@/lib/pages/searchPage'

export const revalidate = 300
export const metadata = buildSearchMetadata('en')

export default async function EnSearchPage() {
  return renderSearchPage('en')
}
