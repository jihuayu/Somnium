import { FIVE_MINUTES_SECONDS } from '@/lib/server/cache'
import { getAtriumBlogClient, type AtriumBlogClient } from '@/lib/server/atriumBlog'
import { unstable_cache } from 'next/cache'
import {
  filterPostsByLang,
  type PostData,
  type PostLangFilter
} from './filterPublishedPosts'

const POSTS_CACHE_REVALIDATE_SECONDS = FIVE_MINUTES_SECONDS

export interface AtriumPostsDependencies {
  client?: Pick<AtriumBlogClient, 'listAllPosts'>
}

export interface GetAllPostsOptions {
  includePages: boolean
  lang?: PostLangFilter
}

async function fetchAllPosts(includePages: boolean, {
  client = getAtriumBlogClient()
}: AtriumPostsDependencies = {}): Promise<PostData[]> {
  return client.listAllPosts({ kind: includePages ? 'all' : 'post' })
}

const getCachedPostsOnly = unstable_cache(
  async () => fetchAllPosts(false),
  ['atrium-blog-posts-only'],
  { revalidate: POSTS_CACHE_REVALIDATE_SECONDS, tags: ['atrium-blog-posts', 'atrium-blog-feed'] }
)

const getCachedPostsAndPages = unstable_cache(
  async () => fetchAllPosts(true),
  ['atrium-blog-posts-and-pages'],
  { revalidate: POSTS_CACHE_REVALIDATE_SECONDS, tags: ['atrium-blog-posts', 'atrium-blog-feed'] }
)

/**
 * @param includePages - false: posts only / true: include pages
 * @param lang - 'zh' (default), 'en', or 'all'
 */
export async function getAllPosts({
  includePages = false,
  lang = 'zh'
}: GetAllPostsOptions): Promise<PostData[]> {
  const posts = includePages
    ? await getCachedPostsAndPages()
    : await getCachedPostsOnly()
  return filterPostsByLang(posts, lang)
}

export async function getAllPostsWithDependencies(
  { includePages = false, lang = 'zh' }: GetAllPostsOptions,
  dependencies: AtriumPostsDependencies
): Promise<PostData[]> {
  const posts = await fetchAllPosts(includePages, dependencies)
  return filterPostsByLang(posts, lang)
}
