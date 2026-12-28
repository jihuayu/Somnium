import type { NextRequest } from 'next/server'
import { getAtriumLifeClient } from '@/lib/server/atriumLife'
import {
  ensureLifePublicReady,
  handleLifeRouteError,
  lifeJsonResponse
} from '@/lib/server/lifeRouteHelpers'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const unavailable = ensureLifePublicReady()
  if (unavailable) return unavailable

  const month = request.nextUrl.searchParams.get('month')?.trim() || ''
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return lifeJsonResponse(
      { error: { code: 'invalid_month', message: 'Query parameter month (YYYY-MM) is required.' } },
      400
    )
  }

  try {
    const client = getAtriumLifeClient()
    const data = await client.getCalendar(month, { signal: request.signal })
    return lifeJsonResponse({ data })
  } catch (error) {
    return handleLifeRouteError(error)
  }
}
