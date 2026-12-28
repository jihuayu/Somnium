import type { NextRequest } from 'next/server'
import type { LifeMomentKind } from '@/lib/life/types'
import { getAtriumLifeClient } from '@/lib/server/atriumLife'
import {
  ensureLifePublicReady,
  handleLifeRouteError,
  lifeJsonResponse,
  parseOptionalLimitParam,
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
  const rawMonth = sp.get('month')?.trim() || undefined
  const month = rawMonth && /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : undefined

  try {
    const client = getAtriumLifeClient()
    const result = await client.listMoments({
      year: parseOptionalYearParam(sp.get('year')),
      month,
      kind,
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
