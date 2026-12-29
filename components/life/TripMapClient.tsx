'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  projectFallbackPoints,
  type TripMapPlaybackData,
  type TripMapPlaceMarker
} from '@/lib/life/tripMapAdapter'

interface TripMapClientProps {
  /** Places to display on the overview map (/map). */
  places?: TripMapPlaceMarker[]
  /** Optional trip identifier for on-demand playback fetch via /api/life/play/[id]. */
  tripId?: string
  /** Optional pre-shaped playback data (e.g. passed from /trip/[slug]). */
  initialPlayback?: TripMapPlaybackData | null
  activeStopId?: string | null
  onSelectStop?: (stopId: string) => void
  onSelectPlace?: (placeId: string) => void
  onManualInteract?: () => void
  onCloseMobileDrawer?: () => void
  isMobileDrawer?: boolean
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function TripMapClient({
  places = [],
  tripId,
  initialPlayback = null,
  activeStopId = null,
  onSelectStop,
  onSelectPlace,
  onManualInteract,
  onCloseMobileDrawer,
  isMobileDrawer = false
}: TripMapClientProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [playback, setPlayback] = useState<TripMapPlaybackData | null>(initialPlayback)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [retryNonce, setRetryNonce] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [webglAvailable, setWebglAvailable] = useState<boolean>(true)

  const mapboxToken = `${process.env.NEXT_PUBLIC_MAPBOX_TOKEN || ''}`.trim()
  const mapFeatureEnabled =
    `${process.env.NEXT_PUBLIC_LIFE_MAP_ENABLED || ''}`.trim().toLowerCase() === 'true'

  const mapEngineNotice = useMemo(() => {
    if (!mapFeatureEnabled) {
      return '地图引擎开关未启用（NEXT_PUBLIC_LIFE_MAP_ENABLED），当前展示轻量坐标示意图与可访问分站列表。'
    }
    if (!mapboxToken) {
      return '尚未配置 Mapbox Token（NEXT_PUBLIC_MAPBOX_TOKEN），已自动回退到可访问的分站列表。'
    }
    if (!webglAvailable) {
      return '当前浏览器不支持 WebGL，已自动回退到纯文本与分站列表。'
    }
    return '已就绪 @hyoban/trip-map 适配契约；当前使用内置无依赖回退视图，不影响阅读与站点跳转。'
  }, [mapFeatureEnabled, mapboxToken, webglAvailable])

  // Detect WebGL asynchronously and reserve cleanup hook for external map instance destroy().
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setWebglAvailable(detectWebGLSupport())
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [retryNonce])

  // On-demand trip playback fetch with AbortController (cancels stale requests on trip switch).
  useEffect(() => {
    if (!tripId || initialPlayback) return undefined
    const controller = new AbortController()
    let active = true

    const run = async () => {
      setLoading(true)
      setErrorMessage(null)
      try {
        const res = await fetch(`/api/life/play/${encodeURIComponent(tripId)}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal
        })
        if (!res.ok) {
          throw new Error(res.status === 404 ? '该旅程已撤回或不存在。' : `加载回放失败 (${res.status})`)
        }
        const json = (await res.json()) as { data?: TripMapPlaybackData }
        if (!active) return
        if (!json.data) throw new Error('回放数据格式无效。')
        setPlayback(json.data)
      } catch (err) {
        if (!active || controller.signal.aborted) return
        setErrorMessage(err instanceof Error ? err.message : '加载回放数据失败。')
      } finally {
        if (active) setLoading(false)
      }
    }

    const timer = window.setTimeout(() => {
      void run()
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [tripId, initialPlayback, retryNonce])

  const geoPoints = useMemo(() => {
    if (playback) {
      return playback.stops
        .filter(stop => stop.places.length > 0)
        .map(stop => ({
          id: stop.id,
          label: stop.places[0].name,
          lat: stop.places[0].latitude,
          lng: stop.places[0].longitude,
          dateKey: stop.dateKey,
          day: stop.day,
          href: stop.href,
          text: stop.text
        }))
    }
    return places.map(place => ({
      id: place.id,
      label: place.name,
      lat: place.latitude,
      lng: place.longitude,
      dateKey: place.months[0] || '',
      day: 0,
      href: undefined,
      text: `${place.count} 条公开记录`
    }))
  }, [playback, places])

  const projected = useMemo(() => projectFallbackPoints(geoPoints), [geoPoints])
  const currentIndex = useMemo(() => {
    if (!activeStopId) return 0
    const idx = geoPoints.findIndex(pt => pt.id === activeStopId)
    return idx >= 0 ? idx : 0
  }, [geoPoints, activeStopId])

  const stepStop = useCallback(
    (delta: number) => {
      if (geoPoints.length === 0) return
      const nextIdx = (currentIndex + delta + geoPoints.length) % geoPoints.length
      const next = geoPoints[nextIdx]
      if (!next) return
      if (playback) {
        onSelectStop?.(next.id)
      } else {
        onSelectPlace?.(next.id)
      }
    },
    [geoPoints, currentIndex, playback, onSelectStop, onSelectPlace]
  )

  // Keyboard navigation: Left/Right for prev/next stop, Esc to close mobile drawer.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }
      if (event.key === 'Escape' && isMobileDrawer && onCloseMobileDrawer) {
        event.preventDefault()
        onCloseMobileDrawer()
      } else if (event.key === 'ArrowRight') {
        stepStop(1)
      } else if (event.key === 'ArrowLeft') {
        stepStop(-1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMobileDrawer, onCloseMobileDrawer, stepStop])

  // Playback timer (disabled if disconnected hidden gap or reduced-motion prefers direct switch).
  useEffect(() => {
    if (!playing || !playback || playback.playbackDisabled || geoPoints.length <= 1) return undefined
    const intervalMs = prefersReducedMotion() ? 2200 : 1800
    const timer = window.setInterval(() => {
      stepStop(1)
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [playing, playback, geoPoints.length, stepStop])

  const currentPoint = geoPoints[currentIndex] || null

  return (
    <div
      ref={rootRef}
      data-trip-map=""
      className="relative flex flex-col rounded-lg border border-stone-200 bg-stone-50/80 p-4 dark:border-stone-800 dark:bg-stone-900/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <h3 className="text-sm font-medium text-stone-900 dark:text-stone-100">
            {playback ? `路线与站点 · ${playback.title}` : '公开地点示意图'}
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            支持方向键 ← / → 切换站点{isMobileDrawer ? '，Esc 关闭' : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {playback && !playback.playbackDisabled && geoPoints.length > 1 && (
            <button
              type="button"
              onClick={() => setPlaying(prev => !prev)}
              className="rounded border border-stone-300 bg-white px-2.5 py-1 text-xs text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
            >
              {playing ? '暂停回放' : '在地图上回放'}
            </button>
          )}
          {geoPoints.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="上一站"
                onClick={() => {
                  onManualInteract?.()
                  stepStop(-1)
                }}
                className="rounded border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                ←
              </button>
              <button
                type="button"
                aria-label="下一站"
                onClick={() => {
                  onManualInteract?.()
                  stepStop(1)
                }}
                className="rounded border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                →
              </button>
            </div>
          )}
          {isMobileDrawer && onCloseMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobileDrawer}
              className="rounded bg-stone-900 px-2.5 py-1 text-xs text-white dark:bg-stone-100 dark:text-stone-900"
            >
              关闭
            </button>
          )}
        </div>
      </div>

      {/* Reserved @hyoban/trip-map DOM slots */}
      <div data-trip-map-canvas="" className="hidden" aria-hidden="true" />
      <p data-trip-map-loading="" hidden={!loading} className="py-2 text-xs text-stone-500">
        正在加载地图与路线数据…
      </p>

      {errorMessage && (
        <section
          data-trip-map-fallback=""
          className="mb-3 rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <p data-trip-map-fallback-message="">{errorMessage}</p>
          <button
            type="button"
            data-trip-map-fallback-retry=""
            onClick={() => setRetryNonce(n => n + 1)}
            className="mt-2 rounded border border-amber-400 px-2.5 py-1 hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900"
          >
            重试
          </button>
        </section>
      )}

      {playback?.playbackDisabled && playback.playbackDisabledReason && (
        <div
          role="status"
          className="mb-3 rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-600 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-300"
        >
          {playback.playbackDisabledReason}
        </div>
      )}

      <p className="mb-3 text-[11px] text-stone-500 dark:text-stone-400">
        {mapEngineNotice}
      </p>

      {/* Accessible SVG spatial preview (only draws legs when playback is not disabled) */}
      {projected.length > 0 && (
        <div
          className="relative mb-3 overflow-hidden rounded border border-stone-200 bg-white p-2 dark:border-stone-800 dark:bg-stone-950"
          onPointerDown={() => onManualInteract?.()}
        >
          <svg
            viewBox="0 0 100 100"
            role="img"
            aria-label="公开站点空间分布示意图"
            className="h-44 w-full"
          >
            {playback && !playback.playbackDisabled && playback.legs.length > 0 &&
              playback.legs.map(leg => {
                const from = projected.find(p => p.id === leg.fromStopId)
                const to = projected.find(p => p.id === leg.toStopId)
                if (!from || !to) return null
                return (
                  <line
                    key={leg.id}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke="currentColor"
                    strokeWidth={0.9}
                    strokeDasharray={leg.inferred ? '2 2' : undefined}
                    className="text-stone-400 dark:text-stone-600"
                  />
                )
              })}
            {projected.map((pt, idx) => {
              const isSelected = currentPoint?.id === pt.id
              return (
                <g
                  key={pt.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`站点 ${idx + 1}: ${pt.label}`}
                  className="cursor-pointer outline-none"
                  onClick={() => {
                    onManualInteract?.()
                    if (playback) onSelectStop?.(pt.id)
                    else onSelectPlace?.(pt.id)
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      if (playback) onSelectStop?.(pt.id)
                      else onSelectPlace?.(pt.id)
                    }
                  }}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 3.2 : 2.1}
                    className={
                      isSelected
                        ? 'fill-stone-900 dark:fill-stone-100'
                        : 'fill-stone-500 hover:fill-stone-800 dark:fill-stone-400'
                    }
                  />
                  <text
                    x={Math.min(92, pt.x + 3.2)}
                    y={Math.max(8, pt.y + 1)}
                    fontSize={3.6}
                    className="fill-stone-700 dark:fill-stone-300"
                  >
                    {pt.label}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}

      {/* Current stop card & accessible stop list */}
      {currentPoint && (
        <div className="mb-3 rounded border border-stone-200 bg-white p-3 text-xs dark:border-stone-800 dark:bg-stone-950">
          <div className="flex items-center justify-between gap-2">
            <strong className="font-medium text-stone-900 dark:text-stone-100">
              {currentPoint.day ? `第 ${currentPoint.day} 天 · ` : ''}
              {currentPoint.label}
            </strong>
            {currentPoint.dateKey && (
              <span className="text-stone-400">{currentPoint.dateKey}</span>
            )}
          </div>
          {currentPoint.text && (
            <p className="mt-1 line-clamp-2 text-stone-600 dark:text-stone-300">{currentPoint.text}</p>
          )}
          {currentPoint.href && (
            <Link
              href={currentPoint.href}
              prefetch={false}
              className="mt-1.5 inline-block text-stone-500 underline underline-offset-2 hover:text-stone-900 dark:hover:text-stone-100"
            >
              查看单条记录 →
            </Link>
          )}
        </div>
      )}

      <section data-trip-map-panel="">
        {geoPoints.length === 0 ? (
          <p className="text-xs text-stone-500 dark:text-stone-400">暂无可公开坐标的站点。</p>
        ) : (
          <ol className="max-h-56 space-y-1 overflow-y-auto text-xs">
            {geoPoints.map((pt, idx) => {
              const isSelected = currentPoint?.id === pt.id
              return (
                <li key={pt.id}>
                  <button
                    type="button"
                    data-trip-map-place={pt.id}
                    onClick={() => {
                      onManualInteract?.()
                      if (playback) onSelectStop?.(pt.id)
                      else onSelectPlace?.(pt.id)
                    }}
                    className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                        : 'text-stone-700 hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {pt.label}
                    </span>
                    <span className="ml-2 shrink-0 opacity-75">{pt.dateKey}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      <div data-trip-map-stage="" className="hidden" aria-hidden="true" />
      <dialog data-trip-map-shortcuts="" className="hidden" aria-hidden="true" />
    </div>
  )
}
