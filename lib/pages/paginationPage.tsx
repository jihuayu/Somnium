import type { Metadata } from 'next'
import ContainerServer from '@/components/ContainerServer'
import BlogPostServer from '@/components/BlogPostServer'
import Pagination from '@/components/Pagination'
import { getDictionary, type SiteLang } from '@/lib/i18n'
import { getAllPosts } from '@/lib/notion'
import { config } from '@/lib/server/config'
import { buildPageMetadata } from '@/lib/server/metadata'

export async function generatePaginationStaticParams(lang: SiteLang = 'zh') {
  const posts = await getAllPosts({ includePages: false, lang })
  const totalPosts = posts.length
  const totalPages = Math.ceil(totalPosts / config.postsPerPage)
  const paginatedPathsCount = Math.max(0, totalPages - 1)
  return Array.from({ length: paginatedPathsCount }, (_, i) => ({
    page: '' + (i + 2)
  }))
}

export function buildPaginationMetadata(page: string, lang: SiteLang = 'zh'): Metadata {
  const pageNum = Number(page) || 1
  const dict = getDictionary(lang)
  const siteTitle = lang === 'en' ? dict.site.title : (config.title || dict.site.title)
  return buildPageMetadata({
    title: `${siteTitle} — Page ${pageNum}`,
    slug: `page/${pageNum}`,
    lang,
    alternatePath: ''
  })
}

export async function renderPaginationPage(page: string, lang: SiteLang = 'zh') {
  const pageNum = Number(page)
  const posts = await getAllPosts({ includePages: false, lang })
  const postsToShow = posts.slice(
    config.postsPerPage * (pageNum - 1),
    config.postsPerPage * pageNum
  )
  const totalPosts = posts.length
  const showNext = pageNum * config.postsPerPage < totalPosts

  return (
    <ContainerServer lang={lang} switchPath="/">
      {postsToShow &&
        postsToShow.map(post => <BlogPostServer key={post.id} post={post} lang={lang} />)}
      <Pagination page={pageNum} showNext={showNext} lang={lang} />
    </ContainerServer>
  )
}
