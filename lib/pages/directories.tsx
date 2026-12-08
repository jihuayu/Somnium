import ContainerServer from '@/components/ContainerServer'
import Link from 'next/link'
import { blogProjects, directoryLabels } from '@/lib/blog-directories'
import { buildLangPath, getDictionary, type SiteLang } from '@/lib/i18n'
import { formatDate } from '@/lib/formatDate'
import { getAllPosts } from '@/lib/notion'
import { config } from '@/lib/server/config'
import { buildPageMetadata } from '@/lib/server/metadata'

export function buildDirectoryMetadata(directory: 'posts' | 'projects', lang: SiteLang) {
  return buildPageMetadata({ title: directoryLabels[lang][directory], slug: directory, lang })
}

export async function renderPostsDirectory(lang: SiteLang) {
  const posts = await getAllPosts({ includePages: false, lang })
  const dictionary = getDictionary(lang)
  return (
    <ContainerServer lang={lang} switchPath="/posts">
      <h1 className="mb-6 text-3xl font-serif font-semibold">{directoryLabels[lang].posts}</h1>
      <ul className="space-y-3">
        {posts.map(post => (
          <li key={post.id} className="flex flex-wrap justify-between gap-x-4">
            <Link className="hover:underline" href={buildLangPath(lang, '/' + encodeURIComponent(post.slug), config.path)}>
              {post.title}
            </Link>
            <time className="text-sm text-stone-500 dark:text-stone-400" dateTime={new Date(post.date).toISOString()}>
              {formatDate(post.date, dictionary.localeCode, config.timezone)}
            </time>
          </li>
        ))}
      </ul>
    </ContainerServer>
  )
}

export function renderProjectsDirectory(lang: SiteLang) {
  return (
    <ContainerServer lang={lang} switchPath="/projects">
      <h1 className="mb-6 text-3xl font-serif font-semibold">{directoryLabels[lang].projects}</h1>
      <ul className="space-y-5">
        {blogProjects.map(project => (
          <li key={project.url}>
            <a className="font-medium underline underline-offset-2" href={project.url}>{project.name}</a>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{project[lang]}</p>
          </li>
        ))}
      </ul>
    </ContainerServer>
  )
}
