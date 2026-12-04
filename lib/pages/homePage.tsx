import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import BlogPostServer from '@/components/BlogPostServer'
import Pagination from '@/components/Pagination'
import type { SiteLang } from '@/lib/i18n'
import { getAllPosts } from '@/lib/notion'
import { config } from '@/lib/server/config'
import { buildPageMetadata } from '@/lib/server/metadata'

export function buildHomeMetadata(lang: SiteLang = 'zh'): Metadata {
  return buildPageMetadata({
    lang,
    alternatePath: ''
  })
}

export async function renderHomePage(lang: SiteLang = 'zh') {
  const posts = await getAllPosts({ includePages: false, lang })
  const postsToShow = posts.slice(0, config.postsPerPage)
  const totalPosts = posts.length
  const showNext = totalPosts > config.postsPerPage

  return (
    <ContainerServer lang={lang} switchPath="/">
      {postsToShow.map(post => (
        <BlogPostServer key={post.id} post={post} lang={lang} />
      ))}
      {showNext && <Pagination page={1} showNext={showNext} lang={lang} />}
    </ContainerServer>
  )
}
