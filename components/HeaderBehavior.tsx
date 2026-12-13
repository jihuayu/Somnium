'use client'

import { useEffect, useLayoutEffect } from 'react'

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

interface HeaderBehaviorProps {
  useSticky: boolean
  fullWidth?: boolean
  htmlLang?: string
}

// Kept within this document so a reload or a new tab never replays a transition.
let previousMaxWidth = 0

export default function HeaderBehavior({ useSticky, fullWidth = false, htmlLang }: HeaderBehaviorProps) {
  useIsoLayoutEffect(() => {
    if (htmlLang && document.documentElement.lang !== htmlLang) {
      document.documentElement.lang = htmlLang
    }
  }, [htmlLang])

  useIsoLayoutEffect(() => {
    const navEl = document.getElementById('sticky-nav')
    const shell = navEl?.closest<HTMLElement>('.wrapper')
    if (!navEl || !shell) return undefined

    const limit = parseFloat(getComputedStyle(navEl).maxWidth)
    const available = shell.clientWidth
    const from = Math.min(previousMaxWidth, available)
    previousMaxWidth = limit
    if (!from || from === Math.min(limit, available) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    // Measure before animating. Untranslated articles can retain their own language's width.
    const columns = Array.from(shell.querySelectorAll<HTMLElement>('.reading-column'), column => ({
      column,
      to: Math.min(parseFloat(getComputedStyle(column).maxWidth), available)
    }))
    const animations = columns.map(({ column, to }) => column.animate(
      [{ maxWidth: from + 'px' }, { maxWidth: to + 'px' }],
      { duration: 300, easing: 'ease-out' }
    ))
    return () => {
      if (animations[0]?.playState === 'running') {
        // A second navigation can interrupt the first one mid-flight.
        previousMaxWidth = navEl.getBoundingClientRect().width || limit
      }
      animations.forEach(animation => animation.cancel())
    }
  }, [fullWidth, htmlLang])

  useIsoLayoutEffect(() => {
    const navEl = document.getElementById('sticky-nav')
    const sentinelEl = document.getElementById('header-sentinel')
    if (!useSticky || !navEl || !sentinelEl) return undefined

    let collapseRaf: number | null = null
    const observer = new window.IntersectionObserver(([entry]) => {
      if (collapseRaf !== null) {
        window.cancelAnimationFrame(collapseRaf)
      }

      collapseRaf = window.requestAnimationFrame(() => {
        const sentinelBottom = entry?.boundingClientRect?.bottom ?? 0
        const shouldCollapse = sentinelBottom <= 0 && window.scrollY > 0 && !entry.isIntersecting
        // Preserve the space occupied by the expanded header, including a
        // second navigation row on narrow screens, when it sticks.
        if (shouldCollapse && !navEl.classList.contains('sticky-nav-full')) {
          const expanded = navEl.offsetHeight
          navEl.classList.add('sticky-nav-full')
          navEl.style.setProperty('--collapsed-space', (expanded - navEl.offsetHeight) + 'px')
        } else if (!shouldCollapse) {
          navEl.classList.remove('sticky-nav-full')
          navEl.style.removeProperty('--collapsed-space')
        }
        collapseRaf = null
      })
    })

    const handleNavClick = (event: MouseEvent) => {
      const target = event.target as EventTarget | null
      if (!target) return
      if (target !== navEl) return
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    observer.observe(sentinelEl)
    navEl.addEventListener('click', handleNavClick)

    return () => {
      if (collapseRaf !== null) {
        window.cancelAnimationFrame(collapseRaf)
      }
      navEl.classList.remove('sticky-nav-full')
      navEl.style.removeProperty('--collapsed-space')
      observer.disconnect()
      navEl.removeEventListener('click', handleNavClick)
    }
  }, [useSticky])

  return null
}
