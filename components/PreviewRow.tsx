'use client'

import Image from 'next/image'
import { observeCover } from './previewCover'
import Link from 'next/link'
import { useEffect, useRef, useState, useId, type ReactNode } from 'react'

interface Props {
  hasSummary: boolean
  pageId: string
  href: string
  title: string
  date: string
  showYear?: boolean
  label: string
  children: ReactNode
}

export default function PreviewRow({ hasSummary, pageId, href, title, date, showYear, label, children }: Props) {
  const id = useId()
  const row = useRef<HTMLLIElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [side, setSide] = useState<'above' | 'below' | null>(null)

  const [cover, setCover] = useState<string>()

  const canPreview = hasSummary || !!cover
  const visible = canPreview && !!side
  const timestamp = <time dateTime={date}>{(showYear ? date : date.slice(5)).replaceAll('-', '/')}</time>

  useEffect(() => {
    if (!row.current) return undefined
    return observeCover(row.current, pageId, setCover)
  }, [pageId])

  function close() {
    clearTimeout(timer.current)
    setSide(null)
  }

  function open() {
    clearTimeout(timer.current)
    const rect = row.current?.getBoundingClientRect()
    if (!rect) return
    const headerBottom = document.querySelector('.sticky-nav')?.getBoundingClientRect().bottom ?? 0
    setSide(rect.top - headerBottom > window.innerHeight - rect.bottom ? 'above' : 'below')
  }

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!side) return undefined
    const outside = (event: PointerEvent) => {
      if (!row.current?.contains(event.target as Node)) close()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', close)
    }
  }, [side])

  return (
    <li ref={row} className="archive-row"
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') timer.current = setTimeout(open, 280)
      }}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse') close()
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
    >
      <Link href={href} prefetch={false} aria-describedby={visible ? id : undefined}
        onFocus={event => { if (event.target.matches(':focus-visible')) open() }}
        onClick={close}>
        {title}
      </Link>
      {canPreview ? (
        <button type="button" aria-label={label} aria-expanded={visible} aria-controls={id}
          onClick={() => visible ? close() : open()}>
          {timestamp}
        </button>
      ) : timestamp}
      <div hidden={!visible} id={id} className="archive-popover" data-side={side}>
        <div className="archive-paper">
          {cover && (
            <Image
              unoptimized
              loading="eager"
              src={cover}
              width={640}
              height={336}
              alt=""
              className="archive-cover"
              onError={() => setCover(undefined)}
            />
          )}
          <div className="archive-copy">{children}</div>
        </div>
      </div>
    </li>
  )
}
