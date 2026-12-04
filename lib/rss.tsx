import { unstable_cache } from 'next/cache'
import { buildLangBasePath, getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'
import { ONE_DAY_SECONDS } from '@/lib/server/cache'
import { getAllPosts } from '@/lib/notion/getAllPosts'
import { buildNotionDocument } from '@/lib/notion/getPostBlocks'
import { buildPageLinkMap, type PageLinkMap } from '@/lib/notion/pageLinkMap'
import { rssAdapter } from '@jihuayu/notion-type/rss'
import { mapWithConcurrency } from '@/lib/utils/promisePool'
import type { PostData } from '@/lib/notion/filterPublishedPosts'

const FEED_POST_BLOCKS_CACHE_SECONDS = ONE_DAY_SECONDS
const FEED_RENDER_CONCURRENCY = 4

export interface GenerateRssOptions {
  lang?: SiteLang
}

function trimSlashes(value: string): string {
  return value.replace(/^\/+|\/+$/g, '')
}

function resolveRootSiteUrl(siteOrigin?: string): string {
  const input = (siteOrigin || config.link || '').trim()
  const fallback = 'https://example.com'
  const normalized = input || fallback

  try {
    const url = new URL(normalized)
    return url.origin.replace(/\/+$/g, '')
  } catch {
    return fallback
  }
}

function resolveSiteUrl(siteOrigin?: string, lang: SiteLang = 'zh'): string {
  const root = resolveRootSiteUrl(siteOrigin)
  const basePath = trimSlashes(buildLangBasePath(lang, config.path || ''))
  return basePath ? `${root}/${basePath}` : root
}

function buildUrl(baseUrl: string, path?: string): string {
  const root = baseUrl.replace(/\/+$/g, '')
  const suffix = trimSlashes(path || '')
  return suffix ? `${root}/${suffix}` : root
}

const getCachedFeedDocument = unstable_cache(
  async (postId: string) => buildNotionDocument(postId, { includeToc: false }),
  ['atrium-blog-feed-post-blocks-v1'],
  { revalidate: FEED_POST_BLOCKS_CACHE_SECONDS, tags: ['atrium-blog-feed-documents'] }
)

const getCachedFeedPageLinkMap = unstable_cache(
  async (lang: SiteLang) => {
    const allPosts = await getAllPosts({ includePages: true, lang })
    const basePath = buildLangBasePath(lang, config.path || '')
    return buildPageLinkMap(allPosts, basePath)
  },
  ['atrium-blog-feed-page-link-map-v2'],
  { revalidate: FEED_POST_BLOCKS_CACHE_SECONDS, tags: ['atrium-blog-feed', 'page-link-map'] }
)

interface FeedContentPayload {
  html: string
}

function fallbackFeedContent(post: PostData): FeedContentPayload {
  const summary = (post.summary || '').trim()
  return {
    html: `<p>${summary.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</p>`
  }
}

const createFeedContent = async (post: PostData, pageLinkMap: PageLinkMap): Promise<FeedContentPayload> => {
  const document = await getCachedFeedDocument(post.id)
  if (!document) return fallbackFeedContent(post)

  const html = rssAdapter.documentHtml.render(document, { pageHrefMap: pageLinkMap })
  const fallback = fallbackFeedContent(post)

  return {
    html: html || fallback.html
  }
}

export async function generateRss(
  posts: PostData[],
  siteOrigin?: string,
  { lang = 'zh' }: GenerateRssOptions = {}
): Promise<string> {
  const year = new Date().getFullYear()
  const dict = getDictionary(lang)
  const rootOrigin = resolveRootSiteUrl(siteOrigin)
  const siteUrl = resolveSiteUrl(siteOrigin, lang)
  const siteTitle = lang === 'en' ? dict.site.title : (config.title || dict.site.title)
  const siteDescription = lang === 'en' ? dict.site.description : (config.description || dict.site.description)
  const siteAuthor = lang === 'en' ? dict.site.author : (config.author || dict.site.author)
  const siteLanguage = lang === 'en' ? dict.localeCode : (config.lang || dict.localeCode)

  const pageLinkMap = await getCachedFeedPageLinkMap(lang)
  const items = await mapWithConcurrency(posts, FEED_RENDER_CONCURRENCY, async (post) => {
    const postUrl = buildUrl(siteUrl, post.slug)
    let content = fallbackFeedContent(post)

    try {
      content = await createFeedContent(post, pageLinkMap)
    } catch (error) {
      console.error(`[feed] Failed to render post content for ${post.slug}:`, error)
    }

    return {
      title: post.title,
      id: postUrl,
      link: postUrl,
      description: (post.summary || '').trim(),
      content: content.html,
      date: new Date(post.date),
      author: [{
        name: siteAuthor,
        email: config.email,
        link: siteUrl
      }]
    }
  })

  return rssAdapter.feed.adapt({
    title: siteTitle,
    description: siteDescription,
    siteUrl,
    language: siteLanguage,
    favicon: buildUrl(rootOrigin, 'favicon.svg'),
    copyright: `All rights reserved ${year}, ${siteAuthor}`,
    author: {
      name: siteAuthor,
      email: config.email,
      link: siteUrl
    },
    items: items.map(item => ({
      title: item.title,
      id: item.id,
      link: item.link,
      description: item.description,
      contentHtml: item.content,
      date: item.date,
      author: item.author
    }))
  })
}
