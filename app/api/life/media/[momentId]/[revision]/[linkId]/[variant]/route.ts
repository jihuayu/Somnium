import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import type { LifeMediaVariant } from '@/lib/life/types'
import { getAtriumLifeClient } from '@/lib/server/atriumLife'
import {
  ensureLifePublicReady,
  handleLifeRouteError,
  LIFE_NO_STORE_HEADERS,
  lifeJsonResponse
} from '@/lib/server/lifeRouteHelpers'

export const dynamic = 'force-dynamic'

interface MediaRouteContext {
  params: Promise<{
    momentId: string
    revision: string
    linkId: string
    variant: string
  }>
}

const ALLOWED_IMAGE_MIME_PREFIX = 'image/'

export async function GET(request: NextRequest, context: MediaRouteContext) {
  const unavailable = ensureLifePublicReady()
  if (unavailable) return unavailable

  const { momentId, revision, linkId, variant } = await context.params
  if (variant !== 'thumb' && variant !== 'display') {
    return lifeJsonResponse(
      { error: { code: 'invalid_variant', message: 'Variant must be thumb or display.' } },
      400
    )
  }

  try {
    const client = getAtriumLifeClient()
    const upstream = await client.fetchMedia(
      momentId,
      revision,
      linkId,
      variant as LifeMediaVariant,
      { signal: request.signal }
    )

    if (upstream.status === 404) {
      return lifeJsonResponse(
        { error: { code: 'not_found', message: 'Media not found or withdrawn.' } },
        404
      )
    }

    if (!upstream.ok) {
      return lifeJsonResponse(
        { error: { code: 'media_upstream_error', message: 'Unable to load media.' } },
        upstream.status === 503 ? 503 : 502
      )
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream'
    if (!contentType.toLowerCase().startsWith(ALLOWED_IMAGE_MIME_PREFIX)) {
      return lifeJsonResponse(
        { error: { code: 'invalid_media_type', message: 'Upstream did not return an image.' } },
        502
      )
    }

    const body = await upstream.arrayBuffer()
    return new NextResponse(body, {
      status: 200,
      headers: {
        ...LIFE_NO_STORE_HEADERS,
        'Content-Type': contentType,
        'Content-Length': String(body.byteLength),
        'X-Content-Type-Options': 'nosniff'
      }
    })
  } catch (error) {
    return handleLifeRouteError(error)
  }
}
