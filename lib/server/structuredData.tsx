import { getDictionary, type SiteLang } from '@/lib/i18n'
import type { PostData } from '@/lib/notion/filterPublishedPosts'
import { config } from './config'
import { buildNotionOgImageUrl, buildPageUrl, buildSiteUrl, toIsoDate } from './metadata'

export default function PostStructuredData({ post, lang }: { post: PostData; lang: SiteLang }) {
  const dictionary = getDictionary(lang)
  const canonical = buildPageUrl(buildSiteUrl(lang), encodeURIComponent(post.slug))
  const profile = buildPageUrl(buildSiteUrl('zh'), 'about')
  const author = {
    '@type': 'Person',
    '@id': profile + '#person',
    url: profile,
    name: lang === 'en' ? dictionary.site.author : config.author,
    alternateName: lang === 'en' ? config.author : getDictionary('en').site.author,
    sameAs: ['https://github.com/jihuayu', config.socialLink].filter(Boolean)
  }
  const data = post.type[0] === 'Post'
    ? {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.summary || undefined,
        url: canonical,
        mainEntityOfPage: canonical,
        inLanguage: dictionary.htmlLang,
        image: [buildNotionOgImageUrl(post.id, lang)],
        datePublished: toIsoDate(post.date),
        dateModified: toIsoDate(post.updatedAt),
        author
      }
    : {
        '@type': 'ProfilePage',
        url: canonical,
        inLanguage: dictionary.htmlLang,
        mainEntity: author
      }

  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')
  }} />
}
