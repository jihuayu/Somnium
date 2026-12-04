import { handleFeedGet } from '@/lib/pages/feedRoute'

export const revalidate = 43200
export const dynamic = 'force-static'

export async function GET() {
  return handleFeedGet('en')
}
