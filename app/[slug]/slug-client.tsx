import cn from 'classnames'
import Link from 'next/link'
import { getArticleContentMaxWidthClass } from '@/consts'
import Post, { type UntranslatedFallbackBanner } from '@/components/Post'
import type { ReactNode } from 'react'
import ReadingProgress from '@/components/ReadingProgress'
import type { SiteLang } from '@/lib/i18n'
import type { NotionDocument, PagePreviewMap } from '@jihuayu/notion-type'
import type { PostData } from '@/lib/notion/filterPublishedPosts'
import type { LinkPreviewMap } from '@/lib/link-preview/types'
import type { PageLinkMap } from '@/lib/notion/pageLinkMap'

interface SlugPostClientProps {
  children?: ReactNode
  post: PostData
  document: NotionDocument
  fullWidth: boolean
  homePath: string
  backLabel: string
  topLabel: string
  linkPreviewMap?: LinkPreviewMap
  pageLinkMap?: PageLinkMap
  pagePreviewMap?: PagePreviewMap
  lang?: SiteLang
  untranslatedFallback?: UntranslatedFallbackBanner | null
}

export default function SlugPostClient({
  children,
  post,
  document,
  fullWidth,
  homePath,
  backLabel,
  topLabel,
  linkPreviewMap = {},
  pageLinkMap = {},
  pagePreviewMap = {},
  lang = 'zh',
  untranslatedFallback = null
}: SlugPostClientProps) {
  const contentWidthClass = getArticleContentMaxWidthClass(fullWidth, lang)

  return (
    <>
      <ReadingProgress />
      <Post
        post={post}
        document={document}
        fullWidth={fullWidth}
        linkPreviewMap={linkPreviewMap}
        pageLinkMap={pageLinkMap}
        pagePreviewMap={pagePreviewMap}
        lang={lang}
        untranslatedFallback={untranslatedFallback}
      />

      {children}
      <div
        className={cn(
          'px-4 flex justify-between text-sm text-stone-500 dark:text-stone-400 mt-8 mb-12',
          `mx-auto ${contentWidthClass}`
        )}
      >
        <Link href={homePath || '/'} className="group mt-2 flex items-center gap-1.5 cursor-pointer hover:text-stone-900 dark:hover:text-stone-100 transition-colors duration-150 ease-out">
          <span className="transition-transform duration-150 ease-out group-hover:-translate-x-0.5">←</span>
          {backLabel}
        </Link>
        <a href="#top" className="group mt-2 flex items-center gap-1.5 cursor-pointer hover:text-stone-900 dark:hover:text-stone-100 transition-colors duration-150 ease-out">
          <span className="transition-transform duration-150 ease-out group-hover:-translate-y-0.5">↑</span>
          {topLabel}
        </a>
      </div>
    </>
  )
}
