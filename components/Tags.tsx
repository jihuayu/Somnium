import Link from 'next/link'
import { buildLangPath, formatTagLabel, type SiteLang } from '@/lib/i18n'

interface TagsProps {
  tags: Record<string, number>
  currentTag?: string
  lang?: SiteLang
  basePath?: string
}

export default function Tags({ tags, currentTag, lang = 'zh', basePath = '' }: TagsProps) {
  if (!Object.keys(tags).length) return null
  return (
    <nav className="search-tags" aria-label={lang === 'en' ? 'Filter by tag' : '按标签筛选'}>
      <Link href={buildLangPath(lang, '/search', basePath)} aria-current={!currentTag ? 'page' : undefined}>
        {lang === 'en' ? 'All' : '全部'}
      </Link>
      {Object.entries(tags).map(([tag, count]) => (
        <Link key={tag} href={buildLangPath(lang, '/tag/' + encodeURIComponent(tag), basePath)}
          prefetch={false} aria-current={tag === currentTag ? 'page' : undefined}>
          {formatTagLabel(tag, lang)} <small>{count}</small>
        </Link>
      ))}
    </nav>
  )
}
