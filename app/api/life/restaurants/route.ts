import type { NextRequest } from 'next/server'
import { getAtriumLifeClient } from '@/lib/server/atriumLife'
import {
  ensureLifePublicReady,
  handleLifeRouteError,
  lifeJsonResponse,
  parseOptionalLimitParam
} from '@/lib/server/lifeRouteHelpers'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const unavailable = ensureLifePublicReady()
  if (unavailable) return unavailable

  const sp = request.nextUrl.searchParams
  try {
    const client = getAtriumLifeClient()
    const result = await client.listRestaurants({
      city: sp.get('city')?.trim() || undefined,
      cursor: sp.get('cursor')?.trim() || undefined,
      limit: parseOptionalLimitParam(sp.get('limit')),
      signal: request.signal
    })
    return lifeJsonResponse(result)
  } catch (error) {
    return handleLifeRouteError(error)
  }
}
