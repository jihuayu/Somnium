import type { NextRequest } from 'next/server'
import type { LifeMomentKind } from '@/lib/life/types'
import { getAtriumLifeClient } from '@/lib/server/atriumLife'
import {
  ensureLifePublicReady,
  handleLifeRouteError,
  lifeJsonResponse,
  parseOptionalYearParam
} from '@/lib/server/lifeRouteHelpers'

export const dynamic = 'force-dynamic'

const VALID_KINDS = new Set<LifeMomentKind>(['note', 'meal', 'stop'])

export async function GET(request: NextRequest) {
  const unavailable = ensureLifePublicReady()
  if (unavailable) return unavailable

  const sp = request.nextUrl.searchParams
  const rawKind = sp.get('kind')?.trim() || ''
  const kind = VALID_KINDS.has(rawKind as LifeMomentKind) ? (rawKind as LifeMomentKind) : undefined
  const rawZoom = sp.get('zoom')
  const zoom = rawZoom !== null && Number.isFinite(Number(rawZoom)) ? Number(rawZoom) : undefined

  try {
    const client = getAtriumLifeClient()
    const data = await client.getMap({
      year: parseOptionalYearParam(sp.get('year')),
      kind,
      bbox: sp.get('bbox')?.trim() || undefined,
      zoom,
      signal: request.signal
    })
    return lifeJsonResponse({ data })
  } catch (error) {
    return handleLifeRouteError(error)
  }
}
