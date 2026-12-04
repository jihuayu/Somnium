const formatterCache = new Map<string, Intl.DateTimeFormat>()

function resolveFormatLocale(lang: string): { locale: string, isChinese: boolean } {
  const normalized = `${lang || ''}`.trim().toLowerCase()
  if (normalized === 'en' || normalized.startsWith('en-') || normalized.startsWith('en_')) {
    return { locale: 'en-US', isChinese: false }
  }
  if (normalized === 'zh' || normalized === 'zh-cn' || normalized === 'zh_cn') {
    return { locale: 'zh-CN', isChinese: true }
  }
  return {
    locale: lang || 'zh-CN',
    isChinese: normalized.startsWith('zh')
  }
}

function getFormatter(lang: string, timezone?: string): Intl.DateTimeFormat {
  const { locale, isChinese } = resolveFormatLocale(lang)
  const key = `${locale}::${isChinese ? 'zh' : 'other'}::${timezone || ''}`
  const cached = formatterCache.get(key)
  if (cached) return cached

  const options: Intl.DateTimeFormatOptions = isChinese
    ? {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        ...(timezone ? { timeZone: timezone } : {})
      }
    : {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...(timezone ? { timeZone: timezone } : {})
      }

  const formatter = new Intl.DateTimeFormat(locale, options)
  formatterCache.set(key, formatter)
  return formatter
}

export function formatDate(date: number | string, lang: string, timezone?: string): string {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return String(date)
  return getFormatter(lang, timezone).format(parsed)
}
