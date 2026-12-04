import cn from 'classnames'
import { CommentBox } from '@jihuayu/somnium-comments'
import { ARTICLE_CONTENT_MAX_WIDTH_CLASS, ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS } from '@/consts'
import { buildLangBasePath, getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'
import type { BlogConfig } from '@/lib/config'
import type { PostData } from '@/lib/notion/filterPublishedPosts'
import { buildInternalSlugHref } from '@/lib/notion/pageLinkMap'

interface CommentsProps {
  frontMatter: PostData
  comment: BlogConfig['comment']
  lang?: SiteLang
}

function buildCommentPageUrl(slug: string, lang: SiteLang = 'zh'): string | undefined {
  const siteUrl = `${config.link || ''}`.trim()
  if (!siteUrl) return undefined

  try {
    const basePath = buildLangBasePath(lang, config.path || '')
    return new URL(buildInternalSlugHref(basePath, slug), siteUrl).toString()
  } catch {
    return undefined
  }
}

const Comments = ({ frontMatter, comment, lang = 'zh' }: CommentsProps) => {
  const fullWidth = frontMatter.fullWidth ?? false
  const contentWidthClass = fullWidth ? ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS : ARTICLE_CONTENT_MAX_WIDTH_CLASS
  const atriumConfig = comment?.atriumConfig
  const dict = getDictionary(lang)
  const localeCode = lang === 'en' ? dict.localeCode : (config.lang || dict.localeCode)
  const commentPageUrl = buildCommentPageUrl(frontMatter.slug, lang)

  if (!comment || comment.provider !== 'atrium') return null

  return (
    <CommentBox
      key={frontMatter.id}
      websiteKey={atriumConfig?.websiteKey}
      pageKey={frontMatter.id}
      endpoint={atriumConfig?.endpoint}
      pageTitle={frontMatter.title}
      pageUrl={commentPageUrl}
      locale={localeCode}
      className={cn(
        'px-4',
        `mx-auto ${contentWidthClass}`
      )}
    />
  )
}

export default Comments
