import type { NextRequest } from 'next/server'
import { shapeTripData } from '@/lib/life/tripMapAdapter'
import { getAtriumLifeClient } from '@/lib/server/atriumLife'
import {
  ensureLifePublicReady,
  handleLifeRouteError,
  lifeJsonResponse
} from '@/lib/server/lifeRouteHelpers'

export const dynamic = 'force-dynamic'

interface PlayRouteContext {
  params: Promise<{ id: string }>
}

export async function GET(request: NextRequest, context: PlayRouteContext) {
  const unavailable = ensureLifePublicReady()
  if (unavailable) return unavailable

  const { id } = await context.params
  const normalizedId = id?.trim() || ''
  if (!normalizedId || normalizedId.length > 256 || /[\u0000-\u001f\u007f/\\?#]/.test(normalizedId)) {
    return lifeJsonResponse(
      { error: { code: 'invalid_trip_id', message: 'Invalid trip identifier.' } },
      400
    )
  }

  try {
    const client = getAtriumLifeClient()
    const detail = await client.getTrip(normalizedId, { signal: request.signal })
    const playback = shapeTripData(detail)
    return lifeJsonResponse({ data: playback })
  } catch (error) {
    return handleLifeRouteError(error)
  }
}
