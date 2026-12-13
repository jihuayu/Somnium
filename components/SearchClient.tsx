'use client'

import { useEffect, useState, type ReactNode } from 'react'
import BlogPost, { type ReadingPosition } from '@/components/BlogPost'
import { formatTagLabel, getDictionary, type SiteLang } from '@/lib/i18n'
import type { PostData } from '@/lib/notion/filterPublishedPosts'
import { byYear } from '@/lib/reading'
import { MIN_SEARCH_QUERY_LENGTH } from '@/lib/search/constants'

interface SearchClientProps {
  tags: ReactNode
  currentTag?: string
  basePath?: string
  lang: SiteLang
  timezone?: string
  positions: Record<string, ReadingPosition>
  children: ReactNode
}

interface ResponseState {
  key: string
  posts: PostData[]
  failed?: boolean
}

export default function SearchClient({
  tags, currentTag, basePath, lang, timezone, positions, children
}: SearchClientProps) {
  const dict = getDictionary(lang).search
  const tag = currentTag && formatTagLabel(currentTag, lang)
  const [value, setValue] = useState('')
  const [response, setResponse] = useState<ResponseState>()
  const query = value.trim()
  const tooShort = Array.from(query).length < MIN_SEARCH_QUERY_LENGTH
  const params = new URLSearchParams({ q: query, limit: '20', lang })
  if (currentTag) params.set('tag', currentTag)
  const key = tooShort ? '' : params.toString()

  useEffect(() => {
    if (!key) return undefined
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const result = await fetch('/api/search?' + key, { signal: controller.signal })
        if (!result.ok) throw new Error('Search unavailable')
        const data = await result.json()
        if (!Array.isArray(data.posts)) throw new Error('Invalid search results')
        if (!controller.signal.aborted) setResponse({ key, posts: data.posts })
      } catch {
        if (!controller.signal.aborted) setResponse({ key, posts: [], failed: true })
      }
    }, 300)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [key])

  const result = response?.key === key ? response : undefined
  const posts = result?.posts ?? []
  const { dates } = byYear(posts, timezone)
  let status = ''
  if (query) {
    if (tooShort) status = dict.HINT_MIN_LENGTH(MIN_SEARCH_QUERY_LENGTH)
    else if (!result) status = dict.SEARCHING
    else if (result.failed) status = lang === 'en' ? 'Search unavailable. Please try again.' : '搜索暂时不可用，请稍后重试。'
    else if (!posts.length) status = dict.EMPTY
    else status = lang === 'en' ? 'Search results' : '搜索结果'
  }

  return (
    <>
      <div className="search-field" role="search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <circle cx="10.5" cy="10.5" r="7.5" /><path d="M16 16l5 5" />
        </svg>
        <input type="search" value={value}
          aria-label={tag ? dict.LABEL_IN_TAG(tag) : dict.LABEL}
          placeholder={tag ? dict.PLACEHOLDER_IN_TAG(tag) : dict.PLACEHOLDER}
          onChange={event => setValue(event.target.value)} />
      </div>
      {tags}
      <div className="search-results">
        <p className="search-heading empty:hidden" role="status">{status}</p>
        {!query && children}
        {query && posts.length > 0 && (
          <ul>{posts.map(post => (
            <BlogPost key={post.id} post={post} date={dates.get(post.id)!} showYear
              basePath={basePath} lang={lang} timezone={timezone} path={positions[post.id]} />
          ))}</ul>
        )}
      </div>
    </>
  )
}
