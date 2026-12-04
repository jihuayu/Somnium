import { NextResponse } from 'next/server'
import type { SiteLang } from '@/lib/i18n'
import { getFeedPosts } from '@/lib/notion/getFeedPosts'
import { generateRss } from '@/lib/rss'
import { ONE_HOUR_SECONDS } from '@/lib/server/cache'
import { config } from '@/lib/server/config'

const FEED_ITEM_LIMIT = 20
const FEED_BROWSER_CACHE_SECONDS = 0
const FEED_EDGE_CACHE_SECONDS = 60 * 60 * 24 * 7
const FEED_STALE_SECONDS = 60 * 60 * 24 * 30

export function buildFeedHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/rss+xml; charset=utf-8',
    'Cache-Control': `public, max-age=${FEED_BROWSER_CACHE_SECONDS}, s-maxage=${FEED_EDGE_CACHE_SECONDS}, stale-while-revalidate=${FEED_STALE_SECONDS}`
  }
}

export function buildFallbackFeedHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/rss+xml; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0'
  }
}

export async function handleFeedGet(lang: SiteLang = 'zh'): Promise<NextResponse> {
  const siteOrigin = config.link

  try {
    const posts = await getFeedPosts(lang)
    const latestPosts = posts.slice(0, FEED_ITEM_LIMIT)
    const xmlFeed = await generateRss(latestPosts, siteOrigin, { lang })

    return new NextResponse(xmlFeed, {
      headers: buildFeedHeaders()
    })
  } catch (error) {
    console.error(`[feed:${lang}] Failed to generate feed:`, error)
    const fallbackFeed = await generateRss([], siteOrigin, { lang })
    return new NextResponse(fallbackFeed, {
      status: 200,
      headers: buildFallbackFeedHeaders()
    })
  }
}
