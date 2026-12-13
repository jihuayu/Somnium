import ContainerServer from '@/components/ContainerServer'
import SearchClient from '@/components/SearchClient'
import Tags from '@/components/Tags'
import BlogPost, { type ReadingPosition } from '@/components/BlogPost'
import { getDictionary, type SiteLang } from '@/lib/i18n'
import { byYear, readingPaths, readingPosition } from '@/lib/reading'
import { config } from '@/lib/server/config'
import type { PostData } from '@/lib/notion/filterPublishedPosts'

interface SearchLayoutProps {
  tags: Record<string, number>
  posts: PostData[]
  currentTag?: string
  lang?: SiteLang
  switchPath?: string
}

export default function SearchLayout({ tags, posts, currentTag, lang = 'zh', switchPath = '/search' }: SearchLayoutProps) {
  const dict = getDictionary(lang)
  const positions: Record<string, ReadingPosition> = {}
  for (const path of readingPaths(posts, lang)) {
    for (const post of path.posts) {
      const position = readingPosition(path, post)
      if (position) positions[post.id] ??= position
    }
  }
  const { dates, groups } = byYear(posts, config.timezone)
  const ordered = Array.from(groups.values()).flat()
  const initial = currentTag ? ordered.filter(p => p.tags.includes(currentTag)) : ordered.slice(0, 5)

  return (
    <ContainerServer layout="archive" lang={lang} switchPath={switchPath}>
      <h1 className="sr-only">{dict.nav.SEARCH}</h1>
      <SearchClient currentTag={currentTag} basePath={config.path} lang={lang}
        timezone={config.timezone} positions={positions}
        tags={<Tags tags={tags} currentTag={currentTag} lang={lang} basePath={config.path} />}>
        {initial.length ? (
          <section>
            {!currentTag && <h2 className="search-heading">{lang === 'en' ? 'Recent posts' : '最近文章'}</h2>}
            <ul>{initial.map(post => (
              <BlogPost key={post.id} post={post} date={dates.get(post.id)!} showYear
                basePath={config.path} lang={lang} timezone={config.timezone} path={positions[post.id]} />
            ))}</ul>
          </section>
        ) : <p>{dict.search.EMPTY}</p>}
      </SearchClient>
    </ContainerServer>
  )
}
