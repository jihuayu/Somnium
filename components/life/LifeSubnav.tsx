import Link from 'next/link'

export type LifeSectionKey = 'life' | 'trip' | 'food' | 'map' | 'manage'

const NAV_ITEMS: Array<{ key: LifeSectionKey; label: string; href: string }> = [
  { key: 'life', label: '近期', href: '/life' },
  { key: 'trip', label: '旅程', href: '/trip' },
  { key: 'food', label: '食记', href: '/food' },
  { key: 'map', label: '地图', href: '/map' }
]

export default function LifeSubnav({
  active,
  showAdminLinks = false
}: {
  active: LifeSectionKey
  showAdminLinks?: boolean
}) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3 dark:border-stone-800">
      <nav aria-label="生活导航" className="flex flex-wrap items-center gap-4 text-sm">
        {NAV_ITEMS.map(item => {
          const isActive = item.key === active
          return (
            <Link
              key={item.key}
              href={item.href}
              prefetch={false}
              aria-current={isActive ? 'page' : undefined}
              className={
                isActive
                  ? 'font-medium text-stone-900 underline decoration-stone-400 underline-offset-4 dark:text-stone-100'
                  : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
              }
            >
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
        {showAdminLinks ? (
          <>
            <Link
              href="/life/new"
              prefetch={false}
              className="rounded border border-stone-300 px-2.5 py-1 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              快速记录
            </Link>
            <Link
              href="/life/manage"
              prefetch={false}
              className="hover:text-stone-900 hover:underline dark:hover:text-stone-100"
            >
              管理工作台
            </Link>
          </>
        ) : (
          <Link
            href="/life/manage"
            prefetch={false}
            className="hover:text-stone-900 hover:underline dark:hover:text-stone-100"
          >
            作者管理
          </Link>
        )}
      </div>
    </div>
  )
}
