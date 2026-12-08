import type { MetadataRoute } from 'next'
import { unstable_cache } from 'next/cache'
import { buildLangBasePath, type SiteLang } from '@/lib/i18n'
import { getAllPosts, getAllTagsFromPosts } from '@/lib/notion'
import { filterPostsByLang, type PostData } from '@/lib/notion/filterPublishedPosts'
import { buildInternalSlugHref } from '@/lib/notion/pageLinkMap'
import { ONE_DAY_SECONDS } from './cache'
import { config } from './config'

type SitemapEntry = MetadataRoute.Sitemap[number]

interface BuildSitemapEntriesInput {
  siteOrigin: string
  basePath: string
  allPosts: PostData[]
  publishedPosts: PostData[]
  postsPerPage: number
}

function trimSlashes(value: string): string {
  return `${value || ''}`.trim().replace(/^\/+|\/+$/g, '')
}

export function buildSiteOrigin(rawUrl: string): string {
  const fallback = 'https://example.com'
  const source = `${rawUrl || ''}`.trim() || fallback

  try {
    return new URL(source).origin.replace(/\/+$/g, '')
  } catch {
    return fallback
  }
}

export function buildSiteRelativePath(basePath: string, rawPath = '/'): string {
  const normalizedBasePath = trimSlashes(basePath)
  const normalizedPath = `${rawPath || '/'}`.trim()

  if (!normalizedPath || normalizedPath === '/') {
    return normalizedBasePath ? `/${normalizedBasePath}` : '/'
  }

  const strippedPath = normalizedPath.replace(/^\/+/g, '')
  return normalizedBasePath
    ? `/${normalizedBasePath}/${strippedPath}`
    : `/${strippedPath}`
}

export function buildSiteAbsoluteUrl(siteOrigin: string, relativePath: string): string {
  const url = new URL(relativePath, `${siteOrigin}/`)
  if (url.pathname === '/' && !url.search && !url.hash) {
    return siteOrigin
  }
  return url.toString()
}

function createEntry(
  siteOrigin: string,
  relativePath: string,
  updatedAt?: string
): SitemapEntry {
  const date = typeof updatedAt === 'string' ? new Date(updatedAt) : null
  return {
    url: buildSiteAbsoluteUrl(siteOrigin, relativePath),
    ...(date && !Number.isNaN(date.getTime()) ? { lastModified: date } : {})
  }
}

export function buildSitemapEntries({
  siteOrigin,
  basePath,
  allPosts,
  publishedPosts,
  postsPerPage
}: BuildSitemapEntriesInput): MetadataRoute.Sitemap {
  const entriesByUrl = new Map<string, SitemapEntry>()
  const safePostsPerPage = Math.max(1, Math.floor(postsPerPage) || 1)
  const langs: SiteLang[] = ['zh', 'en']

  function add(relativePath: string, updatedAt?: string) {
    const entry = createEntry(siteOrigin, relativePath, updatedAt)
    if (!entriesByUrl.has(entry.url)) entriesByUrl.set(entry.url, entry)
  }

  for (const lang of langs) {
    const langBasePath = buildLangBasePath(lang, basePath)
    const publishedLangPosts = filterPostsByLang(publishedPosts, lang)

    for (const path of ['/', '/search', '/feed', '/posts', '/projects']) {
      add(buildSiteRelativePath(langBasePath, path))
    }

    for (const post of filterPostsByLang(allPosts, lang)) {
      const slug = post.slug.trim()
      if (slug) add(buildInternalSlugHref(langBasePath, slug), post.updatedAt)
    }

    const pageCount = Math.ceil(publishedLangPosts.length / safePostsPerPage)
    for (let page = 2; page <= pageCount; page++) {
      add(buildSiteRelativePath(langBasePath, `/page/${page}`))
    }

    for (const tag of Object.keys(getAllTagsFromPosts(publishedLangPosts))) {
      add(buildSiteRelativePath(langBasePath, `/tag/${encodeURIComponent(tag)}`))
    }
  }

  return Array.from(entriesByUrl.values()).sort((left, right) => left.url.localeCompare(right.url))
}

const getCachedSitemapEntries = unstable_cache(
  async () => {
    const [allPosts, publishedPosts] = await Promise.all([
      getAllPosts({ includePages: true, lang: 'all' }),
      getAllPosts({ includePages: false, lang: 'all' })
    ])

    return buildSitemapEntries({
      siteOrigin: buildSiteOrigin(config.link || ''),
      basePath: config.path || '',
      allPosts,
      publishedPosts,
      postsPerPage: config.postsPerPage
    })
  },
  ['atrium-blog-dynamic-sitemap-v3'],
  {
    revalidate: ONE_DAY_SECONDS,
    tags: ['sitemap', 'atrium-blog-posts', 'atrium-blog-feed', 'page-link-map']
  }
)

export async function getSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  return getCachedSitemapEntries()
}
