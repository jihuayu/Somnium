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

    const mobile = window.matchMedia('(max-width: 42rem)')
    let threshold = mobile.matches ? 0 : sentinelEl.offsetHeight
    const expand = () => {
      navEl.classList.remove('sticky-nav-full')
      navEl.style.removeProperty('--collapsed-space')
    }
    const syncHeader = () => {
      const compact = window.scrollY > threshold
      if (compact === navEl.classList.contains('sticky-nav-full')) return
      if (!compact) return expand()

      // Keep the document height unchanged, including the top gap removed on mobile.
      const expanded = navEl.getBoundingClientRect().height
      const gap = mobile.matches ? sentinelEl.getBoundingClientRect().height : 0
      navEl.classList.add('sticky-nav-full')
      const delta = expanded + gap - navEl.getBoundingClientRect().height
      navEl.style.setProperty('--collapsed-space', delta + 'px')
    }
    let width = window.innerWidth
    const onResize = () => {
      // Mobile browser toolbars change the viewport height while scrolling.
      if (width === window.innerWidth) return
      width = window.innerWidth
      threshold = mobile.matches ? 0 : sentinelEl.offsetHeight
      expand()
      syncHeader()
    }

    const handleNavClick = (event: MouseEvent) => {
      const target = event.target as EventTarget | null
      if (!target) return
      if (target !== navEl) return
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    syncHeader()
    window.addEventListener('scroll', syncHeader, { passive: true })
    window.addEventListener('resize', onResize)
    navEl.addEventListener('click', handleNavClick)

    return () => {
      window.removeEventListener('scroll', syncHeader)
      window.removeEventListener('resize', onResize)
      expand()
      navEl.removeEventListener('click', handleNavClick)
    }
  }, [useSticky])

  return null
}
