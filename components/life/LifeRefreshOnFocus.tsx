'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Revalidates public Life views when restored from browser back-forward cache
 * or when returning focus after tab switch so withdrawn records are hidden promptly.
 */
export default function LifeRefreshOnFocus() {
  const router = useRouter()
  const lastRefreshRef = useRef(0)

  useEffect(() => {
    const refreshIfStale = () => {
      const now = Date.now()
      if (now - lastRefreshRef.current < 15_000) return
      lastRefreshRef.current = now
      router.refresh()
    }

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        lastRefreshRef.current = Date.now()
        router.refresh()
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshIfStale()
      }
    }

    window.addEventListener('pageshow', onPageShow)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [router])

  return null
}
