'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createLifeAdminClient, generateIdempotencyKey } from '@/lib/life/adminClient'
import {
  FIXTURE_ADMIN_INBOX,
  FIXTURE_ADMIN_MOMENTS,
  FIXTURE_GALLERY_ITEMS,
  FIXTURE_IMPORT_BATCH
} from '@/lib/life/fixtureData'
import { applyCameraClockOffset, formatMinorCurrency } from '@/lib/life/grouping'
import type {
  AdminGalleryItem,
  AdminImportBatch,
  AdminInboxGroupKind,
  AdminInboxItem,
  AdminMoment
} from '@/lib/life/types'
import PublishPreview from './PublishPreview'

type ManageTab = 'inbox' | 'all' | 'trips' | 'publish'

const INBOX_GROUP_LABELS: Record<AdminInboxGroupKind, string> = {
  missing_date: '缺日期',
  possible_duplicate: '疑似重复',
  amount_conflict: '金额冲突',
  unlinked_place: '未归店',
  photo_failed: '照片失败'
}

const INBOX_GROUPS: AdminInboxGroupKind[] = [
  'missing_date',
  'possible_duplicate',
  'amount_conflict',
  'unlinked_place',
  'photo_failed'
]

export default function ManageWorkspaceClient() {
  const adminClient = useMemo(() => createLifeAdminClient(), [])
  const [activeTab, setActiveTab] = useState<ManageTab>('inbox')
  const [selectedGroup, setSelectedGroup] = useState<AdminInboxGroupKind | 'all'>('all')

  const [inboxItems, setInboxItems] = useState<AdminInboxItem[]>(() =>
    adminClient.isConfigured ? [] : FIXTURE_ADMIN_INBOX
  )
  const [moments, setMoments] = useState<AdminMoment[]>(() =>
    adminClient.isConfigured ? [] : FIXTURE_ADMIN_MOMENTS
  )
  const [galleryItems, setGalleryItems] = useState<AdminGalleryItem[]>(() =>
    adminClient.isConfigured ? [] : FIXTURE_GALLERY_ITEMS
  )
  const [importBatch, setImportBatch] = useState<AdminImportBatch | null>(() =>
    adminClient.isConfigured ? null : FIXTURE_IMPORT_BATCH
  )
  const [usingFixtureFallback, setUsingFixtureFallback] = useState(!adminClient.isConfigured)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  // Camera clock calibration inputs (e.g. A7M3 / GR IIIx)
  const [cameraModel, setCameraModel] = useState('Sony ILCE-7M3')
  const [offsetSeconds, setOffsetSeconds] = useState(-120)
  const [sampleRawTime, setSampleRawTime] = useState('2026-01-01T12:12:00Z')
  const [gapMinutes, setGapMinutes] = useState(90)
  const [distanceKm, setDistanceKm] = useState(2)

  // Field edits for inbox resolution
  const [inboxDateEdits, setInboxDateEdits] = useState<Record<string, string>>({})
  const [inboxAmountEdits, setInboxAmountEdits] = useState<Record<string, number>>({})
  const [inboxPlaceEdits, setInboxPlaceEdits] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!adminClient.isConfigured) {
      return undefined
    }

    let active = true
    Promise.all([
      adminClient.listInbox().catch(() => null),
      adminClient.listMoments().catch(() => null),
      adminClient.listGalleryCatalog().catch(() => null)
    ]).then(([inbox, list, gallery]) => {
      if (!active) return
      if (!inbox && !list) {
        setUsingFixtureFallback(true)
        setInboxItems(FIXTURE_ADMIN_INBOX)
        setMoments(FIXTURE_ADMIN_MOMENTS)
        setGalleryItems(FIXTURE_GALLERY_ITEMS)
        setImportBatch(FIXTURE_IMPORT_BATCH)
        setStatusNotice('暂未连接到作者后端会话（401/网络不可达），当前展示本地演示夹具以便核对界面。')
        return
      }
      setInboxItems(inbox || [])
      setMoments(list || [])
      setGalleryItems(gallery || [])
    })
    return () => {
      active = false
    }
  }, [adminClient])

  const pendingInbox = inboxItems.filter(item => item.state === 'pending')
  const filteredInbox =
    selectedGroup === 'all'
      ? pendingInbox
      : pendingInbox.filter(item => item.group === selectedGroup)

  const calibratedPreview = applyCameraClockOffset(sampleRawTime, offsetSeconds)

  async function handleResolveInbox(item: AdminInboxItem, action: 'confirm' | 'dismiss' | 'retry_asset') {
    const patch: Record<string, unknown> = {}
    if (inboxDateEdits[item.id]) patch.localDay = inboxDateEdits[item.id]
    if (inboxAmountEdits[item.id] !== undefined) patch.totalMinor = inboxAmountEdits[item.id]
    if (inboxPlaceEdits[item.id]) patch.placeId = inboxPlaceEdits[item.id]

    if (usingFixtureFallback) {
      setInboxItems(prev => prev.map(i => (i.id === item.id ? { ...i, state: 'resolved' } : i)))
      setStatusNotice(`已在演示模式处理「${INBOX_GROUP_LABELS[item.group]}」条目（${item.itemKey}）。`)
      return
    }

    try {
      await adminClient.resolveInboxItem(
        item.inboxId,
        { itemKey: item.itemKey, patch, action },
        item.version,
        generateIdempotencyKey('resolve')
      )
      setInboxItems(prev => prev.map(i => (i.id === item.id ? { ...i, state: 'resolved' } : i)))
      setStatusNotice(`已处理待核对条目 ${item.itemKey}。`)
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : '处理失败')
    }
  }

  async function handleImportGallery(galleryId: string) {
    if (usingFixtureFallback) {
      setStatusNotice(`演示模式：已登记导入 Gallery 公开作品 ${galleryId}（注意：撤回本站副本不会删除 Gallery 原作）。`)
      return
    }
    try {
      const res = await adminClient.importFromGallery(galleryId, generateIdempotencyKey('gallery'))
      setStatusNotice(`已导入 Gallery 作品为独立资产 ${res.assetId}。原作品仍在 Gallery 可见。`)
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : '导入 Gallery 作品失败')
    }
  }

  return (
    <div className="space-y-6">
      {usingFixtureFallback && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          当前未配置或未登录 <code>NEXT_PUBLIC_ATRIUM_LIFE_ORIGIN</code>，界面使用合成夹具展示完整交互流程；接入后端作者会话后所有操作均实时提交至 Atrium。
        </div>
      )}

      {statusNotice && (
        <div
          role="status"
          className="rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
        >
          {statusNotice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3 dark:border-stone-800">
        <div role="tablist" aria-label="管理工作台视图" className="flex flex-wrap gap-2 text-xs">
          {(
            [
              { key: 'inbox', label: `待核对 (${pendingInbox.length})` },
              { key: 'all', label: `全部记录 (${moments.length})` },
              { key: 'trips', label: '行程编排与导入' },
              { key: 'publish', label: '公开预览与撤回' }
            ] as const
          ).map(tab => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-full px-3.5 py-1.5 ${
                activeTab === tab.key
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'border border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          href="/life/new"
          prefetch={false}
          className="rounded bg-stone-900 px-3 py-1.5 text-xs text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900"
        >
          + 新建记录
        </Link>
      </div>

      {/* Tab 1: 待核对 (default) */}
      {activeTab === 'inbox' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => setSelectedGroup('all')}
              className={`rounded px-2.5 py-1 ${
                selectedGroup === 'all'
                  ? 'bg-stone-800 text-white dark:bg-stone-200 dark:text-stone-900'
                  : 'border border-stone-300 text-stone-600 dark:border-stone-700 dark:text-stone-300'
              }`}
            >
              全部待核对 ({pendingInbox.length})
            </button>
            {INBOX_GROUPS.map(group => {
              const count = pendingInbox.filter(i => i.group === group).length
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedGroup(group)}
                  className={`rounded px-2.5 py-1 ${
                    selectedGroup === group
                      ? 'bg-stone-800 text-white dark:bg-stone-200 dark:text-stone-900'
                      : 'border border-stone-300 text-stone-600 dark:border-stone-700 dark:text-stone-300'
                  }`}
                >
                  {INBOX_GROUP_LABELS[group]} ({count})
                </button>
              )
            })}
          </div>

          {filteredInbox.length === 0 ? (
            <p className="rounded border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
              当前分组下没有待核对项。
            </p>
          ) : (
            <div className="space-y-4">
              {filteredInbox.map(item => (
                <article
                  key={item.id}
                  className="grid grid-cols-1 gap-4 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-2 dark:border-stone-800 dark:bg-stone-900/50"
                >
                  {/* Left: Raw sentence / receipt */}
                  <div className="space-y-2 border-b border-stone-100 pb-3 md:border-b-0 md:border-r md:pb-0 md:pr-4 dark:border-stone-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                        {INBOX_GROUP_LABELS[item.group]}
                      </span>
                      <span className="text-stone-400">v{item.version} · {item.tz}</span>
                    </div>
                    <p className="text-sm text-stone-800 dark:text-stone-200">{item.rawText}</p>
                    {item.errorMessage && (
                      <p className="text-xs text-red-600 dark:text-red-400">错误：{item.errorMessage}</p>
                    )}
                  </div>

                  {/* Right: Structured resolution fields */}
                  <div className="space-y-3 text-xs">
                    {item.group === 'missing_date' && (
                      <label className="block">
                        <span className="text-stone-500">补全发生日期</span>
                        <input
                          type="date"
                          value={inboxDateEdits[item.id] || ''}
                          onChange={e =>
                            setInboxDateEdits(prev => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="mt-1 w-full rounded border border-stone-300 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-950"
                        />
                      </label>
                    )}

                    {item.group === 'amount_conflict' && item.amountConflictOptions && (
                      <div className="space-y-1.5">
                        <p className="text-stone-500">金额来源冲突，请选择实际金额：</p>
                        <div className="flex flex-wrap gap-2">
                          {item.amountConflictOptions.map(opt => {
                            const selected = inboxAmountEdits[item.id] === opt.totalMinor
                            return (
                              <button
                                key={`${item.id}-${opt.label}`}
                                type="button"
                                onClick={() =>
                                  setInboxAmountEdits(prev => ({
                                    ...prev,
                                    [item.id]: opt.totalMinor
                                  }))
                                }
                                className={`rounded border px-2.5 py-1 ${
                                  selected
                                    ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                                    : 'border-stone-300 dark:border-stone-700'
                                }`}
                              >
                                {opt.label}：{formatMinorCurrency(opt.totalMinor, opt.currency)}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {item.group === 'unlinked_place' && item.candidatePlaces && (
                      <label className="block">
                        <span className="text-stone-500">选择归属分店（不自动合并同名店）</span>
                        <select
                          value={inboxPlaceEdits[item.id] || ''}
                          onChange={e =>
                            setInboxPlaceEdits(prev => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="mt-1 w-full rounded border border-stone-300 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-950"
                        >
                          <option value="">暂不归店</option>
                          {item.candidatePlaces.map(place => (
                            <option key={place.id} value={place.id}>
                              {place.name}
                              {place.branch ? `（${place.branch}）` : ''} · {place.city}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    {item.group === 'possible_duplicate' && item.duplicateOfMomentId && (
                      <p className="text-stone-600 dark:text-stone-300">
                        疑似与已有记录 <code>{item.duplicateOfMomentId}</code> 重复。如为两次真实消费可保留为独立记录。
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      {item.group === 'photo_failed' ? (
                        <button
                          type="button"
                          onClick={() => handleResolveInbox(item, 'retry_asset')}
                          className="rounded bg-stone-900 px-3 py-1.5 text-white dark:bg-stone-100 dark:text-stone-900"
                        >
                          单张重试处理
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleResolveInbox(item, 'confirm')}
                          className="rounded bg-stone-900 px-3 py-1.5 text-white dark:bg-stone-100 dark:text-stone-900"
                        >
                          确认保存修改
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleResolveInbox(item, 'dismiss')}
                        className="rounded border border-stone-300 px-3 py-1.5 text-stone-600 dark:border-stone-700 dark:text-stone-300"
                      >
                        忽略此项
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: 全部记录 */}
      {activeTab === 'all' && (
        <div className="space-y-3">
          {moments.length === 0 ? (
            <p className="rounded border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
              工作区暂无记录。
            </p>
          ) : (
            moments.map(moment => (
              <div
                key={moment.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-stone-200 bg-white p-4 text-xs dark:border-stone-800 dark:bg-stone-900/50"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-stone-900 dark:text-stone-100">
                      {moment.localDay}
                    </span>
                    <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {moment.kind}
                    </span>
                    <span className="text-stone-500">v{moment.version}</span>
                    {moment.hasUnpublishedChanges && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                        有未发布修改
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-stone-700 dark:text-stone-200">{moment.body}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/life/edit/${encodeURIComponent(moment.id)}`}
                    prefetch={false}
                    className="rounded border border-stone-300 px-2.5 py-1 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200"
                  >
                    编辑
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveTab('publish')}
                    className="rounded border border-stone-300 px-2.5 py-1 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200"
                  >
                    发布预览
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: 行程编排、Gallery 作品选择器与照片导入/相机时差校准 */}
      {activeTab === 'trips' && (
        <div className="space-y-6">
          <section className="rounded-lg border border-stone-200 p-4 dark:border-stone-800">
            <h3 className="text-sm font-medium text-stone-900 dark:text-stone-100">
              Gallery 已公开作品选择器
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              从 Gallery 公开清单导入独立派生图副本。原作品仍在 Gallery 可见，撤回本站记录不会删除上游 Gallery 作品。
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {galleryItems.map(item => (
                <div
                  key={item.galleryId}
                  className="flex items-center justify-between rounded border border-stone-200 p-3 text-xs dark:border-stone-700"
                >
                  <div>
                    <strong className="font-medium text-stone-900 dark:text-stone-100">
                      {item.title}
                    </strong>
                    <p className="text-stone-500">{item.galleryId}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!item.available}
                    onClick={() => handleImportGallery(item.galleryId)}
                    className="rounded bg-stone-900 px-2.5 py-1 text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
                  >
                    导入副本
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-stone-200 p-4 dark:border-stone-800">
            <h3 className="text-sm font-medium text-stone-900 dark:text-stone-100">
              照片批量导入与相机时钟校准
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              支持为不同机身（如 Sony ILCE-7M3、RICOH GR IIIx）分别设置时差偏移；重新聚类不会覆盖已手工锁定的字段。
            </p>

            <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-4">
              <label className="block">
                <span className="text-stone-500">相机型号</span>
                <input
                  type="text"
                  value={cameraModel}
                  onChange={e => setCameraModel(e.target.value)}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-950"
                />
              </label>
              <label className="block">
                <span className="text-stone-500">时差偏移（秒）</span>
                <input
                  type="number"
                  value={offsetSeconds}
                  onChange={e => setOffsetSeconds(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-950"
                />
              </label>
              <label className="block">
                <span className="text-stone-500">聚类时间间隔（分钟）</span>
                <input
                  type="number"
                  min="5"
                  value={gapMinutes}
                  onChange={e => setGapMinutes(Number(e.target.value) || 90)}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-950"
                />
              </label>
              <label className="block">
                <span className="text-stone-500">聚类距离阈值（公里）</span>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  value={distanceKm}
                  onChange={e => setDistanceKm(Number(e.target.value) || 2)}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-950"
                />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-stone-600 dark:text-stone-300">
              <label className="flex items-center gap-2">
                <span>基准样张 EXIF 时间：</span>
                <input
                  type="text"
                  value={sampleRawTime}
                  onChange={e => setSampleRawTime(e.target.value)}
                  className="rounded border border-stone-300 bg-white px-2 py-1 dark:border-stone-700 dark:bg-stone-950"
                />
              </label>
              <span>校准后 UTC：{calibratedPreview || '格式无效'}</span>
            </div>

            {importBatch && importBatch.candidates.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-medium text-stone-700 dark:text-stone-300">
                  导入候选批次：{importBatch.id}（状态：{importBatch.status}）
                </p>
                {importBatch.candidates.map(cand => (
                  <div
                    key={cand.candidateKey}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-stone-200 p-3 text-xs dark:border-stone-700"
                  >
                    <div>
                      <strong className="font-medium text-stone-900 dark:text-stone-100">
                        {cand.localDay} · {cand.suggestedTitle}
                      </strong>
                      <p className="text-stone-500">
                        {cand.cameraModel || '未知机型'} · {cand.photoCount} 张 · 锁定字段：
                        {cand.lockedFields.join('、') || '无'}
                      </p>
                      {cand.warning && (
                        <p className="text-amber-700 dark:text-amber-300">{cand.warning}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setStatusNotice(
                          `已确认导入候选 ${cand.candidateKey} 为私密草稿（不会自动发布，重复确认幂等去重）。`
                        )
                      }
                      className="rounded bg-stone-900 px-3 py-1 text-white dark:bg-stone-100 dark:text-stone-900"
                    >
                      确认写入草稿
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 4: 公开预览 */}
      {activeTab === 'publish' && (
        <PublishPreview
          drafts={moments}
          onRequestServerPreview={
            usingFixtureFallback ? undefined : entities => adminClient.previewPublish(entities)
          }
          onPublish={async entities => {
            if (usingFixtureFallback) {
              setStatusNotice(`演示模式：已模拟提交发布 ${entities.length} 条记录。`)
              return
            }
            await adminClient.publishEntities(entities, generateIdempotencyKey('publish'))
          }}
          onWithdraw={async entities => {
            if (usingFixtureFallback) {
              setStatusNotice(`演示模式：已模拟撤回 ${entities.length} 条记录。`)
              return
            }
            await adminClient.withdrawEntities(entities, generateIdempotencyKey('withdraw'))
          }}
        />
      )}
    </div>
  )
}
