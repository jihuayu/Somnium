import type { Metadata } from 'next'
import { buildLangPath, getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'
import { ogAdapter } from '@jihuayu/notion-type/og'

export interface PageMetadataOptions {
  title?: string
  description?: string
  slug?: string
  type?: 'website' | 'article'
  date?: string | number | Date | null
  ogImageUrl?: string
  lang?: SiteLang
  hasTranslation?: boolean
  alternatePath?: string
  translatedPath?: string
  canonicalUrlOverride?: string
  noIndex?: boolean
}

const OG_IMAGE_WIDTH = 1200
const OG_IMAGE_HEIGHT = 630
const FALLBACK_OG_IMAGE_VERSION = '20260507'

function trimSlashes(value: string): string {
  return value.replace(/^\/+|\/+$/g, '')
}

function buildSiteOrigin(): string {
  const fallback = 'https://example.com'
  const source = `${config.link || ''}`.trim() || fallback

  try {
    return new URL(source).origin.replace(/\/+$/g, '')
  } catch {
    return fallback
  }
}

export function buildSiteUrl(lang: SiteLang = 'zh'): string {
  const root = buildSiteOrigin()
  const basePath = trimSlashes(buildLangPath(lang, '/', config.path || ''))
  return basePath ? `${root}/${basePath}` : root
}

export function buildPageUrl(siteUrl: string, slug?: string): string {
  const normalizedSlug = trimSlashes(slug || '')
  return normalizedSlug ? `${siteUrl}/${normalizedSlug}` : siteUrl
}

export function buildNotionOgImageUrl(pageId: string, lang: SiteLang = 'zh'): string {
  const routeUrl = new URL('/api/og/notion', buildSiteOrigin())
  routeUrl.searchParams.set('pageId', pageId)
  if (lang === 'en') {
    routeUrl.searchParams.set('lang', 'en')
  }
  routeUrl.searchParams.set('v', buildOgImageVersion())
  return routeUrl.toString()
}

function buildOgImageVersion(): string {
  const configuredVersion = `${process.env.NEXT_PUBLIC_OG_IMAGE_VERSION || ''}`.trim()
  if (configuredVersion) return configuredVersion

  const gitCommitSha = `${process.env.VERCEL_GIT_COMMIT_SHA || ''}`.trim()
  if (gitCommitSha) return gitCommitSha.slice(0, 12)

  return FALLBACK_OG_IMAGE_VERSION
}

function buildTwitterHandle(value: string): string | undefined {
  const raw = `${value || ''}`.trim()
  if (!raw) return undefined

  if (raw.startsWith('@')) {
    return raw.length > 1 ? raw : undefined
  }

  try {
    const parsed = new URL(raw)
    const hostname = parsed.hostname.toLowerCase()
    if (hostname !== 'twitter.com' && hostname !== 'www.twitter.com' && hostname !== 'x.com' && hostname !== 'www.x.com') {
      return undefined
    }

    const handle = parsed.pathname.split('/').filter(Boolean)[0]
    if (!handle) return undefined
    return `@${handle.replace(/^@+/, '')}`
  } catch {
    return undefined
  }
}

function buildSocialImageDescriptor(url: string, title: string, siteTitle: string) {
  return {
    url,
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    alt: title || siteTitle
  }
}

export function toIsoDate(value: string | number | Date | null | undefined): string | undefined {
  if (value === null || value === undefined) return undefined

  const parsed = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(parsed.getTime())) return undefined

  return parsed.toISOString()
}

function buildHreflangAlternates(
  relativePath: string | undefined,
  lang: SiteLang,
  hasTranslation: boolean,
  translatedPath?: string
): Record<string, string> {
  const zhSiteUrl = buildSiteUrl('zh')
  const enSiteUrl = buildSiteUrl('en')
  const zhUrl = buildPageUrl(zhSiteUrl, lang === 'en' ? translatedPath ?? relativePath : relativePath)
  const enUrl = buildPageUrl(enSiteUrl, lang === 'zh' ? translatedPath ?? relativePath : relativePath)

  if (!hasTranslation) {
    return lang === 'en'
      ? { en: enUrl }
      : { 'zh-CN': zhUrl, 'x-default': zhUrl }
  }

  return {
    'zh-CN': zhUrl,
    en: enUrl,
    'x-default': zhUrl
  }
}

export function buildPageMetadata({
  title,
  description,
  slug,
  type = 'website',
  date,
  ogImageUrl,
  lang = 'zh',
  hasTranslation = true,
  alternatePath,
  translatedPath,
  canonicalUrlOverride,
  noIndex = false
}: PageMetadataOptions = {}): Metadata {
  const dict = getDictionary(lang)
  const siteTitle = lang === 'en' ? dict.site.title : (config.title || dict.site.title)
  const siteDescription = lang === 'en' ? dict.site.description : (config.description || dict.site.description)
  const siteAuthor = lang === 'en' ? dict.site.author : (config.author || dict.site.author)
  const siteLocale = lang === 'en' ? dict.ogLocale : (config.lang || dict.ogLocale)

  const pageTitle = title || siteTitle
  const pageDescription = description || siteDescription
  const siteUrl = buildSiteUrl(lang)
  const pageUrl = buildPageUrl(siteUrl, slug)
  const resolvedOgImageUrl = ogImageUrl || ogAdapter.imageUrl.adapt({
    baseUrl: config.ogImageGenerateURL,
    title: pageTitle,
    query: {
      theme: 'dark',
      md: 1,
      fontSize: '125px',
      images: 'https://nobelium.vercel.app/logo-for-dark-bg.svg',
      v: buildOgImageVersion()
    }
  })
  const socialImage = buildSocialImageDescriptor(resolvedOgImageUrl, pageTitle, siteTitle)
  const publishedTime = toIsoDate(date)
  const twitterHandle = buildTwitterHandle(config.socialLink || '')
  const ogPayload = ogAdapter.payload.adapt({
    title: pageTitle,
    description: pageDescription,
    siteUrl,
    slug,
    type,
    locale: siteLocale,
    siteName: siteTitle,
    images: [socialImage],
    authors: [siteAuthor],
    publishedTime,
    twitterSite: twitterHandle
  })

  const relativeAlternatePath = alternatePath !== undefined ? alternatePath : slug
  const languages = noIndex ? undefined : buildHreflangAlternates(relativeAlternatePath, lang, hasTranslation, translatedPath)
  const feedPath = buildLangPath(lang, '/feed', config.path || '')

  return {
    title: title && !title.includes(siteTitle) ? `${title} · ${siteTitle}` : pageTitle,
    description: pageDescription,
    applicationName: siteTitle,
    creator: siteAuthor,
    publisher: siteTitle,
    robots: {
      follow: true,
      index: !noIndex
    },
    keywords: config.seo.keywords,
    verification: config.seo.googleSiteVerification
      ? { google: config.seo.googleSiteVerification }
      : undefined,
    alternates: {
      canonical: canonicalUrlOverride || ogPayload.canonicalUrl || pageUrl,
      languages,
      types: {
        'application/rss+xml': feedPath
      }
    },
    openGraph: ogPayload.openGraph as Metadata['openGraph'],
    twitter: {
      ...ogPayload.twitter,
      creator: twitterHandle
    }
  }
}
