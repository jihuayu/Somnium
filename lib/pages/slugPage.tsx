import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import SlugPostClient from '@/components/SlugPostClient'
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
import { resolvePostVariant } from '@/lib/notion/postTranslations'
import { buildPageLinkMap, type PageLinkMap } from '@/lib/notion/pageLinkMap'
import { buildPostPagePreviewMap } from '@/lib/notion/postAdapter'
import { FIVE_MINUTES_SECONDS } from '@/lib/server/cache'
import { config } from '@/lib/server/config'
import PostStructuredData from '@/lib/server/structuredData'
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
    pageLinkMap,
    pagePreviewMap
  }
})

export const resolveSlugPageState = cache(async (slug: string, lang: SiteLang = 'zh') => {
  const state = await getSlugPageState(lang)
  return {
    ...resolvePostVariant(state.allPosts, slug, lang),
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
  const { post, isFallback, translation } = await resolveSlugPageState(slug, lang)

  if (!post) return buildPageMetadata({ lang })

  const postLang = normalizePostLang(post.lang)
  const canonicalUrlOverride = isFallback
    ? buildSiteAbsoluteUrl(
        buildSiteOrigin(config.link || ''),
        buildSiteRelativePath('', buildLangPath(postLang, `/${encodeURIComponent(post.slug)}`, config.path || ''))
      )
    : undefined

  return buildPageMetadata({
    title: post.title,
    description: post.summary,
    slug: encodeURIComponent(post.slug),
    type: post.type?.[0] === 'Post' ? 'article' : 'website',
    date: post.date,
    ogImageUrl: buildNotionOgImageUrl(post.id, postLang),
    lang,
    hasTranslation: Boolean(translation),
    translatedPath: translation ? encodeURIComponent(translation.slug) : undefined,
    canonicalUrlOverride,
    noIndex: isFallback
  })
}

export async function renderSlugPage(slug: string, lang: SiteLang = 'zh') {
  const { post, isFallback, translation, pageLinkMap, pagePreviewMap } = await resolveSlugPageState(slug, lang)

  if (!post) notFound()

  const document = await getPostBlocks(post.id)
  if (!document) notFound()

  const dict = getDictionary(lang)
  const basePath = config.path || ''
  const homePath = buildLangPath(lang, '/', basePath)
  const fullWidth = post.fullWidth ?? false
  const isPage = post.type?.[0] === 'Page'

  const untranslatedFallback: UntranslatedFallbackBanner | null = isFallback && !isPage
    ? {
        message: dict.post.UNTRANSLATED_FALLBACK_BANNER,
        originalHref: buildLangPath(normalizePostLang(post.lang), `/${encodeURIComponent(post.slug)}`, basePath),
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
      switchPath={`/${encodeURIComponent(translation?.slug || post.slug)}`}
      hasTranslation={Boolean(translation)}
    >
      {!isFallback && (!isPage || post.slug === 'about') && (
        <PostStructuredData post={post} lang={lang} />
      )}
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
      />
      <Comments
        frontMatter={post}
        comment={config.comment}
        lang={lang}
      />
    </ContainerServer>
  )
}
