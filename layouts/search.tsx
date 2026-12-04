import ContainerServer from '@/components/ContainerServer'
import SearchClient from '@/components/SearchClient'
import BlogPostServer from '@/components/BlogPostServer'
import Tags from '@/components/Tags'
import { buildLangBasePath, getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'
import type { PostData } from '@/lib/notion/filterPublishedPosts'

interface SearchLayoutProps {
  tags: Record<string, number>
  posts: PostData[]
  currentTag?: string
  useNotionSearch?: boolean
  loadTagsRemotely?: boolean
  lang?: SiteLang
  switchPath?: string
}

export default function SearchLayout({
  tags,
  posts,
  currentTag,
  useNotionSearch = false,
  loadTagsRemotely = false,
  lang = 'zh',
  switchPath = '/search'
}: SearchLayoutProps) {
  const dict = getDictionary(lang)
  const basePath = config.path || ''
  const blogPath = buildLangBasePath(lang, basePath)
  const localeCode = lang === 'en' ? dict.localeCode : (config.lang || dict.localeCode)
  const staticTags = loadTagsRemotely
    ? null
    : <Tags tags={tags} currentTag={currentTag} lang={lang} basePath={basePath} />

  return (
    <ContainerServer lang={lang} switchPath={switchPath}>
      <SearchClient
        tags={loadTagsRemotely ? tags : {}}
        posts={useNotionSearch ? [] : posts}
        currentTag={currentTag}
        useNotionSearch={useNotionSearch}
        loadTagsRemotely={loadTagsRemotely}
        blogPath={blogPath}
        basePath={basePath}
        lang={localeCode}
        siteLang={lang}
        timezone={config.timezone}
        tagsSlot={staticTags}
        initialResultsCount={posts.length}
      >
        {posts.slice(0, 20).map(post => (
          <BlogPostServer key={post.id} post={post} lang={lang} />
        ))}
      </SearchClient>
    </ContainerServer>
  )
}
