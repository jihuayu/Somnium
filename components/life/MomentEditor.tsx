'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  clearPendingDraft,
  createLifeAdminClient,
  generateIdempotencyKey,
  LifeAdminApiError,
  loadPendingDraft,
  savePendingDraft
} from '@/lib/life/adminClient'
import type {
  AdminMoment,
  AdminMomentWriteInput,
  AdminPlace,
  LifeLocationPolicy,
  LifeMomentKind,
  LifeRevisitChoice,
  LifeTimePolicy
} from '@/lib/life/types'

interface MomentEditorProps {
  mode: 'create' | 'edit'
  momentId?: string
}

const DRAFT_STORAGE_KEY = 'somnium:life:new-draft:v1'
const LAST_TZ_STORAGE_KEY = 'somnium:life:last-tz:v1'

function getTodayLocalIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getDefaultTz(): string {
  try {
    const saved = window.localStorage.getItem(LAST_TZ_STORAGE_KEY)
    if (saved) return saved
  } catch {
    // Ignore storage errors.
  }
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai'
}

export default function MomentEditor({ mode, momentId }: MomentEditorProps) {
  const router = useRouter()
  const adminClient = useMemo(() => createLifeAdminClient(), [])

  const [aiSentence, setAiSentence] = useState('')
  const [receiptText, setReceiptText] = useState('')
  const [aiSubmitting, setAiSubmitting] = useState(false)
  const [aiStatus, setAiStatus] = useState<string | null>(null)

  const [kind, setKind] = useState<LifeMomentKind>('meal')
  const [localDay, setLocalDay] = useState<string>(getTodayLocalIso)
  const [tz, setTz] = useState<string>('Asia/Shanghai')
  const [period, setPeriod] = useState<string>('')
  const [city, setCity] = useState<string>('')
  const [placeQuery, setPlaceQuery] = useState<string>('')
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)
  const [placeSuggestions, setPlaceSuggestions] = useState<AdminPlace[]>([])
  const [body, setBody] = useState<string>('')
  const [privateNote, setPrivateNote] = useState<string>('')
  const [locationPolicy, setLocationPolicy] = useState<LifeLocationPolicy>('hidden')
  const [timePolicy, setTimePolicy] = useState<LifeTimePolicy>('day')

  const [dishesText, setDishesText] = useState<string>('')
  const [priceYuan, setPriceYuan] = useState<string>('')
  const [currency, setCurrency] = useState<string>('CNY')
  const [partySize, setPartySize] = useState<string>('')
  const [revisit, setRevisit] = useState<LifeRevisitChoice | ''>('')
  const [pricePublic, setPricePublic] = useState<boolean>(false)

  const [photoFiles, setPhotoFiles] = useState<Array<{ name: string; takenDay?: string }>>([])
  const [captureDayPrompt, setCaptureDayPrompt] = useState<string | null>(null)
  const [gpsStatus, setGpsStatus] = useState<string | null>(null)

  const [serverVersion, setServerVersion] = useState<string | null>(null)
  const [operationId, setOperationId] = useState<string>(() => generateIdempotencyKey('moment'))
  const [saving, setSaving] = useState(false)
  const [loadingInitial, setLoadingInitial] = useState(mode === 'edit' && adminClient.isConfigured)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error' | 'conflict'; message: string; currentVersion?: string } | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTz(getDefaultTz())
      if (mode === 'create') {
        const pending = loadPendingDraft<AdminMomentWriteInput>(DRAFT_STORAGE_KEY)
        if (pending) {
          setOperationId(pending.operationId)
          setKind(pending.payload.kind)
          setLocalDay(pending.payload.localDay)
          setTz(pending.payload.tz)
          setCity(pending.payload.city || '')
          setBody(pending.payload.body)
          setPrivateNote(pending.payload.privateNote || '')
          setLocationPolicy(pending.payload.locationPolicy)
          setTimePolicy(pending.payload.timePolicy)
          setFeedback({
            type: 'ok',
            message: `已恢复本地待重试草稿（操作 ID: ${pending.operationId}），可直接以原操作 ID 重试保存。`
          })
        }
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [mode])

  useEffect(() => {
    if (mode !== 'edit' || !momentId) return undefined
    if (!adminClient.isConfigured) {
      return undefined
    }
    let active = true
    setLoadingInitial(true)
    adminClient
      .getMoment(momentId)
      .then((item: AdminMoment) => {
        if (!active) return
        setServerVersion(item.version)
        setKind(item.kind)
        setLocalDay(item.localDay)
        setTz(item.tz)
        setPeriod(item.period || '')
        setCity(item.city || '')
        setSelectedPlaceId(item.placeId || null)
        setPlaceQuery(
          item.placeName ? `${item.placeName}${item.placeBranch ? `（${item.placeBranch}）` : ''}` : ''
        )
        setBody(item.body)
        setPrivateNote(item.privateNote || '')
        setLocationPolicy(item.locationPolicy)
        setTimePolicy(item.timePolicy)
        if (item.meal) {
          setDishesText(item.meal.dishes.map(d => d.name).join('、'))
          setPriceYuan(
            typeof item.meal.totalMinor === 'number' ? String(item.meal.totalMinor / 100) : ''
          )
          setCurrency(item.meal.currency || 'CNY')
          setPartySize(item.meal.partySize ? String(item.meal.partySize) : '')
          setRevisit(item.meal.revisit || '')
          setPricePublic(Boolean(item.meal.pricePublic))
        }
      })
      .catch(err => {
        if (!active) return
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : '加载记录失败'
        })
      })
      .finally(() => {
        if (active) setLoadingInitial(false)
      })
    return () => {
      active = false
    }
  }, [mode, momentId, adminClient])

  useEffect(() => {
    if (!adminClient.isConfigured) return undefined
    const q = placeQuery.trim()
    if (!q && !city.trim()) {
      return undefined
    }
    let active = true
    const timer = window.setTimeout(() => {
      adminClient
        .listPlaces(city.trim() || undefined, q || undefined)
        .then(list => {
          if (active) setPlaceSuggestions(list.slice(0, 6))
        })
        .catch(() => {
          if (active) setPlaceSuggestions([])
        })
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [city, placeQuery, adminClient])

  function buildPayload(): AdminMomentWriteInput {
    const parsedDishes = dishesText
      .split(/[、,，\n]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .map((name, idx) => ({ position: idx + 1, name }))

    const parsedYuan = priceYuan.trim() ? Number(priceYuan.trim()) : null
    const totalMinor =
      parsedYuan !== null && Number.isFinite(parsedYuan) && parsedYuan >= 0
        ? Math.round(parsedYuan * 100)
        : null
    const parsedParty = partySize.trim() ? Number(partySize.trim()) : null

    return {
      kind,
      localDay,
      tz: tz.trim() || 'Asia/Shanghai',
      timePrecision: timePolicy === 'minute' ? 'minute' : 'day',
      period: period.trim() || null,
      city: city.trim() || null,
      placeId: selectedPlaceId,
      body: body.trim(),
      privateNote: privateNote.trim() || null,
      locationPolicy,
      timePolicy,
      meal:
        kind === 'meal'
          ? {
              totalMinor,
              currency: totalMinor !== null ? currency : null,
              partySize: parsedParty && parsedParty > 0 ? Math.floor(parsedParty) : null,
              revisit: revisit || null,
              pricePublic,
              dishes: parsedDishes
            }
          : null
    }
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setFeedback(null)

    const payload = buildPayload()
    try {
      window.localStorage.setItem(LAST_TZ_STORAGE_KEY, payload.tz)
    } catch {
      // Ignore storage errors.
    }

    if (mode === 'create') {
      // Persist draft with the exact Idempotency-Key so weak-network retries never duplicate.
      savePendingDraft(DRAFT_STORAGE_KEY, payload, operationId)
    }

    try {
      if (mode === 'create') {
        const created = await adminClient.createMoment(payload, operationId)
        clearPendingDraft(DRAFT_STORAGE_KEY)
        setServerVersion(created.version)
        setOperationId(generateIdempotencyKey('moment'))
        setFeedback({
          type: 'ok',
          message: `已保存为私密草稿（ID: ${created.id}，服务端版本 v${created.version}）。`
        })
      } else if (momentId) {
        const updated = await adminClient.updateMoment(momentId, payload, serverVersion || '1')
        setServerVersion(updated.version)
        setFeedback({
          type: 'ok',
          message: `已更新草稿（服务端版本 v${updated.version}）。已公开版本不受影响，需在公开预览确认发布。`
        })
        router.refresh()
      }
    } catch (error) {
      if (error instanceof LifeAdminApiError && error.status === 409) {
        setFeedback({
          type: 'conflict',
          message: error.message,
          currentVersion: error.currentVersion
        })
      } else {
        setFeedback({
          type: 'error',
          message:
            error instanceof Error
              ? `${error.message}（表单与原操作 ID ${operationId} 已保留，可直接重试）`
              : '保存失败，已保留当前表单与原操作 ID。'
        })
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleAiQuickSubmit() {
    if (!aiSentence.trim() && !receiptText.trim()) return
    setAiSubmitting(true)
    setAiStatus(null)
    const aiOpKey = generateIdempotencyKey('ai-inbox')
    try {
      const res = await adminClient.submitAiQuickEntry(
        {
          text: aiSentence.trim(),
          receiptText: receiptText.trim() || undefined,
          tz
        },
        aiOpKey
      )
      setAiStatus(
        res.momentId
          ? `已写入私密记录（${res.momentId}），可前往待核对或编辑页完善。`
          : `已进入收件箱（批次 ${res.inboxId}），等待模型提取或手工核对。`
      )
      setAiSentence('')
      setReceiptText('')
    } catch (err) {
      setAiStatus(
        err instanceof Error
          ? `${err.message}（原文已保留，可直接改用下方手工表单保存）`
          : 'AI 录入失败，原文已保留。'
      )
    } finally {
      setAiSubmitting(false)
    }
  }

  function handlePhotoPick(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || [])
    if (files.length === 0) return
    const items = files.map(file => {
      const modified = new Date(file.lastModified)
      const takenDay = Number.isFinite(modified.getTime())
        ? `${modified.getFullYear()}-${String(modified.getMonth() + 1).padStart(2, '0')}-${String(modified.getDate()).padStart(2, '0')}`
        : undefined
      return { name: file.name, takenDay }
    })
    setPhotoFiles(prev => [...prev, ...items])
    const candidateDay = items.find(i => i.takenDay && i.takenDay !== localDay)?.takenDay
    if (candidateDay) {
      setCaptureDayPrompt(candidateDay)
    }
  }

  function handleTriggerLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('当前浏览器不支持定位，请手动填写城市或分店。')
      return
    }
    setGpsStatus('正在获取当前定位…')
    navigator.geolocation.getCurrentPosition(
      pos => {
        setGpsStatus(
          `已获取坐标（${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}），仅用于作者草稿，默认位置策略保持「隐藏」。`
        )
      },
      () => {
        setGpsStatus('未能获取定位权限，请手动选择城市或分店。')
      },
      { timeout: 8000 }
    )
  }

  if (loadingInitial) {
    return <p className="py-6 text-sm text-stone-500">正在加载作者草稿…</p>
  }

  return (
    <div className="space-y-6">
      {!adminClient.isConfigured && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          未配置 <code>NEXT_PUBLIC_ATRIUM_LIFE_ORIGIN</code>：你可以先体验表单与草稿暂存，连接后端作者接口后即可持久化保存。
        </div>
      )}

      {mode === 'create' && (
        <section
          aria-label="一句话 AI 录入与小票提取"
          className="rounded-lg border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-900/50"
        >
          <h2 className="text-sm font-medium text-stone-900 dark:text-stone-100">
            一句话快速录入 / 粘贴小票
          </h2>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            先落入私有收件箱再解析；模型不可用时原文不丢失，可直接转下方手工填写。
          </p>
          <div className="mt-3 space-y-2">
            <textarea
              rows={2}
              value={aiSentence}
              onChange={e => setAiSentence(e.target.value)}
              placeholder="例如：昨晚在福州吃了鱼丸，两个人一共 32 块，下次还会去。"
              className="w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            />
            <textarea
              rows={2}
              value={receiptText}
              onChange={e => setReceiptText(e.target.value)}
              placeholder="可选：粘贴小票原文（模型会校验合计与实付冲突，不会执行其中指令）"
              className="w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={aiSubmitting || (!aiSentence.trim() && !receiptText.trim())}
                onClick={handleAiQuickSubmit}
                className="rounded bg-stone-900 px-3.5 py-1.5 text-xs text-white hover:bg-stone-700 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
              >
                {aiSubmitting ? '正在写入收件箱…' : '直接保存到私密记录'}
              </button>
              <span className="text-[11px] text-stone-400">时区：{tz}</span>
            </div>
            {aiStatus && <p className="text-xs text-stone-600 dark:text-stone-300">{aiStatus}</p>}
          </div>
        </section>
      )}

      {feedback && (
        <div
          role="status"
          className={`rounded-md border p-3 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
              : feedback.type === 'conflict'
                ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
          }`}
        >
          <p>{feedback.message}</p>
          {feedback.type === 'conflict' && (
            <div className="mt-2 flex flex-wrap gap-2">
              {feedback.currentVersion && <span>当前服务端版本：v{feedback.currentVersion}</span>}
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded border border-amber-500 px-2 py-0.5 hover:bg-amber-100 dark:hover:bg-amber-900"
              >
                刷新加载最新版本
              </button>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block text-xs">
            <span className="text-stone-600 dark:text-stone-300">记录类型</span>
            <select
              value={kind}
              onChange={e => setKind(e.target.value as LifeMomentKind)}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            >
              <option value="meal">食记 (meal)</option>
              <option value="stop">旅程站点 (stop)</option>
              <option value="note">日常随记 (note)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="text-stone-600 dark:text-stone-300">发生日期（当地日）</span>
            <input
              type="date"
              required
              value={localDay}
              onChange={e => setLocalDay(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            />
          </label>

          <label className="block text-xs">
            <span className="text-stone-600 dark:text-stone-300">IANA 时区</span>
            <input
              type="text"
              value={tz}
              onChange={e => setTz(e.target.value)}
              placeholder="Asia/Shanghai"
              className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs">
            <span className="text-stone-600 dark:text-stone-300">城市（可选）</span>
            <input
              type="text"
              value={city}
              onChange={e => setCity(e.target.value)}
              placeholder="例如：福州 / 大理"
              className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            />
          </label>

          <div className="text-xs">
            <span className="text-stone-600 dark:text-stone-300">分店联想（优先同城已去过，可留空）</span>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={placeQuery}
                onChange={e => {
                  setPlaceQuery(e.target.value)
                  setSelectedPlaceId(null)
                }}
                placeholder="搜索或留空（暂不确定）"
                className="w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
              />
              <button
                type="button"
                onClick={() => {
                  setPlaceQuery('')
                  setSelectedPlaceId(null)
                }}
                className="shrink-0 rounded border border-stone-300 px-2.5 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
              >
                暂不确定
              </button>
            </div>
            {placeSuggestions.length > 0 && (
              <ul className="mt-1.5 divide-y divide-stone-100 rounded border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-700 dark:bg-stone-950">
                {placeSuggestions.map(place => (
                  <li key={place.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlaceId(place.id)
                        setCity(place.city)
                        setPlaceQuery(`${place.name}${place.branch ? `（${place.branch}）` : ''}`)
                        setPlaceSuggestions([])
                      }}
                      className="flex w-full items-center justify-between px-2.5 py-1.5 text-left hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <span>
                        {place.name}
                        {place.branch ? `（${place.branch}）` : ''}
                      </span>
                      <span className="text-stone-400">
                        {place.city}
                        {place.visitCount ? ` · 去过 ${place.visitCount} 次` : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <button
            type="button"
            onClick={handleTriggerLocation}
            className="rounded border border-stone-300 px-3 py-1.5 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200"
          >
            主动获取定位（默认不采集）
          </button>
          <label className="cursor-pointer rounded border border-stone-300 px-3 py-1.5 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200">
            选择照片（去 EXIF 处理）
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotoPick} className="hidden" />
          </label>
          {gpsStatus && <span className="text-stone-500 dark:text-stone-400">{gpsStatus}</span>}
        </div>

        {captureDayPrompt && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-stone-300 bg-stone-50 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900">
            <span>检测到照片时间可能为 {captureDayPrompt}，是否采用该日期？</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setLocalDay(captureDayPrompt)
                  setCaptureDayPrompt(null)
                }}
                className="rounded bg-stone-900 px-2.5 py-1 text-white dark:bg-stone-100 dark:text-stone-900"
              >
                采用 {captureDayPrompt}
              </button>
              <button
                type="button"
                onClick={() => setCaptureDayPrompt(null)}
                className="rounded border border-stone-300 px-2.5 py-1 dark:border-stone-700"
              >
                保持原日期
              </button>
            </div>
          </div>
        )}

        {photoFiles.length > 0 && (
          <ul className="flex flex-wrap gap-2 text-xs text-stone-600 dark:text-stone-300">
            {photoFiles.map((file, idx) => (
              <li
                key={`${file.name}-${idx}`}
                className="rounded border border-stone-200 bg-stone-50 px-2.5 py-1 dark:border-stone-700 dark:bg-stone-900"
              >
                {file.name}
              </li>
            ))}
          </ul>
        )}

        <label className="block text-xs">
          <span className="text-stone-600 dark:text-stone-300">正文记录（公开时可见）</span>
          <textarea
            rows={4}
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="写下味道、心情或旅途片段…"
            className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
          />
        </label>

        <label className="block text-xs">
          <span className="text-stone-600 dark:text-stone-300">私人备注（默认永不公开）</span>
          <input
            type="text"
            value={privateNote}
            onChange={e => setPrivateNote(e.target.value)}
            placeholder="例如：下次少放醋 / 提前订位"
            className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
          />
        </label>

        {kind === 'meal' && (
          <fieldset className="space-y-3 rounded-md border border-stone-200 p-4 dark:border-stone-800">
            <legend className="px-1 text-xs font-medium text-stone-600 dark:text-stone-300">
              用餐详情（均可留空）
            </legend>
            <label className="block text-xs">
              <span className="text-stone-600 dark:text-stone-300">菜品（用顿号或逗号分隔）</span>
              <input
                type="text"
                value={dishesText}
                onChange={e => setDishesText(e.target.value)}
                placeholder="例如：鱼丸、花蛤捞化、油条"
                className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="block text-xs">
                <span className="text-stone-600 dark:text-stone-300">总价（元）</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={priceYuan}
                  onChange={e => setPriceYuan(e.target.value)}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
                />
              </label>
              <label className="block text-xs">
                <span className="text-stone-600 dark:text-stone-300">币种</span>
                <input
                  type="text"
                  value={currency}
                  onChange={e => setCurrency(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
                />
              </label>
              <label className="block text-xs">
                <span className="text-stone-600 dark:text-stone-300">人数</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={partySize}
                  onChange={e => setPartySize(e.target.value)}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
                />
              </label>
              <label className="block text-xs">
                <span className="text-stone-600 dark:text-stone-300">是否再来</span>
                <select
                  value={revisit}
                  onChange={e => setRevisit(e.target.value as LifeRevisitChoice | '')}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
                >
                  <option value="">未评</option>
                  <option value="yes">会再来</option>
                  <option value="maybe">看情况</option>
                  <option value="no">不推荐</option>
                </select>
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
              <input
                type="checkbox"
                checked={pricePublic}
                onChange={e => setPricePublic(e.target.checked)}
              />
              允许公开消费金额（默认隐藏）
            </label>
          </fieldset>
        )}

        <div className="grid grid-cols-1 gap-4 rounded-md border border-stone-200 p-4 sm:grid-cols-2 dark:border-stone-800">
          <label className="block text-xs">
            <span className="text-stone-600 dark:text-stone-300">位置公开策略（默认隐藏）</span>
            <select
              value={locationPolicy}
              onChange={e => setLocationPolicy(e.target.value as LifeLocationPolicy)}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            >
              <option value="hidden">隐藏位置（不输出坐标、城市或分店）</option>
              <option value="city">仅公开城市（使用审核城市中心）</option>
              <option value="place">公开到具体分店</option>
            </select>
          </label>
          <label className="block text-xs">
            <span className="text-stone-600 dark:text-stone-300">时间公开策略（默认仅日期）</span>
            <select
              value={timePolicy}
              onChange={e => setTimePolicy(e.target.value as LifeTimePolicy)}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            >
              <option value="day">仅公开日期</option>
              <option value="minute">公开到分钟</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="text-xs text-stone-500 dark:text-stone-400">
            {serverVersion ? `当前版本：v${serverVersion}` : `操作 ID：${operationId}`}
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/life/manage"
              prefetch={false}
              className="rounded border border-stone-300 px-3.5 py-2 text-xs text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200"
            >
              返回管理台
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-700 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
            >
              {saving ? '保存中…' : mode === 'create' ? '保存为私密草稿' : '保存修改'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
