import { ARTICLE_CONTENT_MAX_WIDTH_CLASS, ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS } from '@/consts'
import { getDictionary, type SiteLang } from '@/lib/i18n'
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
  const contentWidthClass = fullWidth ? ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS : ARTICLE_CONTENT_MAX_WIDTH_CLASS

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
        </div>
      </div>
    </div>
  )
}
