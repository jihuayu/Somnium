'use client'

import type {
  AdminGalleryItem,
  AdminImportBatch,
  AdminInboxItem,
  AdminMoment,
  AdminMomentWriteInput,
  AdminPlace,
  AdminPublishPreview,
  AdminTrip
} from './types'

export class LifeAdminApiError extends Error {
  readonly status: number
  readonly code: string
  readonly currentVersion?: string
  readonly fields?: Record<string, string>

  constructor(
    message: string,
    {
      status,
      code = '',
      currentVersion,
      fields
    }: {
      status: number
      code?: string
      currentVersion?: string
      fields?: Record<string, string>
    }
  ) {
    super(message)
    this.name = 'LifeAdminApiError'
    this.status = status
    this.code = code
    this.currentVersion = currentVersion
    this.fields = fields
  }
}

export function getAtriumLifeAdminOrigin(
  env: Record<string, string | undefined> = { NEXT_PUBLIC_ATRIUM_LIFE_ORIGIN: process.env.NEXT_PUBLIC_ATRIUM_LIFE_ORIGIN }
): string {
  const configured = `${env.NEXT_PUBLIC_ATRIUM_LIFE_ORIGIN || ''}`.trim()
  if (!configured) return 'https://atrium.jihuayu.com'
  try {
    const parsed = new URL(configured)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return ''
    return parsed.toString().replace(/\/+$/, '')
  } catch {
    return ''
  }
}

export function generateIdempotencyKey(prefix = 'life-op'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export interface PendingDraftRecord<T = AdminMomentWriteInput> {
  operationId: string
  savedAt: string
  payload: T
}

export function savePendingDraft<T>(storageKey: string, payload: T, existingOperationId?: string): PendingDraftRecord<T> {
  const record: PendingDraftRecord<T> = {
    operationId: existingOperationId || generateIdempotencyKey('draft'),
    savedAt: new Date().toISOString(),
    payload
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(storageKey, JSON.stringify(record))
    }
  } catch {
    // Ignore storage quota / private mode failures.
  }
  return record
}

export function loadPendingDraft<T>(storageKey: string): PendingDraftRecord<T> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PendingDraftRecord<T>>
    if (!parsed || typeof parsed.operationId !== 'string' || !parsed.payload) return null
    return parsed as PendingDraftRecord<T>
  } catch {
    return null
  }
}

export function clearPendingDraft(storageKey: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(storageKey)
    }
  } catch {
    // Ignore storage errors.
  }
}

export interface LifeAdminClientOptions {
  origin?: string
  fetchImplementation?: typeof fetch
}

export function createLifeAdminClient({
  origin,
  fetchImplementation
}: LifeAdminClientOptions = {}) {
  const resolvedOrigin = (origin ?? getAtriumLifeAdminOrigin()).replace(/\/+$/, '')
  const resolvedFetch = fetchImplementation || globalThis.fetch

  function buildAdminUrl(path: string): string {
    if (!resolvedOrigin) {
      throw new LifeAdminApiError(
        '未配置 NEXT_PUBLIC_ATRIUM_LIFE_ORIGIN，无法连接 Atrium 作者接口。',
        { status: 503, code: 'admin_origin_unconfigured' }
      )
    }
    const base = resolvedOrigin.endsWith('/api/v1/life')
      ? resolvedOrigin
      : `${resolvedOrigin}/api/v1/life`
    return `${base}/admin${path}`
  }

  function momentBody(input: Partial<AdminMomentWriteInput>) {
    const { city, privateNote, ...rest } = input
    return { ...rest, cityHint: city ?? undefined, privateNote: privateNote === null ? '' : privateNote }
  }

  async function request<T>(
    path: string,
    {
      method = 'GET',
      body,
      idempotencyKey,
      ifMatchVersion,
      signal
    }: {
      method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
      body?: unknown
      idempotencyKey?: string
      ifMatchVersion?: string
      signal?: AbortSignal
    } = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json'
    }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey
    }
    if (ifMatchVersion) {
      headers['If-Match'] = `"${ifMatchVersion.replace(/"/g, '')}"`
    }

    const response = await resolvedFetch(buildAdminUrl(path), {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal
    })

    const text = await response.text()
    let parsed: Record<string, unknown> | null = null
    if (text.trim()) {
      try {
        parsed = JSON.parse(text) as Record<string, unknown>
      } catch {
        parsed = null
      }
    }

    if (!response.ok) {
      const errObj =
        parsed && typeof parsed.error === 'object' && parsed.error
          ? (parsed.error as Record<string, unknown>)
          : null
      const code = typeof errObj?.code === 'string' ? errObj.code : ''
      const message =
        typeof errObj?.message === 'string'
          ? errObj.message
          : response.status === 401
            ? '请先登录作者账户后再继续操作。'
            : response.status === 403
              ? '当前账户没有作者编辑权限。'
              : response.status === 409
                ? '检测到另一台设备的更新冲突，请刷新后核对最新版本。'
                : `请求失败 (${response.status})`
      const currentVersion =
        typeof errObj?.currentVersion === 'string' ? errObj.currentVersion : undefined
      const fields =
        errObj?.fields && typeof errObj.fields === 'object'
          ? (errObj.fields as Record<string, string>)
          : undefined

      throw new LifeAdminApiError(message, {
        status: response.status,
        code,
        currentVersion,
        fields
      })
    }

    if (parsed && Object.prototype.hasOwnProperty.call(parsed, 'data')) {
      return parsed.data as T
    }
    return parsed as T
  }

  return {
    isConfigured: Boolean(resolvedOrigin),

    listMoments(query = '') {
      const suffix = query ? `?q=${encodeURIComponent(query)}` : ''
      return request<AdminMoment[]>(`/moments${suffix}`)
    },

    getMoment(id: string) {
      return request<AdminMoment & { cityHint?: string }>(`/moments/${encodeURIComponent(id)}`)
        .then(item => ({ ...item, city: item.cityHint ?? item.city }))
    },

    createMoment(input: AdminMomentWriteInput, idempotencyKey: string) {
      return request<AdminMoment>('/moments', {
        method: 'POST',
        body: momentBody(input),
        idempotencyKey
      })
    },

    updateMoment(id: string, input: Partial<AdminMomentWriteInput>, version: string) {
      return request<AdminMoment>(`/moments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: momentBody(input),
        ifMatchVersion: version
      })
    },

    deleteMoment(id: string, version: string) {
      return request<{ deleted: boolean }>(`/moments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        ifMatchVersion: version
      })
    },

    submitAiQuickEntry(
      input: { text: string; tz: string; receivedAt?: string; receiptText?: string; assetIds?: string[] },
      idempotencyKey: string
    ) {
      return request<{ inboxId: string; momentId?: string; status: string; warnings?: string[] }>('/inbox', {
        method: 'POST',
        body: input,
        idempotencyKey
      })
    },

    listInbox() {
      return request<AdminInboxItem[]>('/inbox')
    },

    resolveInboxItem(
      inboxId: string,
      payload: { itemKey: string; patch: Record<string, unknown>; action: 'confirm' | 'dismiss' | 'retry_asset' },
      version: string,
      idempotencyKey: string
    ) {
      return request<{ resolved: boolean; momentId?: string }>(`/inbox/${encodeURIComponent(inboxId)}/resolve`, {
        method: 'POST',
        body: payload,
        ifMatchVersion: version,
        idempotencyKey
      })
    },

    listPlaces(city?: string, query?: string) {
      const sp = new URLSearchParams()
      if (city?.trim()) sp.set('city', city.trim())
      if (query?.trim()) sp.set('q', query.trim())
      const qs = sp.size ? `?${sp.toString()}` : ''
      return request<AdminPlace[]>(`/places${qs}`)
    },

    listTrips() {
      return request<AdminTrip[]>('/trips')
    },

    updateTrip(id: string, patch: Partial<AdminTrip>, version: string) {
      return request<AdminTrip>(`/trips/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: patch,
        ifMatchVersion: version
      })
    },

    previewPublish(entities: Array<{ entityType: 'moment' | 'trip'; entityId: string; version: string }>) {
      return request<AdminPublishPreview>('/publish/preview', {
        method: 'POST',
        body: { entities: entities.map(({ version, ...entity }) => ({ ...entity, expectedVersion: version })) }
      })
    },

    publishEntities(
      entities: Array<{ entityType: 'moment' | 'trip'; entityId: string; version: string }>,
      idempotencyKey: string
    ) {
      return request<{ published: boolean; revision: string }>('/publish', {
        method: 'POST',
        body: { entities: entities.map(({ version, ...entity }) => ({ ...entity, expectedVersion: version })) },
        idempotencyKey
      })
    },

    withdrawEntities(
      entities: Array<{ entityType: 'moment' | 'trip'; entityId: string }>,
      idempotencyKey: string
    ) {
      return request<{ withdrawn: boolean }>('/withdraw', {
        method: 'POST',
        body: { entities },
        idempotencyKey
      })
    },

    requestUpload(
      input: { filename: string; mime: string; sizeBytes: number; sha256?: string },
      idempotencyKey: string
    ) {
      return request<{ uploadId: string; uploadUrl: string; assetId: string }>('/uploads', {
        method: 'POST',
        body: input,
        idempotencyKey
      })
    },

    completeUpload(uploadId: string, idempotencyKey: string) {
      return request<{ jobId: string; assetId: string }>(`/uploads/${encodeURIComponent(uploadId)}/complete`, {
        method: 'POST',
        idempotencyKey
      })
    },

    importFromGallery(galleryId: string, idempotencyKey: string) {
      return request<{ assetId: string; jobId?: string }>('/assets/from-gallery', {
        method: 'POST',
        body: { galleryId },
        idempotencyKey
      })
    },

    listGalleryCatalog() {
      return request<AdminGalleryItem[]>('/assets/gallery-catalog')
    },

    createImportBatch(
      input: { assetIds: string[]; cameraOffsetsSec: Record<string, number>; gapMinutes: number; distanceKm: number },
      idempotencyKey: string
    ) {
      return request<AdminImportBatch>('/imports', {
        method: 'POST',
        body: input,
        idempotencyKey
      })
    },

    confirmImportBatch(batchId: string, candidateKeys: string[], idempotencyKey: string) {
      return request<{ confirmed: number; momentIds: string[] }>(`/imports/${encodeURIComponent(batchId)}/confirm`, {
        method: 'POST',
        body: { candidateKeys },
        idempotencyKey
      })
    }
  }
}
