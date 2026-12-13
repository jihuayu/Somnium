import Link from 'next/link'
import PreviewRow from '@/components/PreviewRow'
import { buildLangPath, formatTagLabel, getDictionary, type SiteLang } from '@/lib/i18n'
import { byYear, readingPaths } from '@/lib/reading'
import { formatDate } from '@/lib/formatDate'
import { config } from '@/lib/server/config'
import type { PostData } from '@/lib/notion/filterPublishedPosts'

export default function Archive({ posts, lang, topics = false }: {
  posts: PostData[]
  lang: SiteLang
  topics?: boolean
}) {
  const en = lang === 'en'
  const { dates, groups } = byYear(posts, config.timezone)
  const paths = readingPaths(posts, lang)
  const href = (path: string) => buildLangPath(lang, path, config.path)
  const tags = Array.from(new Set(posts.flatMap(post => post.tags))).filter(Boolean)
  const sections = topics ? paths : Array.from(groups, ([title, rows]) => ({ id: title, title, posts: rows }))

  return (
    <>
      <h1 className="sr-only">{topics ? (en ? 'Collections' : '专题') : getDictionary(lang).site.title}</h1>
      {sections.map(section => (
        <section key={section.id} id={section.id} className={topics ? 'collection' : 'archive-year'}>
          <h2>{section.title}</h2>
          <ul>
            {section.posts.map(post => {
              const path = topics ? section : paths.find(p => p.posts.includes(post))
              const index = path?.posts.indexOf(post) ?? -1
              const next = path?.posts[index + 1]
              const previous = path?.posts[index - 1]
              const summary = post.summary?.trim()
              return (
                <PreviewRow key={post.id} href={href(post.slug)} title={post.title}
                  date={dates.get(post.id)!} label={en ? 'Preview: ' + post.title : '预览《' + post.title + '》'}>
                  <small>{[formatDate(post.date, getDictionary(lang).localeCode, config.timezone),
                    ...post.tags.map(tag => formatTagLabel(tag, lang))].join(' · ')}</small>
                  {summary && <p>{summary}</p>}
                  {path && <small>{path.title} · {index + 1} / {path.posts.length}</small>}
                  {!summary && (next || previous) && <p>
                    {next ? (en ? 'Next · ' : '下一篇 · ') : (en ? 'Previous · ' : '上一篇 · ')}
                    {(next || previous)?.title}
                  </p>}
                </PreviewRow>
              )
            })}
          </ul>
        </section>
      ))}
      {topics && tags.length > 0 && <section className="collection">
        <h2>{en ? 'Browse by tag' : '按标签浏览'}</h2>
        <div className="flex flex-wrap gap-5">{tags.map(tag =>
          <Link key={tag} href={href('tag/' + encodeURIComponent(tag))}>{formatTagLabel(tag, lang)}</Link>
        )}</div>
      </section>}
      {!sections.length && (!topics || !tags.length) && <p>{getDictionary(lang).search.EMPTY}</p>}
    </>
  )
}
