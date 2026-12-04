import type { Metadata } from 'next'
import SearchLayout from '@/layouts/search'
import { formatTagLabel, getDictionary, resolveCanonicalTag, type SiteLang } from '@/lib/i18n'
import { getAllPosts, getAllTagsFromPosts } from '@/lib/notion'
import { config } from '@/lib/server/config'
import { buildPageMetadata } from '@/lib/server/metadata'
import { decodePossiblyEncoded } from '@/lib/url/decodePossiblyEncoded'

export async function generateTagStaticParams(lang: SiteLang = 'zh') {
  const posts = await getAllPosts({ includePages: false, lang })
  const tags = getAllTagsFromPosts(posts)
  return Object.keys(tags).map(tag => ({ tag }))
}

export function buildTagMetadata(rawTagParam: string, lang: SiteLang = 'zh'): Metadata {
  const decodedTag = decodePossiblyEncoded(rawTagParam)
  const displayTag = formatTagLabel(decodedTag, lang)
  const dict = getDictionary(lang)
  const siteTitle = lang === 'en' ? dict.site.title : (config.title || dict.site.title)
  const encodedPath = `tag/${encodeURIComponent(decodedTag)}`

  return buildPageMetadata({
    title: `#${displayTag} — ${siteTitle}`,
    slug: encodedPath,
    lang,
    alternatePath: encodedPath
  })
}

export async function renderTagPage(rawTagParam: string, lang: SiteLang = 'zh') {
  const decodedTag = decodePossiblyEncoded(rawTagParam)
  const posts = await getAllPosts({ includePages: false, lang })
  const tags = getAllTagsFromPosts(posts)
  const currentTag = resolveCanonicalTag(decodedTag, Object.keys(tags), lang)
  const filteredPosts = posts.filter(
    post => post && post.tags && post.tags.includes(currentTag)
  )

  return (
    <SearchLayout
      tags={tags}
      posts={filteredPosts}
      currentTag={currentTag}
      useNotionSearch
      lang={lang}
      switchPath={`/tag/${encodeURIComponent(currentTag)}`}
    />
  )
}
