import { normalizeSiteLang, type SiteLang } from '@/lib/i18n'

export type PostFormat = 'wide' | 'codeHeavy'
export type PostLang = SiteLang
export type PostLangFilter = PostLang | 'all'

export interface PostData {
  id: string
  title: string
  slug: string
  summary: string
  tags: string[]
  type: string[]
  status: string[]
  formats: PostFormat[]
  fullWidth: boolean
  date: number
  updatedAt?: string
  workId?: string
  lang?: PostLang
}

function normalizeSingleSelect(value: unknown): string | null {
  if (Array.isArray(value)) return value[0] as string
  if (typeof value === 'string') return value
  return null
}

export function normalizePostLang(value: unknown): PostLang {
  return normalizeSiteLang(value)
}

export function filterPostsByLang<T extends { lang?: unknown }>(
  posts: T[],
  lang: PostLangFilter = 'zh'
): T[] {
  if (!Array.isArray(posts) || !posts.length) return []
  if (lang === 'all') return posts.slice()
  const targetLang = normalizePostLang(lang)
  return posts.filter(post => normalizePostLang(post?.lang) === targetLang)
}

export default function filterPublishedPosts({
  posts,
  includePages,
  lang = 'all'
}: {
  posts: PostData[]
  includePages: boolean
  lang?: PostLangFilter
}): PostData[] {
  if (!posts || !posts.length) return []
  const published = posts
    .filter(post => {
      const postType = normalizeSingleSelect(post?.type)
      return includePages
        ? postType === 'Post' || postType === 'Page'
        : postType === 'Post'
    })
    .filter(post => {
      const status = normalizeSingleSelect(post?.status)
      return (
        post.title &&
        post.slug &&
        status === 'Published' &&
        Number(post.date) <= Date.now()
      )
    })

  return filterPostsByLang(published, lang)
}
