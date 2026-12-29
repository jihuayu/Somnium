'use client'

import { useState } from 'react'
import { formatLocalDayZh, formatMinorCurrency } from '@/lib/life/grouping'
import type { AdminMoment, AdminPublishPreview } from '@/lib/life/types'

interface PublishPreviewProps {
  drafts: AdminMoment[]
  onPublish: (entities: Array<{ entityType: 'moment' | 'trip'; entityId: string; version: string }>) => Promise<void>
  onWithdraw: (entities: Array<{ entityType: 'moment' | 'trip'; entityId: string }>) => Promise<void>
  onRequestServerPreview?: (entities: Array<{ entityType: 'moment' | 'trip'; entityId: string; version: string }>) => Promise<AdminPublishPreview | null>
}

export default function PublishPreview({
  drafts,
  onPublish,
  onWithdraw,
  onRequestServerPreview
}: PublishPreviewProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(drafts.slice(0, 1).map(d => d.id))
  )
  const [busy, setBusy] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [serverPreview, setServerPreview] = useState<AdminPublishPreview | null>(null)

  const selectedDrafts = drafts.filter(d => selectedIds.has(d.id))
  const primaryDraft = selectedDrafts[0] || drafts[0] || null

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handlePreviewRefresh() {
    if (!onRequestServerPreview || selectedDrafts.length === 0) return
    setBusy(true)
    try {
      const result = await onRequestServerPreview(
        selectedDrafts.map(d => ({ entityType: 'moment', entityId: d.id, version: d.version }))
      )
      setServerPreview(result)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : '拉取服务端预览失败')
    } finally {
      setBusy(false)
    }
  }

  async function handlePublishSelected() {
    if (selectedDrafts.length === 0 || busy) return
    setBusy(true)
    setStatusMessage(null)
    try {
      await onPublish(
        selectedDrafts.map(d => ({ entityType: 'moment', entityId: d.id, version: d.version }))
      )
      setStatusMessage(`已提交发布 ${selectedDrafts.length} 条记录。`)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : '发布失败')
    } finally {
      setBusy(false)
    }
  }

  async function handleWithdrawSelected() {
    if (selectedDrafts.length === 0 || busy) return
    setBusy(true)
    setStatusMessage(null)
    try {
      await onWithdraw(
        selectedDrafts.map(d => ({ entityType: 'moment', entityId: d.id }))
      )
      setStatusMessage(`已提交撤回 ${selectedDrafts.length} 条记录，旧链接与媒体授权将立即失效。`)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : '撤回失败')
    } finally {
      setBusy(false)
    }
  }

  if (drafts.length === 0) {
    return (
      <p className="rounded border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500 dark:border-stone-700">
        暂无可预览的草稿记录。
      </p>
    )
  }

  const hiddenWarnings: string[] = []
  if (primaryDraft) {
    if (primaryDraft.locationPolicy === 'hidden') {
      hiddenWarnings.push('位置策略为「隐藏」：匿名读者看不到坐标、城市、分店名称或地图标记。')
    } else if (primaryDraft.locationPolicy === 'city') {
      hiddenWarnings.push('位置策略为「仅城市」：仅展示审核后的城市中心，不进入分店历史。')
    }
    if (primaryDraft.timePolicy === 'day') {
      hiddenWarnings.push('时间策略为「仅日期」：隐藏精确到分钟的时间戳。')
    }
    if (primaryDraft.meal && !primaryDraft.meal.pricePublic && primaryDraft.meal.totalMinor != null) {
      hiddenWarnings.push('消费金额默认隐藏：匿名页面不输出金额。')
    }
    if (primaryDraft.privateNote) {
      hiddenWarnings.push('包含私人备注：该字段不会进入公开快照。')
    }
    const unapprovedPhotos = primaryDraft.mediaLinks.filter(m => !m.publishAllowed).length
    if (unapprovedPhotos > 0) {
      hiddenWarnings.push(`有 ${unapprovedPhotos} 张照片未勾选允许公开，不会出现在匿名视图中。`)
    }
    hiddenWarnings.push('请人工复核正文和照片画面中是否无意透露了私密地点或门牌号。')
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-stone-200 p-4 dark:border-stone-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-stone-900 dark:text-stone-100">
            逐项勾选需要发布或撤回的记录（不会自动公开整批照片）
          </h3>
          {onRequestServerPreview && (
            <button
              type="button"
              disabled={busy || selectedDrafts.length === 0}
              onClick={handlePreviewRefresh}
              className="rounded border border-stone-300 px-2.5 py-1 text-xs text-stone-700 hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:text-stone-200"
            >
              向服务端校验投影
            </button>
          )}
        </div>

        <ul className="mt-3 space-y-2 text-xs">
          {drafts.map(draft => (
            <li
              key={draft.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded border border-stone-200 px-3 py-2 dark:border-stone-800"
            >
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedIds.has(draft.id)}
                  onChange={() => toggleSelect(draft.id)}
                />
                <span className="font-medium text-stone-900 dark:text-stone-100">
                  {draft.localDay} · {draft.body.slice(0, 36) || '(无正文)'}
                </span>
              </label>
              <span className="text-stone-500 dark:text-stone-400">
                草稿 v{draft.version}
                {draft.publishedRevision ? ` · 已公开 rev ${draft.publishedRevision}` : ' · 未公开'}
                {draft.hasUnpublishedChanges ? '（有未发布修改）' : ''}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {primaryDraft && (
        <>
          <section
            aria-label="隐藏字段与隐私提醒"
            className="rounded-lg border border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
          >
            <h4 className="font-medium">发布前隐私核对清单</h4>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              {hiddenWarnings.map(w => (
                <li key={w}>{w}</li>
              ))}
              {serverPreview?.warnings.map(w => (
                <li key={w.code}>{w.message}</li>
              ))}
            </ul>
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="rounded-lg border border-stone-200 bg-stone-50/60 p-4 text-xs dark:border-stone-800 dark:bg-stone-900/40">
              <h4 className="border-b border-stone-200 pb-2 text-sm font-medium text-stone-900 dark:border-stone-800 dark:text-stone-100">
                作者原稿（私有工作区）
              </h4>
              <dl className="mt-3 space-y-2">
                <div>
                  <dt className="text-stone-500">日期与精确时间</dt>
                  <dd className="text-stone-900 dark:text-stone-100">
                    {formatLocalDayZh(primaryDraft.localDay)} {primaryDraft.occurredAt || '(无分钟时间)'} ({primaryDraft.tz})
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">地点</dt>
                  <dd className="text-stone-900 dark:text-stone-100">
                    {primaryDraft.placeName
                      ? `${primaryDraft.placeName}${primaryDraft.placeBranch ? `（${primaryDraft.placeBranch}）` : ''}`
                      : primaryDraft.city || '未填写'}
                    {' · '}策略：{primaryDraft.locationPolicy}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">正文</dt>
                  <dd className="whitespace-pre-line text-stone-900 dark:text-stone-100">{primaryDraft.body || '—'}</dd>
                </div>
                <div>
                  <dt className="text-stone-500">私人备注</dt>
                  <dd className="text-amber-800 dark:text-amber-300">{primaryDraft.privateNote || '无'}</dd>
                </div>
                {primaryDraft.meal && (
                  <div>
                    <dt className="text-stone-500">消费金额</dt>
                    <dd className="text-stone-900 dark:text-stone-100">
                      {primaryDraft.meal.totalMinor != null
                        ? formatMinorCurrency(primaryDraft.meal.totalMinor, primaryDraft.meal.currency || 'CNY')
                        : '未填'}
                      {primaryDraft.meal.pricePublic ? '（公开）' : '（私有隐藏）'}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="rounded-lg border border-stone-300 bg-white p-4 text-xs dark:border-stone-700 dark:bg-stone-950">
              <h4 className="border-b border-stone-200 pb-2 text-sm font-medium text-stone-900 dark:border-stone-800 dark:text-stone-100">
                匿名读者可见内容（公开投影）
              </h4>
              <dl className="mt-3 space-y-2">
                <div>
                  <dt className="text-stone-500">公开日期</dt>
                  <dd className="text-stone-900 dark:text-stone-100">
                    {formatLocalDayZh(primaryDraft.localDay)}
                    {primaryDraft.timePolicy === 'minute' && primaryDraft.occurredAt
                      ? ` ${primaryDraft.occurredAt.slice(11, 16)}`
                      : '（隐藏精确时间）'}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">公开地点</dt>
                  <dd className="text-stone-900 dark:text-stone-100">
                    {primaryDraft.locationPolicy === 'hidden'
                      ? '不显示（完全隐藏）'
                      : primaryDraft.locationPolicy === 'city'
                        ? `${primaryDraft.city || '未知城市'}（城市级）`
                        : `${primaryDraft.placeName || primaryDraft.city || '未填写'}（分店级）`}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">公开正文</dt>
                  <dd className="whitespace-pre-line text-stone-900 dark:text-stone-100">{primaryDraft.body || '—'}</dd>
                </div>
                <div>
                  <dt className="text-stone-500">私人备注</dt>
                  <dd className="text-stone-400">（已剥离，不输出）</dd>
                </div>
                {primaryDraft.meal && (
                  <div>
                    <dt className="text-stone-500">公开消费</dt>
                    <dd className="text-stone-900 dark:text-stone-100">
                      {primaryDraft.meal.pricePublic && primaryDraft.meal.totalMinor != null
                        ? formatMinorCurrency(primaryDraft.meal.totalMinor, primaryDraft.meal.currency || 'CNY')
                        : '（已隐藏）'}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          </div>
        </>
      )}

      {statusMessage && (
        <p role="status" className="text-xs text-stone-700 dark:text-stone-300">
          {statusMessage}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          disabled={busy || selectedDrafts.length === 0}
          onClick={handleWithdrawSelected}
          className="rounded border border-red-300 px-3.5 py-2 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/40"
        >
          明确撤回所选 ({selectedDrafts.length})
        </button>
        <button
          type="button"
          disabled={busy || selectedDrafts.length === 0}
          onClick={handlePublishSelected}
          className="rounded bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-700 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
        >
          {busy ? '提交中…' : `确认发布所选 (${selectedDrafts.length})`}
        </button>
      </div>
    </div>
  )
}
