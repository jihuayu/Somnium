import type { Metadata } from 'next'
import SearchLayout from '@/layouts/search'
import { getDictionary, type SiteLang } from '@/lib/i18n'
import { getAllPosts, getAllTagsFromPosts } from '@/lib/notion'
import { config } from '@/lib/server/config'
import { buildPageMetadata } from '@/lib/server/metadata'

export function buildSearchMetadata(lang: SiteLang = 'zh'): Metadata {
  const dict = getDictionary(lang)
  const siteTitle = lang === 'en' ? dict.site.title : (config.title || dict.site.title)
  return buildPageMetadata({
    title: `${dict.nav.SEARCH} — ${siteTitle}`,
    slug: 'search',
    lang,
    alternatePath: 'search'
  })
}

export async function renderSearchPage(lang: SiteLang = 'zh') {
  const posts = await getAllPosts({ includePages: false, lang })
  return <SearchLayout tags={getAllTagsFromPosts(posts)} posts={posts} lang={lang} />
}
