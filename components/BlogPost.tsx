import PreviewRow from '@/components/PreviewRow'
import { formatDate } from '@/lib/formatDate'
import { buildLangPath, formatTagLabel, getDictionary, type SiteLang } from '@/lib/i18n'
import type { PostData } from '@/lib/notion/filterPublishedPosts'

export interface ReadingPosition {
  title: string
  position: number
  count: number
  next?: string
  previous?: string
}

interface BlogPostProps {
  post: PostData
  basePath?: string
  lang: SiteLang
  timezone?: string
  date: string
  showYear?: boolean
  path?: ReadingPosition
}

export default function BlogPost({ post, basePath, lang, timezone, date, showYear, path }: BlogPostProps) {
  const en = lang === 'en'
  const summary = post.summary?.trim()
  const metadata = [
    formatDate(post.date, getDictionary(lang).localeCode, timezone),
    ...post.tags.map(tag => formatTagLabel(tag, lang))
  ]
  return (
    <PreviewRow pageId={post.id} href={buildLangPath(lang, post.slug, basePath)} title={post.title}
      date={date} showYear={showYear} label={en ? 'Preview: ' + post.title : '预览《' + post.title + '》'}>
      <small>{metadata.join(' · ')}</small>
      {summary && <p>{summary}</p>}
      {path && <small>{path.title} · {path.position} / {path.count}</small>}
      {!summary && (path?.next || path?.previous) && <p>
        {path.next ? (en ? 'Next · ' : '下一篇 · ') : (en ? 'Previous · ' : '上一篇 · ')}
        {path.next || path.previous}
      </p>}
    </PreviewRow>
  )
}
