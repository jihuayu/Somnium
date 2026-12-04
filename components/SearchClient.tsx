'use client'

import { useDeferredValue, useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import BlogPost from '@/components/BlogPost'
import Tags from '@/components/Tags'
import { formatTagLabel, getDictionary, normalizeSiteLang, type SiteLang } from '@/lib/i18n'
import type { PostData } from '@/lib/notion/filterPublishedPosts'
import { MIN_SEARCH_QUERY_LENGTH } from '@/lib/search/constants'

interface SearchClientProps {
  tags: Record<string, number>
  posts: PostData[]
  currentTag?: string
  useNotionSearch?: boolean
  loadTagsRemotely?: boolean
  blogPath: string
  basePath?: string
  lang: string
  siteLang?: SiteLang
  timezone?: string
  tagsSlot?: ReactNode
  initialResultsCount?: number
  children?: ReactNode
}

function hasMinQueryLength(value: string): boolean {
  return Array.from(value).length >= MIN_SEARCH_QUERY_LENGTH
}

export default function SearchClient({
  tags,
  posts,
  currentTag,
  useNotionSearch = false,
  loadTagsRemotely = false,
  blogPath,
  basePath = '',
  lang,
  siteLang,
  timezone,
  tagsSlot,
  initialResultsCount = 0,
  children
}: SearchClientProps) {
  const resolvedSiteLang = siteLang || normalizeSiteLang(lang)
  const dict = getDictionary(resolvedSiteLang)
  const displayCurrentTag = currentTag ? formatTagLabel(currentTag, resolvedSiteLang) : ''
  const searchInputId = useId()
  const searchHintId = useId()
  const searchStatusId = useId()
  const [searchValue, setSearchValue] = useState('')
  const deferredSearchValue = useDeferredValue(searchValue)
  const [displayTags, setDisplayTags] = useState<Record<string, number>>(tags || {})
  const [remotePosts, setRemotePosts] = useState<PostData[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const shouldUseNotionSearch = useNotionSearch
  const searchablePosts = useMemo(
    () =>
      posts.map(post => {
        const tagContent = post.tags ? post.tags.join(' ') : ''
        return {
          post,
          searchContent: (post.title + post.summary + tagContent).toLowerCase()
        }
      }),
    [posts]
  )

  useEffect(() => {
    setDisplayTags(tags || {})
  }, [tags])

  useEffect(() => {
    if (!loadTagsRemotely) return undefined
    if (Object.keys(tags || {}).length > 0) return undefined

    const controller = new AbortController()
    const params = new URLSearchParams({ lang: resolvedSiteLang })
    fetch(`/api/tags?${params.toString()}`, {
      method: 'GET',
      signal: controller.signal
    })
      .then(async response => {
        const payload = await response.json().catch(() => null)
        if (!response.ok) {
          throw new Error(payload?.error || 'Failed to load tags')
        }
        const nextTags = payload?.tags
        if (nextTags && typeof nextTags === 'object' && !Array.isArray(nextTags)) {
          setDisplayTags(nextTags)
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return
      })

    return () => controller.abort()
  }, [loadTagsRemotely, tags, resolvedSiteLang])

  useEffect(() => {
    if (!shouldUseNotionSearch) return undefined

    const keyword = searchValue.trim()
    if (!keyword || !hasMinQueryLength(keyword)) {
      setRemotePosts([])
      setIsSearching(false)
      setSearchError('')
      return undefined
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setIsSearching(true)
      setSearchError('')
      try {
        const searchParams = new URLSearchParams({
          q: keyword,
          limit: '20',
          lang: resolvedSiteLang
        })
        if (currentTag) {
          searchParams.set('tag', currentTag)
        }
        const response = await fetch(`/api/search?${searchParams.toString()}`, {
          method: 'GET',
          signal: controller.signal
        })
        const payload = await response.json().catch(() => null)
        if (!response.ok) {
          throw new Error(payload?.error || 'Search request failed')
        }
        setRemotePosts(Array.isArray(payload?.posts) ? payload.posts : [])
      } catch (error: unknown) {
        if (controller.signal.aborted) return
        setRemotePosts([])
        setSearchError(error instanceof Error ? error.message : 'Search failed')
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false)
        }
      }
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [searchValue, shouldUseNotionSearch, currentTag, resolvedSiteLang])

  const trimmedQuery = deferredSearchValue.trim()
  const isQueryEmpty = !trimmedQuery
  const isQueryTooShort = !isQueryEmpty && !hasMinQueryLength(trimmedQuery)
  const shouldShowRemoteResults = shouldUseNotionSearch && !isQueryEmpty && !isQueryTooShort
  const hasInitialResults = initialResultsCount > 0
  const localFilteredPosts = useMemo(() => {
    if (!trimmedQuery) return posts
    const query = trimmedQuery.toLowerCase()
    return searchablePosts
      .filter(item => item.searchContent.includes(query))
      .map(item => item.post)
  }, [trimmedQuery, posts, searchablePosts])

  const filteredBlogPosts = shouldUseNotionSearch
    ? (shouldShowRemoteResults ? remotePosts : [])
    : localFilteredPosts

  const showInitialResults = shouldUseNotionSearch && !shouldShowRemoteResults && hasInitialResults
  const showNotionSearchHint = shouldUseNotionSearch && !showInitialResults && (isQueryEmpty || isQueryTooShort) && !isSearching && !searchError
  const showEmptyState = !showNotionSearchHint && !showInitialResults && !isSearching && !searchError && !filteredBlogPosts.length
  const notionSearchHint = isQueryTooShort
    ? dict.search.HINT_MIN_LENGTH(MIN_SEARCH_QUERY_LENGTH)
    : dict.search.HINT_DEFAULT
  const searchLabel = displayCurrentTag ? dict.search.LABEL_IN_TAG(displayCurrentTag) : dict.search.LABEL
  const statusMessage = isSearching
    ? dict.search.SEARCHING_STATUS
    : searchError
      ? `${dict.search.SEARCH_FAILED_PREFIX}${searchError}`
      : showNotionSearchHint
        ? notionSearchHint
        : showEmptyState
          ? dict.search.EMPTY
          : ''
  const describedBy = [
    showNotionSearchHint ? searchHintId : '',
    statusMessage ? searchStatusId : ''
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <div className="relative">
        <label htmlFor={searchInputId} className="sr-only">
          {searchLabel}
        </label>
        <input
          id={searchInputId}
          type="text"
          value={searchValue}
          aria-describedby={describedBy || undefined}
          placeholder={
            displayCurrentTag ? dict.search.PLACEHOLDER_IN_TAG(displayCurrentTag) : dict.search.PLACEHOLDER
          }
          className="block w-full rounded-md border px-4 py-2 border-stone-300 bg-transparent text-stone-900 placeholder:text-stone-400 transition-colors duration-150 ease-out focus:border-stone-400 dark:border-stone-700 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-500"
          onChange={e => setSearchValue(e.target.value)}
        />
        <svg
          className="absolute right-3 top-3 h-5 w-5 text-stone-400 dark:text-stone-500"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          ></path>
        </svg>
      </div>
      {tagsSlot || (
        <Tags
          tags={displayTags}
          currentTag={currentTag}
          lang={resolvedSiteLang}
          basePath={basePath}
        />
      )}
      <div className="article-container my-8">
        {statusMessage && (
          <p id={searchStatusId} className="sr-only" aria-live="polite" aria-atomic="true">
            {statusMessage}
          </p>
        )}
        {showNotionSearchHint && (
          <p id={searchHintId} className="text-stone-500 dark:text-stone-400">{notionSearchHint}</p>
        )}
        {isSearching && (
          <p className="text-stone-500 dark:text-stone-400" role="status">{dict.search.SEARCHING}</p>
        )}
        {!isSearching && !!searchError && (
          <p className="text-stone-600 dark:text-stone-300 font-medium" role="alert">{searchError}</p>
        )}
        {showEmptyState && (
          <p className="text-stone-500 dark:text-stone-400" role="status">{dict.search.EMPTY}</p>
        )}
        {showInitialResults && children}
        {filteredBlogPosts.slice(0, 20).map(post => (
          <BlogPost key={post.id} post={post} blogPath={blogPath} lang={dict.localeCode} timezone={timezone} />
        ))}
      </div>
    </>
  )
}
