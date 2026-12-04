import Link from 'next/link'
import { buildLangPath, formatTagLabel, type SiteLang } from '@/lib/i18n'

interface TagsProps {
  tags: Record<string, number>
  currentTag?: string
  lang?: SiteLang
  basePath?: string
}

const Tags = ({ tags, currentTag, lang = 'zh', basePath = '' }: TagsProps) => {
  if (!tags) return null
  return (
    <div className="tag-container">
      <ul className="flex max-w-full mt-4 overflow-x-auto">
        {Object.keys(tags).map(key => {
          const selected = key === currentTag
          const label = formatTagLabel(key, lang)
          return (
            <li
              key={key}
              className={`mr-3 font-medium border whitespace-nowrap rounded-md transition-colors duration-150 ease-out ${
                selected
                  ? 'text-white bg-stone-900 border-stone-900 dark:bg-stone-100 dark:text-stone-900 dark:border-stone-100'
                  : 'bg-transparent border-stone-200 text-stone-500 hover:border-stone-300 hover:text-stone-900 dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-500 dark:hover:text-stone-100'
              }`}
            >
              <Link
                key={key}
                href={
                  selected
                    ? buildLangPath(lang, '/search', basePath)
                    : buildLangPath(lang, `/tag/${encodeURIComponent(key)}`, basePath)
                }
                prefetch={false}
                className="px-4 py-2 block"
              >
                {`${label} (${tags[key]})`}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default Tags
