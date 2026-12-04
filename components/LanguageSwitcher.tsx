'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import Link from 'next/link'

export interface LanguageSwitchProps {
  label: string
  ariaLabel: string
  href: string
  hasTranslation?: boolean
  untranslatedNotice?: string
  untranslatedHomeCta?: string
  fallbackHomeHref?: string
}

export default function LanguageSwitcher({
  label,
  ariaLabel,
  href,
  hasTranslation = true,
  untranslatedNotice,
  untranslatedHomeCta,
  fallbackHomeHref
}: LanguageSwitchProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const targetHref = hasTranslation ? href : (fallbackHomeHref || href)

  useEffect(() => {
    if (!open) return undefined

    const handlePointerDown = (event: globalThis.MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (hasTranslation) return
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    event.preventDefault()
    setOpen(prev => !prev)
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <Link
        href={targetHref}
        aria-label={ariaLabel}
        aria-expanded={!hasTranslation ? open : undefined}
        onClick={handleClick}
        className="text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 transition-colors duration-150 ease-out font-medium"
      >
        {label}
      </Link>
      {!hasTranslation && open && (
        <div
          role="status"
          className="absolute right-0 top-full mt-2 w-60 z-30 rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2.5 shadow-md text-xs leading-5 text-stone-600 dark:text-stone-300"
        >
          <p>{untranslatedNotice}</p>
          <Link
            href={fallbackHomeHref || href}
            onClick={() => setOpen(false)}
            className="mt-1 inline-block font-medium text-stone-900 dark:text-stone-100 underline underline-offset-2 hover:text-stone-600 dark:hover:text-stone-300"
          >
            {untranslatedHomeCta}
          </Link>
        </div>
      )}
    </div>
  )
}
