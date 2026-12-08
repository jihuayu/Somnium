import cn from 'classnames'
import Link from 'next/link'
import {
  ARTICLE_TOC_MAX_HEIGHT,
  ARTICLE_TOC_TOP_PX,
  ARTICLE_TOC_WIDTH_PX,
  getArticleContentMaxWidthClass,
  getArticleTocLeft
} from '@/consts'
import { getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'
import { formatDate } from '@/lib/formatDate'
import TagItem from '@/components/TagItem'
import NotionRenderer from '@/components/NotionRenderer'
import TableOfContents from '@/components/TableOfContents'
import WideTableOfContents from '@/components/WideTableOfContents'
import type { NotionDocument, PagePreviewMap } from '@jihuayu/notion-type'
import type { PostData } from '@/lib/notion/filterPublishedPosts'
import type { LinkPreviewMap } from '@/lib/link-preview/types'
import type { PageLinkMap } from '@/lib/notion/pageLinkMap'

export interface UntranslatedFallbackBanner {
  message: string
  originalHref: string
  originalLabel: string
  homeHref: string
  homeLabel: string
}

interface PostProps {
  post: PostData
  document: NotionDocument
  fullWidth?: boolean
  linkPreviewMap?: LinkPreviewMap
  pageLinkMap?: PageLinkMap
  pagePreviewMap?: PagePreviewMap
  lang?: SiteLang
  untranslatedFallback?: UntranslatedFallbackBanner | null
}

export function getPostFormatClassNames(post: Pick<PostData, 'formats'>): string[] {
  const formats = new Set(post.formats || [])
  return [
    formats.has('wide') ? 'notion-post-format-wide' : '',
    formats.has('codeHeavy') ? 'notion-post-format-code-heavy' : ''
  ].filter(Boolean)
}

export default function Post(props: PostProps) {
  const {
    post,
    document,
    fullWidth = false,
    linkPreviewMap = {},
    pageLinkMap = {},
    pagePreviewMap = {},
    lang = 'zh',
    untranslatedFallback = null
  } = props
  const dict = getDictionary(lang)
  const contentLang: SiteLang = untranslatedFallback ? (post.lang === 'en' ? 'en' : 'zh') : lang
  const author = lang === 'en' ? dict.site.author : (config.author || dict.site.author)
  const localeCode = lang === 'en' ? dict.localeCode : (config.lang || dict.localeCode)
  const basePath = config.path || ''
  const contentWidthClass = getArticleContentMaxWidthClass(fullWidth, contentLang)
  const usesChineseTypography = contentLang === 'zh'
  const isPage = post.type[0] === 'Page'
  const hasTitle = typeof post.title === 'string' && post.title.trim().length > 0

  return (
    <article className={cn('flex flex-col items-center', getPostFormatClassNames(post))}>
      {untranslatedFallback && (
        <div
          role="note"
          className={cn(
            'w-full mb-5 px-4',
            contentWidthClass
          )}
        >
          <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/60 px-3.5 py-2.5 text-sm text-stone-600 dark:text-stone-300 flex flex-wrap items-center justify-between gap-2">
            <span>{untranslatedFallback.message}</span>
            <span className="flex items-center gap-3 text-xs font-medium">
              <Link
                href={untranslatedFallback.originalHref}
                className="underline underline-offset-2 text-stone-700 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100"
              >
                {untranslatedFallback.originalLabel}
              </Link>
              <Link
                href={untranslatedFallback.homeHref}
                className="underline underline-offset-2 text-stone-700 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100"
              >
                {untranslatedFallback.homeLabel}
              </Link>
            </span>
          </div>
        </div>
      )}
      {hasTitle && (
        <h1 className={cn(
          'w-full font-serif font-semibold text-[2rem] leading-tight tracking-[-0.025em] text-stone-900 dark:text-stone-100',
          contentWidthClass,
          'px-4'
        )}>
          {post.title}
        </h1>
      )}
      {!isPage && (
        <nav className={cn(
          'w-full flex mt-6 items-start text-sm text-stone-400 dark:text-stone-500',
          contentWidthClass,
          'px-4'
        )}>
          <div className="flex mb-4">
            <a href={config.socialLink || '#'} className="flex hover:text-stone-700 dark:hover:text-stone-300 transition-colors duration-150 ease-out">
              <p className="ml-2 md:block">{author}</p>
            </a>
            <span className="block">&nbsp;/&nbsp;</span>
          </div>
          <div className="mr-2 mb-4 md:ml-0">
            {formatDate(post.date, localeCode, config.timezone)}
          </div>
          {post.tags && (
            <div className="flex flex-nowrap max-w-full overflow-x-auto article-tags">
              {post.tags.map(tag => (
                <TagItem key={tag} tag={tag} lang={lang} basePath={basePath} />
              ))}
            </div>
          )}
        </nav>
      )}
      <div className={cn('self-stretch relative', isPage ? hasTitle && 'mt-4 md:mt-6' : !usesChineseTypography && '-mt-4')}>
        <div className={`mx-auto w-full ${contentWidthClass} px-4`} lang={getDictionary(contentLang).htmlLang}>
          <NotionRenderer
            document={document}
            linkPreviewMap={linkPreviewMap}
            pageLinkMap={pageLinkMap}
            pagePreviewMap={pagePreviewMap}
            lang={contentLang}
            className={usesChineseTypography ? cn('article-body', fullWidth && 'article-body-wide') : undefined}
          />
        </div>
        {!fullWidth && (
          <div
            className="hidden xl:block absolute top-0 bottom-0"
            style={{
              left: getArticleTocLeft(contentLang),
              width: `${ARTICLE_TOC_WIDTH_PX}px`
            }}
          >
            <TableOfContents
              toc={document?.toc || []}
              className="sticky pt-3 overflow-y-auto"
              style={{ top: `${ARTICLE_TOC_TOP_PX}px`, maxHeight: `min(${ARTICLE_TOC_MAX_HEIGHT}, 100%)` }}
            />
          </div>
        )}
        {fullWidth && <WideTableOfContents toc={document?.toc || []} />}
      </div>
    </article>
  )
}
