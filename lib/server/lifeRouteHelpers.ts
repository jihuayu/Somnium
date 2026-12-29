import 'server-only'
import { NextResponse } from 'next/server'
import {
  AtriumLifeApiError,
  AtriumLifeResponseError,
  isAtriumLifeConfigured
} from '@/lib/server/atriumLife'

export const LIFE_NO_STORE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, private, max-age=0',
  Pragma: 'no-cache',
  'X-Robots-Tag': 'noindex'
}

export function lifeJsonResponse(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: LIFE_NO_STORE_HEADERS
  })
}

export function lifeServiceUnavailableResponse(message = 'Life public service is disabled or not configured.'): NextResponse {
  return lifeJsonResponse(
    {
      error: {
        code: 'life_unavailable',
        message
      }
    },
    503
  )
}

export function ensureLifePublicReady(): NextResponse | null {
  if (!isAtriumLifeConfigured()) {
    return lifeServiceUnavailableResponse()
  }
  return null
}

export function handleLifeRouteError(error: unknown): NextResponse {
  if (error instanceof AtriumLifeApiError) {
    const safeStatus =
      error.status === 400 ||
      error.status === 404 ||
      error.status === 409 ||
      error.status === 422 ||
      error.status === 429 ||
      error.status === 503
        ? error.status
        : 502
    return lifeJsonResponse(
      {
        error: {
          code: error.code || 'upstream_error',
          message: safeStatus === 404 ? 'Not found' : error.message,
          requestId: error.requestId || undefined
        }
      },
      safeStatus
    )
  }

  if (error instanceof AtriumLifeResponseError) {
    return lifeJsonResponse(
      {
        error: {
          code: 'invalid_upstream_response',
          message: error.message
        }
      },
      502
    )
  }

  return lifeJsonResponse(
    {
      error: {
        code: 'life_upstream_unavailable',
        message: 'Unable to reach Atrium Life service.'
      }
    },
    503
  )
}

export function parseOptionalYearParam(raw: string | null): number | undefined {
  if (!raw) return undefined
  const num = Number(raw.trim())
  if (!Number.isSafeInteger(num) || num < 1970 || num > 2100) return undefined
  return num
}

export function parseOptionalLimitParam(raw: string | null): number | undefined {
  if (!raw) return undefined
  const num = Number(raw.trim())
  if (!Number.isSafeInteger(num) || num < 1) return undefined
  return Math.min(num, 50)
}
