import Link from 'next/link'
import { getArticleContentMaxWidthClass } from '@/consts'
import { readingPaths } from '@/lib/reading'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import SlugPostClient from '@/app/[slug]/slug-client'
import ContainerServer from '@/components/ContainerServer'
import Comments from '@/components/Comments'
import type { UntranslatedFallbackBanner } from '@/components/Post'
import {
  buildLangBasePath,
  buildLangPath,
  getDictionary,
  getOppositeLang,
  type SiteLang
} from '@/lib/i18n'
import { getAllPosts, getPostBlocks } from '@/lib/notion'
import { filterPostsByLang, normalizePostLang, type PostData } from '@/lib/notion/filterPublishedPosts'
import { buildPageLinkMap, type PageLinkMap } from '@/lib/notion/pageLinkMap'
import { buildPostPagePreviewMap } from '@/lib/notion/postAdapter'
import { FIVE_MINUTES_SECONDS } from '@/lib/server/cache'
import { config } from '@/lib/server/config'
import { buildNotionOgImageUrl, buildPageMetadata } from '@/lib/server/metadata'
import { buildSiteAbsoluteUrl, buildSiteOrigin, buildSiteRelativePath } from '@/lib/server/sitemap'

const PAGE_LINK_MAP_CACHE_REVALIDATE_SECONDS = FIVE_MINUTES_SECONDS

function buildLanguageAwarePageMaps(allPosts: PostData[], lang: SiteLang) {
  const langPosts = filterPostsByLang(allPosts, lang)
  const oppositeLang = getOppositeLang(lang)
  const oppositePosts = filterPostsByLang(allPosts, oppositeLang)

  const langBasePath = buildLangBasePath(lang, config.path || '')
  const oppositeBasePath = buildLangBasePath(oppositeLang, config.path || '')

  const primaryLinkMap = buildPageLinkMap(langPosts, langBasePath)
  const fallbackLinkMap = buildPageLinkMap(oppositePosts, oppositeBasePath)
  const pageLinkMap: PageLinkMap = {
    ...fallbackLinkMap,
    ...primaryLinkMap
  }

  const pagePreviewMap = buildPostPagePreviewMap(allPosts, pageLinkMap, {
    siteUrl: config.link || '',
    buildImageUrl: pageId => buildNotionOgImageUrl(pageId, lang)
  })

  return { pageLinkMap, pagePreviewMap }
}

const getCachedPageMaps = unstable_cache(
  async (lang: SiteLang) => {
    const allPosts = await getAllPosts({ includePages: true, lang: 'all' })
    return buildLanguageAwarePageMaps(allPosts, lang)
  },
  ['atrium-blog-page-maps-v2'],
  { revalidate: PAGE_LINK_MAP_CACHE_REVALIDATE_SECONDS, tags: ['atrium-blog-posts', 'page-link-map'] }
)

const getSlugPageState = cache(async (lang: SiteLang) => {
  const allPosts = await getAllPosts({ includePages: true, lang: 'all' })
  const langPosts = filterPostsByLang(allPosts, lang)
  const oppositeLang = getOppositeLang(lang)
  const oppositePosts = filterPostsByLang(allPosts, oppositeLang)

  const postsBySlug = new Map(langPosts.map(post => [post.slug, post] as const))
  const oppositePostsBySlug = new Map(oppositePosts.map(post => [post.slug, post] as const))

  const cachedPageMaps = await getCachedPageMaps(lang)
  const fallbackPageMaps = (
    Object.keys(cachedPageMaps.pageLinkMap).length &&
    Object.keys(cachedPageMaps.pagePreviewMap).length
  )
    ? null
    : buildLanguageAwarePageMaps(allPosts, lang)

  const pageLinkMap = Object.keys(cachedPageMaps.pageLinkMap).length
    ? cachedPageMaps.pageLinkMap
    : fallbackPageMaps!.pageLinkMap
  const pagePreviewMap = Object.keys(cachedPageMaps.pagePreviewMap).length
    ? cachedPageMaps.pagePreviewMap
    : fallbackPageMaps!.pagePreviewMap

  return {
    allPosts,
    langPosts,
    postsBySlug,
    oppositePostsBySlug,
    pageLinkMap,
    pagePreviewMap
  }
})

export const resolveSlugPageState = cache(async (slug: string, lang: SiteLang = 'zh') => {
  const state = await getSlugPageState(lang)
  const primaryPost = state.postsBySlug.get(slug) || null
  const oppositePost = state.oppositePostsBySlug.get(slug) || null

  if (primaryPost) {
    const isPage = primaryPost.type?.[0] === 'Page'
    return {
      post: primaryPost,
      isFallback: false,
      hasTranslation: Boolean(oppositePost) || isPage,
      pageLinkMap: state.pageLinkMap,
      pagePreviewMap: state.pagePreviewMap
    }
  }

  if (oppositePost) {
    return {
      post: oppositePost,
      isFallback: true,
      hasTranslation: true,
      pageLinkMap: state.pageLinkMap,
      pagePreviewMap: state.pagePreviewMap
    }
  }

  return {
    post: null,
    isFallback: false,
    hasTranslation: false,
    pageLinkMap: state.pageLinkMap,
    pagePreviewMap: state.pagePreviewMap
  }
})

export async function generateSlugStaticParams(lang: SiteLang = 'zh') {
  const { allPosts, langPosts } = await getSlugPageState(lang)
  const slugs = new Set<string>(langPosts.map(row => row.slug).filter(Boolean))

  if (lang === 'en') {
    for (const row of allPosts) {
      if (row.type?.[0] === 'Page' && row.slug === 'about') {
        slugs.add(row.slug)
      }
    }
  }

  return Array.from(slugs).map(slug => ({ slug }))
}

export async function buildSlugMetadata(slug: string, lang: SiteLang = 'zh'): Promise<Metadata> {
  const { post, isFallback, hasTranslation } = await resolveSlugPageState(slug, lang)

  if (!post) return buildPageMetadata({ lang })

  const postLang = normalizePostLang(post.lang)
  const isPage = post.type?.[0] === 'Page'
  const isUntranslatedPostFallback = isFallback && !isPage
  const canonicalUrlOverride = isUntranslatedPostFallback
    ? buildSiteAbsoluteUrl(
        buildSiteOrigin(config.link || ''),
        buildSiteRelativePath('', buildLangPath(postLang, `/${post.slug}`, config.path || ''))
      )
    : undefined

  return buildPageMetadata({
    title: post.title,
    description: post.summary,
    slug: post.slug,
    type: 'article',
    date: post.date,
    ogImageUrl: buildNotionOgImageUrl(post.id, lang),
    lang,
    hasTranslation: !isUntranslatedPostFallback && hasTranslation,
    alternatePath: post.slug,
    canonicalUrlOverride,
    noIndex: isUntranslatedPostFallback
  })
}

export async function renderSlugPage(slug: string, lang: SiteLang = 'zh') {
  const { post, isFallback, hasTranslation, pageLinkMap, pagePreviewMap } = await resolveSlugPageState(slug, lang)

  if (!post) notFound()

  const document = await getPostBlocks(post.id)
  if (!document) notFound()

  const dict = getDictionary(lang)
  const basePath = config.path || ''
  const homePath = buildLangPath(lang, '/', basePath)
  const fullWidth = post.fullWidth ?? false
  const isPage = post.type?.[0] === 'Page'

  const paths = isPage || isFallback ? [] : readingPaths((await getSlugPageState(lang)).langPosts, lang)
  const collection = paths.find(group => group.posts.includes(post))
  const position = collection?.posts.indexOf(post) ?? -1
  const next = collection?.posts[position + 1]
  const untranslatedFallback: UntranslatedFallbackBanner | null = isFallback && !isPage
    ? {
        message: dict.post.UNTRANSLATED_FALLBACK_BANNER,
        originalHref: buildLangPath(getOppositeLang(lang), `/${post.slug}`, basePath),
        originalLabel: dict.post.UNTRANSLATED_ORIGINAL_LINK,
        homeHref: homePath,
        homeLabel: dict.post.UNTRANSLATED_HOME_LINK
      }
    : null

  return (
    <ContainerServer
      layout="blog"
      title={post.title}
      fullWidth={fullWidth}
      lang={lang}
      switchPath={`/${post.slug}`}
      hasTranslation={hasTranslation}
    >
      <SlugPostClient
        post={post}
        document={document}
        fullWidth={fullWidth}
        homePath={homePath}
        backLabel={dict.post.BACK}
        topLabel={dict.post.TOP}
        pageLinkMap={pageLinkMap}
        pagePreviewMap={pagePreviewMap}
        lang={lang}
        untranslatedFallback={untranslatedFallback}
      >
        {collection && (
          <aside className={`mx-auto mt-14 px-4 ${getArticleContentMaxWidthClass(fullWidth, lang)}`}>
            <Link className="text-sm text-stone-500 dark:text-stone-400 hover:underline"
              href={buildLangPath(lang, '/topics', basePath) + '#' + collection.id}>
              {collection.title} · {position + 1} / {collection.posts.length}
            </Link>
            {next && <Link className="block mt-2 hover:underline underline-offset-4"
              href={buildLangPath(lang, next.slug, basePath)}>
              {lang === 'en' ? 'Next' : '下一篇'} · {next.title} →
            </Link>}
          </aside>
        )}
      </SlugPostClient>
      <Comments
        frontMatter={post}
        comment={config.comment}
        lang={lang}
      />
    </ContainerServer>
  )
}
