import { getOppositeLang, type SiteLang } from '@/lib/i18n'
import { normalizePostLang, type PostData } from './filterPublishedPosts'

export function resolvePostVariant(posts: PostData[], slug: string, lang: SiteLang) {
  const opposite = getOppositeLang(lang)
  const primary = posts.find(post => post.slug === slug && normalizePostLang(post.lang) === lang)
  if (!primary) {
    const original = posts.find(post => post.slug === slug && normalizePostLang(post.lang) === opposite)
    return { post: original ?? null, isFallback: Boolean(original), translation: null }
  }

  const candidates = posts.filter(post => post.type[0] === primary.type[0] && (
    primary.workId
      ? post.workId === primary.workId
      : !post.workId && post.slug === primary.slug
  ))
  const sameLanguage = candidates.filter(post => normalizePostLang(post.lang) === lang)
  const otherLanguage = candidates.filter(post => normalizePostLang(post.lang) === opposite)
  const translation = sameLanguage.length === 1 && otherLanguage.length === 1 ? otherLanguage[0] : null
  return { post: primary, isFallback: false, translation }
}
