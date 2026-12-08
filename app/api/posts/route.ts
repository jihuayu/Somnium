import { NextRequest, NextResponse } from 'next/server'
import { getAllPosts } from '@/lib/notion'
import { normalizePostLang } from '@/lib/notion/filterPublishedPosts'
import { buildPageUrl, buildSiteUrl, toIsoDate } from '@/lib/server/metadata'

export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }

function parseInteger(raw: string | null, fallback: number, min: number, max: number): number {
  const value = raw === null ? fallback : Number(raw)
  return Number.isSafeInteger(value) ? Math.min(max, Math.max(min, value)) : fallback
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const lang = params.get('lang')?.trim().toLowerCase() || 'all'
  if (lang !== 'all' && lang !== 'zh' && lang !== 'en') {
    return NextResponse.json({ error: 'lang must be all, zh, or en' }, { status: 400, headers })
  }

  const offset = parseInteger(params.get('offset'), 0, 0, Number.MAX_SAFE_INTEGER)
  const limit = parseInteger(params.get('limit'), 50, 1, 100)

  try {
    const posts = await getAllPosts({ includePages: false, lang })
    const data = posts.slice(offset, offset + limit).map(post => {
      const contentLang = normalizePostLang(post.lang)
      return {
        title: post.title,
        summary: post.summary,
        slug: post.slug,
        lang: contentLang,
        tags: post.tags,
        url: buildPageUrl(buildSiteUrl(contentLang), encodeURIComponent(post.slug)),
        publishedAt: toIsoDate(post.date),
        updatedAt: toIsoDate(post.updatedAt),
        workId: post.workId
      }
    })

    return NextResponse.json({
      posts: data,
      nextOffset: offset + data.length < posts.length ? offset + data.length : null
    }, { headers })
  } catch {
    return NextResponse.json({ error: 'Blog posts unavailable' }, { status: 503, headers })
  }
}
