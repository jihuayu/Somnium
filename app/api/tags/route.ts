import { NextRequest, NextResponse } from 'next/server'
import { filterPostsByLang, normalizePostLang } from '@/lib/notion/filterPublishedPosts'
import { getAllTagsFromPosts } from '@/lib/notion/getAllTagsFromPosts'
import { getAtriumBlogClient } from '@/lib/server/atriumBlog'

export const dynamic = 'force-dynamic'

function toTagRecord(tags: Array<{ name: string, count: number }>): Record<string, number> {
  return Object.fromEntries(tags.map(tag => [tag.name, tag.count]))
}

export async function GET(req?: NextRequest) {
  const rawLang = req?.nextUrl?.searchParams.get('lang')?.trim() || ''

  try {
    if (rawLang && rawLang.toLowerCase() !== 'all') {
      const lang = normalizePostLang(rawLang)
      const posts = await getAtriumBlogClient().listAllPosts({ kind: 'post', signal: req?.signal })
      const filteredPosts = filterPostsByLang(posts, lang)
      const tags = getAllTagsFromPosts(filteredPosts)
      return NextResponse.json(
        { tags },
        {
          headers: { 'Cache-Control': 'no-store' }
        }
      )
    }

    const tags = toTagRecord(await getAtriumBlogClient().getTags({ signal: req?.signal }))
    return NextResponse.json(
      { tags },
      {
        headers: { 'Cache-Control': 'no-store' }
      }
    )
  } catch {
    return NextResponse.json(
      {
        error: 'Blog tags unavailable'
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
