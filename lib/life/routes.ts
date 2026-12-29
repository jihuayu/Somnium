export const LIFE_RESERVED_TOP_LEVEL_SLUGS = ['life', 'trip', 'food', 'map'] as const

export type LifeReservedSlug = (typeof LIFE_RESERVED_TOP_LEVEL_SLUGS)[number]

const RESERVED_SET = new Set<string>(LIFE_RESERVED_TOP_LEVEL_SLUGS)

export const LIFE_ADMIN_PATHS = ['/life/new', '/life/edit', '/life/manage'] as const

export const LIFE_PUBLIC_PATHS = ['/life', '/trip', '/food', '/map'] as const

export function normalizeTopLevelSlug(slug: string): string {
  return slug.trim().replace(/^\/+/, '').split('/')[0]?.toLowerCase() || ''
}

export function isReservedLifeSlug(slug: string): boolean {
  return RESERVED_SET.has(normalizeTopLevelSlug(slug))
}

export interface ReservedSlugConflict {
  slug: string
  reservedPrefix: LifeReservedSlug
  lang?: string
}

/**
 * Scans published article slugs (both Chinese and English) to ensure none
 * collide with top-level Life routes (`/life`, `/trip`, `/food`, `/map`).
 */
export function detectReservedSlugConflicts(
  entries: ReadonlyArray<{ slug: string; lang?: string }>
): ReservedSlugConflict[] {
  const conflicts: ReservedSlugConflict[] = []
  for (const entry of entries) {
    const topLevel = normalizeTopLevelSlug(entry.slug)
    if (RESERVED_SET.has(topLevel)) {
      conflicts.push({
        slug: entry.slug,
        reservedPrefix: topLevel as LifeReservedSlug,
        lang: entry.lang
      })
    }
  }
  return conflicts
}

/**
 * Validates that a link target emitted by server templates or map drawers stays
 * within allowed internal Life paths and cannot escape to arbitrary origins.
 */
export function isSafeLifeInternalPath(href: string): boolean {
  const trimmed = href.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return false
  return (
    trimmed === '/life' ||
    trimmed.startsWith('/life/') ||
    trimmed === '/trip' ||
    trimmed.startsWith('/trip/') ||
    trimmed === '/food' ||
    trimmed.startsWith('/food/') ||
    trimmed === '/map' ||
    trimmed.startsWith('/map?') ||
    trimmed.startsWith('/map/')
  )
}

export function buildLifeMediaProxyPath(
  momentId: string,
  revision: string,
  linkId: string,
  variant: 'thumb' | 'display'
): string {
  return `/api/life/media/${encodeURIComponent(momentId)}/${encodeURIComponent(revision)}/${encodeURIComponent(linkId)}/${variant}`
}
