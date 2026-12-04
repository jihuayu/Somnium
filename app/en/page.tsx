import { buildHomeMetadata, renderHomePage } from '@/lib/pages/homePage'

export const revalidate = 300
export const metadata = buildHomeMetadata('en')

export default async function EnHomePage() {
  return renderHomePage('en')
}
