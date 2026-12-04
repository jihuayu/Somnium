import Link from 'next/link'
import { buildLangPath, formatTagLabel, type SiteLang } from '@/lib/i18n'

interface TagItemProps {
  tag: string
  lang?: SiteLang
  basePath?: string
}

const TagItem = ({ tag, lang = 'zh', basePath = '' }: TagItemProps) => (
  <Link
    href={buildLangPath(lang, `/tag/${encodeURIComponent(tag)}`, basePath)}
    prefetch={false}
    className="group"
  >
    <p className="mr-1 rounded-md px-2.5 py-1 border leading-none text-sm border-stone-200 text-stone-500 transition-colors duration-150 ease-out group-hover:border-stone-300 group-hover:text-stone-900 dark:border-stone-700 dark:text-stone-400 dark:group-hover:border-stone-500 dark:group-hover:text-stone-100">
      {formatTagLabel(tag, lang)}
    </p>
  </Link>
)

export default TagItem
