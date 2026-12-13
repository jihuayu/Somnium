import cjk from '@/lib/cjk'
import type { SiteLang } from '@/lib/i18n'
import { normalizeNotionUuid } from '@jihuayu/notion-data'
import { getAtriumBlogClient, isAtriumBlogNotFoundError, type AtriumPageOgData } from '@/lib/server/atriumBlog'
import { unstable_cache } from 'next/cache'
import { parsePublicHttpUrl } from './url'
import { config } from './config'

const ATRIUM_OG_PAGE_CACHE_REVALIDATE_SECONDS = 300
const FONT_CACHE_REVALIDATE_SECONDS = 60 * 60 * 24 * 30
const MAX_OG_COVER_BYTES = 8 * 1024 * 1024
const OG_COVER_FETCH_TIMEOUT_MS = 5000
const GOOGLE_FONTS_USER_AGENT =
  'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1'
const SUPPORTED_OG_FONT_FORMATS = new Set(['opentype', 'truetype', 'woff'])
const CJK_CHAR_REGEX = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u

interface OgFontDescriptor {
  name: string
  data: ArrayBuffer
  weight: 400 | 700
  style: 'normal'
}

const getCachedOgPage = unstable_cache(
  async (pageId: string) => getAtriumBlogClient().getPostOg(pageId),
  ['atrium-blog-og-page'],
  { revalidate: ATRIUM_OG_PAGE_CACHE_REVALIDATE_SECONDS, tags: ['atrium-blog-posts', 'atrium-blog-og'] }
)

function resolveOgFontFamily(lang: SiteLang = 'zh', text = ''): string {
  if (lang === 'en' && !CJK_CHAR_REGEX.test(text)) {
    return 'IBM Plex Sans'
  }

  const cjkVariant = cjk(config)
  switch (cjkVariant) {
    case 'SC':
      return 'Noto Sans SC'
    case 'TC':
      return 'Noto Sans TC'
    case 'JP':
      return 'Noto Sans JP'
    case 'KR':
      return 'Noto Sans KR'
    default:
      return 'IBM Plex Sans'
  }
}

function buildFontSubsetText(parts: string[]): string {
  const seen = new Set<string>()
  let output = ''

  for (const part of parts) {
    for (const char of `${part || ''}`) {
      if (seen.has(char)) continue
      seen.add(char)
      output += char
      if (output.length >= 256) {
        return output
      }
    }
  }

  return output
}

function normalizeCssUrl(value: string): string {
  return value.trim().replace(/^['"]|['"]$/g, '')
}

export function resolveRenderableGoogleFontUrl(css: string): string | null {
  const matches = css.matchAll(/src:\s*url\(([^)]+)\)\s*format\((['"])([^'"]+)\2\)/gi)

  for (const match of matches) {
    const format = `${match[3] || ''}`.toLowerCase()
    if (SUPPORTED_OG_FONT_FORMATS.has(format)) {
      return normalizeCssUrl(match[1] || '')
    }
  }

  return null
}

function isRenderableOgFontData(data: ArrayBuffer): boolean {
  const bytes = Buffer.from(data)
  if (bytes.byteLength < 4) return false

  const signature = bytes.subarray(0, 4).toString('latin1')
  if (signature === '\u0000\u0001\u0000\u0000' || signature === 'true' || signature === 'typ1' || signature === 'OTTO') {
    return true
  }

  if (signature !== 'wOFF' || bytes.byteLength < 8) {
    return false
  }

  const flavor = bytes.subarray(4, 8).toString('latin1')
  return flavor === '\u0000\u0001\u0000\u0000' || flavor === 'OTTO'
}

const getCachedFontBase64 = unstable_cache(
  async (family: string, text: string, weight: 400 | 700) => {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`
    const cssResponse = await fetch(cssUrl, {
      headers: {
        'User-Agent': GOOGLE_FONTS_USER_AGENT
      }
    })

    if (!cssResponse.ok) {
      throw new Error(`Failed to fetch font stylesheet for ${family} (${weight})`)
    }

    const css = await cssResponse.text()
    const fontUrl = resolveRenderableGoogleFontUrl(css)
    if (!fontUrl) {
      throw new Error(`Failed to resolve renderable font URL for ${family} (${weight})`)
    }

    const fontResponse = await fetch(fontUrl)
    if (!fontResponse.ok) {
      throw new Error(`Failed to fetch font data for ${family} (${weight})`)
    }

    const fontData = await fontResponse.arrayBuffer()
    if (!isRenderableOgFontData(fontData)) {
      throw new Error(`Fetched unsupported font data for ${family} (${weight})`)
    }

    return Buffer.from(fontData).toString('base64')
  },
  ['notion-og-font-renderable-v1'],
  { revalidate: FONT_CACHE_REVALIDATE_SECONDS }
)

function decodeBase64ToArrayBuffer(value: string): ArrayBuffer {
  const bytes = Buffer.from(value, 'base64')
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
}

export async function getPublishedPageOgData(
  pageId: string,
  dependencies: {
    getPageOgData?: (pageId: string) => Promise<AtriumPageOgData>
  } = {}
): Promise<AtriumPageOgData | null> {
  // Preserve existing OG URLs that use a compact or uppercase Notion UUID.
  // This helper is pure normalization only; Atrium remains the sole content I/O.
  const normalizedPageId = normalizeNotionUuid(pageId)
  if (!normalizedPageId) return null

  try {
    const getPageOgData = dependencies.getPageOgData || getCachedOgPage
    return await getPageOgData(normalizedPageId)
  } catch (error) {
    if (isAtriumBlogNotFoundError(error)) return null
    throw error
  }
}

export async function loadOgFonts(parts: string[], lang: SiteLang = 'zh'): Promise<OgFontDescriptor[]> {
  const text = buildFontSubsetText(parts)
  if (!text) return []
  const family = resolveOgFontFamily(lang, text)

  const [regularBase64, boldBase64] = await Promise.all([
    getCachedFontBase64(family, text, 400),
    getCachedFontBase64(family, text, 700)
  ])

  const regularData = decodeBase64ToArrayBuffer(regularBase64)
  const boldData = decodeBase64ToArrayBuffer(boldBase64)

  if (!isRenderableOgFontData(regularData) || !isRenderableOgFontData(boldData)) {
    throw new Error(`Cached unsupported font data for ${family}`)
  }

  return [
    {
      name: family,
      data: regularData,
      weight: 400,
      style: 'normal'
    },
    {
      name: family,
      data: boldData,
      weight: 700,
      style: 'normal'
    }
  ]
}

async function readLimitedResponseBytes(response: Response, maxBytes: number): Promise<Buffer | null> {
  if (!response.body) {
    const bytes = Buffer.from(await response.arrayBuffer())
    return bytes.byteLength <= maxBytes ? bytes : null
  }

  const reader = response.body.getReader()
  const chunks: Buffer[] = []
  let totalBytes = 0

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value?.byteLength) continue

    totalBytes += value.byteLength
    if (totalBytes > maxBytes) {
      await reader.cancel().catch(() => undefined)
      return null
    }

    chunks.push(Buffer.from(value))
  }

  return Buffer.concat(chunks)
}

async function fetchCover(coverUrl: string) {
  const sourceUrl = parsePublicHttpUrl(coverUrl)
  if (!sourceUrl) return null

  const response = await fetch(sourceUrl, {
    cache: 'no-store',
    redirect: 'follow',
    signal: AbortSignal.timeout(OG_COVER_FETCH_TIMEOUT_MS)
  })
  if (!response.ok) return null

  const finalUrl = parsePublicHttpUrl(response.url)
  if (!finalUrl) return null

  const contentType = `${response.headers.get('content-type') || ''}`.split(';')[0].trim().toLowerCase()
  if (!contentType.startsWith('image/')) return null

  const contentLength = Number(response.headers.get('content-length') || 0)
  if (contentLength > MAX_OG_COVER_BYTES) return null

  const bytes = await readLimitedResponseBytes(response, MAX_OG_COVER_BYTES)
  if (!bytes) return null

  return { contentType, bytes }
}

export async function fetchCoverDataUrl(coverUrl: string): Promise<string> {
  const cover = await fetchCover(coverUrl)
  return cover ? `data:${cover.contentType};base64,${cover.bytes.toString('base64')}` : ''
}

// Archive cards only use real covers. Avoid the font and title renderer entirely.
export async function previewCoverResponse(coverUrl: string): Promise<Response> {
  const cache = { 'Cache-Control': 'public, max-age=300, s-maxage=300' }
  if (!coverUrl) return new Response(null, { status: 204, headers: cache })

  try {
    const cover = await fetchCover(coverUrl)
    if (cover) {
      const { default: sharp } = await import('sharp')
      const thumbnail = await sharp(cover.bytes, { limitInputPixels: 40_000_000 })
        .rotate()
        .resize(640, 360, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer()
      return new Response(new Uint8Array(thumbnail), {
        headers: { ...cache, 'Content-Type': 'image/webp' }
      })
    }
  } catch {
    // A failed download or decode should leave a text-only card and allow retries.
  }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
