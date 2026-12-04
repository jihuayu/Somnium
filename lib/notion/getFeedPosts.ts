import { getAllPosts } from './getAllPosts'
import type { PostData, PostLangFilter } from './filterPublishedPosts'

export async function getFeedPosts(lang: PostLangFilter = 'zh'): Promise<PostData[]> {
  return getAllPosts({ includePages: false, lang })
}
