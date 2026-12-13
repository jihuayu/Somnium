import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import Archive from '@/components/Archive'
import { getDictionary, type SiteLang } from '@/lib/i18n'
import { getAllPosts } from '@/lib/notion'
import { buildPageMetadata } from '@/lib/server/metadata'

export function buildHomeMetadata(lang: SiteLang = 'zh'): Metadata {
  return buildPageMetadata({
    lang,
    alternatePath: ''
  })
}

export function buildTopicsMetadata(lang: SiteLang) {
  return buildPageMetadata({
    title: getDictionary(lang).nav.TOPICS,
    slug: 'topics',
    alternatePath: 'topics',
    lang
  })
}

export async function renderHomePage(lang: SiteLang = 'zh', topics = false) {
  const posts = await getAllPosts({ includePages: false, lang })
  return (
    <ContainerServer layout="archive" lang={lang} switchPath={topics ? '/topics' : '/'}>
      <Archive posts={posts} lang={lang} topics={topics} />
    </ContainerServer>
  )
}
