import Link from 'next/link'
import { buildLangPath, getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'

interface PaginationProps {
  page: number
  showNext: boolean
  lang?: SiteLang
}

export default async function Pagination({ page, showNext, lang = 'zh' }: PaginationProps) {
  const dict = getDictionary(lang)
  const basePath = config.path || ''
  const currentPage = +page
  let additionalClassName = 'justify-between'
  if (currentPage === 1 && showNext) additionalClassName = 'justify-end'
  if (currentPage !== 1 && !showNext) additionalClassName = 'justify-start'

  return (
    <div className={`flex font-medium text-stone-500 dark:text-stone-400 ${additionalClassName}`}>
      {currentPage !== 1 && (
        <Link
          href={
            currentPage - 1 === 1
              ? buildLangPath(lang, '/', basePath)
              : buildLangPath(lang, `/page/${currentPage - 1}`, basePath)
          }
          prefetch={false}
          rel="prev"
          className="group flex items-center gap-1.5 cursor-pointer hover:text-stone-900 dark:hover:text-stone-100 transition-colors duration-150 ease-out"
        >
          <span className="transition-transform duration-150 ease-out group-hover:-translate-x-0.5">←</span>
          {dict.pagination.PREV}
        </Link>
      )}
      {showNext && (
        <Link
          href={buildLangPath(lang, `/page/${currentPage + 1}`, basePath)}
          prefetch={false}
          rel="next"
          className="group flex items-center gap-1.5 cursor-pointer hover:text-stone-900 dark:hover:text-stone-100 transition-colors duration-150 ease-out"
        >
          {dict.pagination.NEXT}
          <span className="transition-transform duration-150 ease-out group-hover:translate-x-0.5">→</span>
        </Link>
      )}
    </div>
  )
}
