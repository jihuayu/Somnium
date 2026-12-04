import { enDictionary } from './en'
import { zhDictionary, type SiteDictionary, type SiteLang } from './zh'

export { enDictionary, zhDictionary }
export type { SiteDictionary, SiteLang }

const DICTIONARIES: Record<SiteLang, SiteDictionary> = {
  zh: zhDictionary,
  en: enDictionary
}

function trimSlashes(value: string): string {
  return `${value || ''}`.trim().replace(/^\/+|\/+$/g, '')
}

export function normalizeSiteLang(value: unknown): SiteLang {
  const candidate = Array.isArray(value) ? value[0] : value
  const normalized = typeof candidate === 'string' ? candidate.trim().toLowerCase() : ''

  if (
    normalized === 'en' ||
    normalized === 'en-us' ||
    normalized === 'en-gb' ||
    normalized === 'en_us' ||
    normalized === 'en_gb' ||
    normalized === 'english'
  ) {
    return 'en'
  }

  return 'zh'
}

export function getOppositeLang(lang: SiteLang): SiteLang {
  return lang === 'en' ? 'zh' : 'en'
}

export function getDictionary(lang: SiteLang = 'zh'): SiteDictionary {
  return DICTIONARIES[lang] || zhDictionary
}

export function buildLangBasePath(lang: SiteLang, configuredBasePath = ''): string {
  const base = trimSlashes(configuredBasePath)
  const langSegment = lang === 'en' ? 'en' : ''
  const segments = [base, langSegment].filter(Boolean)
  return segments.length ? `/${segments.join('/')}` : ''
}

export function buildLangPath(lang: SiteLang, path = '/', configuredBasePath = ''): string {
  const basePrefix = buildLangBasePath(lang, configuredBasePath)
  const suffix = trimSlashes(path)

  if (!suffix) {
    return basePrefix || '/'
  }

  return `${basePrefix}/${suffix}`
}

export function formatTagLabel(tag: string, lang: SiteLang = 'zh'): string {
  const raw = `${tag || ''}`.trim()
  if (!raw) return ''
  const dict = getDictionary(lang)
  return dict.tagMap[raw] || raw
}

export function resolveCanonicalTag(
  rawTag: string,
  availableTags: Iterable<string>,
  lang: SiteLang = 'zh'
): string {
  const target = `${rawTag || ''}`.trim()
  if (!target) return ''

  const targetLower = target.toLowerCase()
  const dict = getDictionary(lang)

  for (const tag of availableTags) {
    if (tag === target || tag.toLowerCase() === targetLower) {
      return tag
    }
    const mapped = dict.tagMap[tag]
    if (mapped && (mapped === target || mapped.toLowerCase() === targetLower)) {
      return tag
    }
  }

  for (const [canonical, mapped] of Object.entries(dict.tagMap)) {
    if (mapped.toLowerCase() === targetLower) {
      return canonical
    }
  }

  return target
}
