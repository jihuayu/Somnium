import Link from 'next/link'
import { buildLangBasePath, getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'
import { formatDate } from '@/lib/formatDate'
import type { PostData } from '@/lib/notion/filterPublishedPosts'

interface BlogPostServerProps {
  post: PostData
  lang?: SiteLang
}

export default function BlogPostServer({ post, lang = 'zh' }: BlogPostServerProps) {
  const dict = getDictionary(lang)
  const blogPath = buildLangBasePath(lang, config.path || '')
  const localeCode = lang === 'en' ? dict.localeCode : (config.lang || dict.localeCode)

  return (
    <Link href={`${blogPath}/${post.slug}`} prefetch={false} className="group block">
      <article key={post.id} className="mb-10 md:mb-12">
        <header className="flex flex-col justify-between md:flex-row md:items-baseline md:gap-6">
          <h2 className="text-lg md:text-2xl font-serif font-semibold mb-1.5 cursor-pointer text-stone-900 dark:text-stone-100 tracking-tight underline-offset-[5px] decoration-1 decoration-stone-300 dark:decoration-stone-600 group-hover:underline">
            {post.title}
          </h2>
          <time className="flex-shrink-0 text-sm tabular-nums tracking-wide text-stone-400 dark:text-stone-500">
            {formatDate(post.date, localeCode, config.timezone)}
          </time>
        </header>
        <main>
          <p className={lang === 'en' ? 'hidden md:block font-serif text-[1.05rem] leading-[1.68] tracking-normal text-stone-600 dark:text-stone-400' : 'hidden md:block leading-8 text-stone-600 dark:text-stone-400'}>
            {post.summary}
          </p>
        </main>
      </article>
    </Link>
  )
}
