import { getArticleContentMaxWidthClass } from '@/consts'
import Link from 'next/link'
import { directoryLabels } from '@/lib/blog-directories'
import { buildLangPath, getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'

interface FooterServerProps {
  fullWidth?: boolean
  lang?: SiteLang
}

export default function FooterServer({ fullWidth, lang = 'zh' }: FooterServerProps) {
  const currentYear = new Date().getFullYear()
  const since = +config.since
  const dict = getDictionary(lang)
  const author = lang === 'en' ? dict.site.author : (config.author || dict.site.author)
  const contentWidthClass = getArticleContentMaxWidthClass(fullWidth, lang)

  return (
    <div
      className={`mt-12 flex-shrink-0 m-auto w-full px-4 text-stone-400 dark:text-stone-500 ${contentWidthClass}`}
    >
      <hr className="border-stone-200 dark:border-stone-800" />
      <div className="my-4 text-sm leading-6">
        <div className="flex align-baseline justify-between flex-wrap">
          <p>
            © {author} {since === currentYear || !since ? currentYear : `${since} - ${currentYear}`}
          </p>
          <nav aria-label={lang === 'en' ? 'Footer' : '页脚'} className="flex gap-x-4">
            <Link className="hover:underline" href={buildLangPath(lang, '/posts', config.path)}>{directoryLabels[lang].posts}</Link>
            <Link className="hover:underline" href={buildLangPath(lang, '/projects', config.path)}>{directoryLabels[lang].projects}</Link>
          </nav>
        </div>
      </div>
    </div>
  )
}
