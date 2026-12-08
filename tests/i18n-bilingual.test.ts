import assert from 'node:assert/strict'
import test from 'node:test'
import { NextRequest } from 'next/server'
import { GET as getSearch } from '../app/api/search/route'
import { GET as getTags } from '../app/api/tags/route'
import {
  ARTICLE_CONTENT_MAX_WIDTH_CLASS,
  ARTICLE_EN_CONTENT_MAX_WIDTH_CLASS,
  ARTICLE_EN_TOC_LEFT,
  ARTICLE_TOC_LEFT,
  ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS,
  FONTS_EN_SANS,
  FONTS_EN_SERIF,
  FONTS_SERIF,
  getArticleContentMaxWidthClass,
  getArticleTocLeft
} from '../consts'
import { formatDate } from '../lib/formatDate'
import {
  buildLangBasePath,
  buildLangPath,
  formatTagLabel,
  getDictionary,
  getOppositeLang,
  normalizeSiteLang,
  resolveCanonicalTag
} from '../lib/i18n'
import filterPublishedPosts, {
  filterPostsByLang,
  normalizePostLang,
  type PostData
} from '../lib/notion/filterPublishedPosts'
import { mapNotionPageToPost } from '../lib/notion/postAdapter'
import { resolvePostVariant } from '../lib/notion/postTranslations'
import { buildAtriumCacheRevalidationTargets, parseAtriumCacheRevalidateNotification } from '../lib/server/cacheRevalidation'
import { buildNotionOgImageUrl, buildPageMetadata } from '../lib/server/metadata'
import { buildSitemapEntries } from '../lib/server/sitemap'

test('normalizeSiteLang and normalizePostLang default to zh and recognize English variants', () => {
  assert.equal(normalizeSiteLang(undefined), 'zh')
  assert.equal(normalizeSiteLang(''), 'zh')
  assert.equal(normalizeSiteLang('zh'), 'zh')
  assert.equal(normalizeSiteLang('zh-CN'), 'zh')
  assert.equal(normalizeSiteLang('en'), 'en')
  assert.equal(normalizeSiteLang('en-US'), 'en')
  assert.equal(normalizeSiteLang('English'), 'en')
  assert.equal(normalizePostLang(['en']), 'en')
  assert.equal(normalizePostLang(['zh']), 'zh')
  assert.equal(getOppositeLang('zh'), 'en')
  assert.equal(getOppositeLang('en'), 'zh')
})

test('buildLangBasePath and buildLangPath construct clean root and /en paths', () => {
  assert.equal(buildLangBasePath('zh'), '')
  assert.equal(buildLangBasePath('en'), '/en')
  assert.equal(buildLangBasePath('en', '/blog'), '/blog/en')

  assert.equal(buildLangPath('zh', '/'), '/')
  assert.equal(buildLangPath('en', '/'), '/en')
  assert.equal(buildLangPath('zh', '/never-perfect'), '/never-perfect')
  assert.equal(buildLangPath('en', '/never-perfect'), '/en/never-perfect')
  assert.equal(buildLangPath('en', '/feed'), '/en/feed')
  assert.equal(buildLangPath('en', '/about', '/blog'), '/blog/en/about')
})

test('formatTagLabel and resolveCanonicalTag map Chinese tags to English and resolve reverse lookups', () => {
  assert.equal(formatTagLabel('随笔', 'zh'), '随笔')
  assert.equal(formatTagLabel('随笔', 'en'), 'Essays')
  assert.equal(formatTagLabel('技术', 'en'), 'Tech')
  assert.equal(formatTagLabel('影评', 'en'), 'Films')
  assert.equal(formatTagLabel('书评', 'en'), 'Books')
  assert.equal(formatTagLabel('Rust', 'en'), 'Rust')

  const available = ['随笔', '技术', '影评', '书评']
  assert.equal(resolveCanonicalTag('Essays', available, 'en'), '随笔')
  assert.equal(resolveCanonicalTag('essays', available, 'en'), '随笔')
  assert.equal(resolveCanonicalTag('随笔', available, 'en'), '随笔')
  assert.equal(resolveCanonicalTag('Tech', available, 'en'), '技术')
})

test('formatDate formats Chinese dates as YYYY年M月D日 and English dates as MMM D, YYYY', () => {
  const ts = new Date('2026-11-15T04:00:00.000Z').valueOf()
  assert.equal(formatDate(ts, 'zh-CN', 'Asia/Shanghai'), '2026年11月15日')
  assert.equal(formatDate(ts, 'zh', 'Asia/Shanghai'), '2026年11月15日')
  assert.equal(formatDate(ts, 'en-US', 'Asia/Shanghai'), 'Nov 15, 2026')
  assert.equal(formatDate(ts, 'en', 'Asia/Shanghai'), 'Nov 15, 2026')
})

test('FONTS_SERIF prioritizes Source Serif 4 ahead of Noto Serif SC', () => {
  const sourceSerifIndex = FONTS_SERIF.indexOf('var(--font-source-serif-4)')
  const notoSerifIndex = FONTS_SERIF.indexOf('var(--font-noto-serif-sc)')
  assert.ok(sourceSerifIndex >= 0, 'FONTS_SERIF must include --font-source-serif-4')
  assert.ok(notoSerifIndex >= 0, 'FONTS_SERIF must include --font-noto-serif-sc')
  assert.ok(sourceSerifIndex < notoSerifIndex, 'Source Serif 4 must appear before Noto Serif SC')
  assert.equal(FONTS_EN_SANS[0], 'var(--font-ibm-plex-sans)')
})

test('mapNotionPageToPost maps lang select property and defaults historical posts to zh', () => {
  const basePage = {
    id: 'page-lang-1',
    created_time: '2026-11-01T00:00:00.000Z',
    last_edited_time: '2026-11-02T00:00:00.000Z',
    parent: {
      type: 'data_source_id',
      data_source_id: 'source-1'
    },
    properties: {
      title: {
        type: 'title',
        title: [{ plain_text: 'Bilingual Post' }]
      },
      slug: {
        type: 'rich_text',
        rich_text: [{ plain_text: 'never-perfect' }]
      },
      summary: {
        type: 'rich_text',
        rich_text: [{ plain_text: 'Summary' }]
      },
      type: {
        type: 'select',
        select: { name: 'Post' }
      },
      status: {
        type: 'status',
        status: { name: 'Published' }
      }
    }
  }

  const defaultLangPost = mapNotionPageToPost(basePage)
  assert.equal(defaultLangPost.lang, 'zh')

  const enLangPost = mapNotionPageToPost({
    ...basePage,
    id: 'page-lang-2',
    properties: {
      ...basePage.properties,
      lang: {
        type: 'select',
        select: { name: 'en' }
      }
    }
  })
  assert.equal(enLangPost.lang, 'en')

  const filteredZh = filterPostsByLang([defaultLangPost, enLangPost], 'zh')
  const filteredEn = filterPostsByLang([defaultLangPost, enLangPost], 'en')
  assert.deepEqual(filteredZh.map(p => p.id), ['page-lang-1'])
  assert.deepEqual(filteredEn.map(p => p.id), ['page-lang-2'])

  const publishedEn = filterPublishedPosts({
    posts: [defaultLangPost, enLangPost],
    includePages: false,
    lang: 'en'
  })
  assert.deepEqual(publishedEn.map(p => p.id), ['page-lang-2'])
})

test('buildPageMetadata emits hreflang alternates, localized OG locale/title, and language-specific RSS feed', () => {
  const zhMeta = buildPageMetadata({
    title: '做不完美的软件',
    description: '随笔摘要',
    slug: 'never-perfect',
    type: 'article',
    lang: 'zh',
    hasTranslation: true
  })

  assert.equal(zhMeta.openGraph?.siteName, getDictionary('zh').site.title)
  assert.equal(zhMeta.openGraph?.locale, 'zh-CN')
  assert.equal(zhMeta.alternates?.canonical, 'https://blog.jihuayu.com/never-perfect')
  assert.deepEqual(zhMeta.alternates?.languages, {
    'zh-CN': 'https://blog.jihuayu.com/never-perfect',
    en: 'https://blog.jihuayu.com/en/never-perfect',
    'x-default': 'https://blog.jihuayu.com/never-perfect'
  })
  assert.deepEqual(zhMeta.alternates?.types, {
    'application/rss+xml': '/feed'
  })

  const enMeta = buildPageMetadata({
    title: 'Building Imperfect Software',
    description: 'Essay summary',
    slug: 'never-perfect',
    type: 'article',
    lang: 'en',
    hasTranslation: true
  })

  assert.equal(getDictionary('en').site.author, 'Ji Huayu')
  assert.equal(enMeta.openGraph?.siteName, getDictionary('en').site.title)
  assert.equal(enMeta.openGraph?.locale, 'en-US')
  assert.equal(enMeta.alternates?.canonical, 'https://blog.jihuayu.com/en/never-perfect')
  assert.deepEqual(enMeta.alternates?.languages, {
    'zh-CN': 'https://blog.jihuayu.com/never-perfect',
    en: 'https://blog.jihuayu.com/en/never-perfect',
    'x-default': 'https://blog.jihuayu.com/never-perfect'
  })
  assert.deepEqual(enMeta.alternates?.types, {
    'application/rss+xml': '/en/feed'
  })

  const untranslatedMeta = buildPageMetadata({
    title: '未翻译文章',
    slug: 'zh-only-post',
    type: 'article',
    lang: 'zh',
    hasTranslation: false
  })
  assert.deepEqual(untranslatedMeta.alternates?.languages, {
    'zh-CN': 'https://blog.jihuayu.com/zh-only-post',
    'x-default': 'https://blog.jihuayu.com/zh-only-post'
  })

  const enOgUrl = new URL(buildNotionOgImageUrl('158d8308-8d4e-802e-8d2d-c94b182259ef', 'en'))
  assert.equal(enOgUrl.searchParams.get('lang'), 'en')
})

test('buildSitemapEntries includes /en routes and language-partitioned post and tag routes', () => {
  const zhPost: PostData = {
    id: 'zh-1',
    title: '中文文章',
    slug: 'never-perfect',
    summary: '',
    tags: ['随笔'],
    type: ['Post'],
    status: ['Published'],
    formats: [],
    fullWidth: false,
    date: new Date('2026-11-15T00:00:00.000Z').valueOf(),
    lang: 'zh'
  }
  const enPost: PostData = {
    id: 'en-1',
    title: 'English Post',
    slug: 'never-perfect',
    summary: '',
    tags: ['Essays'],
    type: ['Post'],
    status: ['Published'],
    formats: [],
    fullWidth: false,
    date: new Date('2026-11-16T00:00:00.000Z').valueOf(),
    lang: 'en'
  }

  const entries = buildSitemapEntries({
    siteOrigin: 'https://blog.jihuayu.com',
    basePath: '',
    postsPerPage: 7,
    allPosts: [zhPost, enPost],
    publishedPosts: [zhPost, enPost]
  })
  const urls = entries.map(entry => entry.url)

  assert.ok(urls.includes('https://blog.jihuayu.com'))
  assert.ok(urls.includes('https://blog.jihuayu.com/en'))
  assert.ok(urls.includes('https://blog.jihuayu.com/feed'))
  assert.ok(urls.includes('https://blog.jihuayu.com/en/feed'))
  assert.ok(urls.includes('https://blog.jihuayu.com/search'))
  assert.ok(urls.includes('https://blog.jihuayu.com/en/search'))
  assert.ok(urls.includes('https://blog.jihuayu.com/never-perfect'))
  assert.ok(urls.includes('https://blog.jihuayu.com/en/never-perfect'))
  assert.ok(urls.includes('https://blog.jihuayu.com/en/tag/Essays'))
})

test('buildAtriumCacheRevalidationTargets revalidates both root and /en paths', () => {
  const notification = parseAtriumCacheRevalidateNotification({
    notificationId: 'outbox-bilingual',
    revision: '200',
    scope: 'pages',
    changes: [
      {
        pageId: 'page-1',
        oldSlug: 'old-slug',
        newSlug: 'new-slug',
        kind: 'content'
      }
    ]
  })
  const targets = buildAtriumCacheRevalidationTargets(notification)

  assert.ok(targets.paths.includes('/old-slug'))
  assert.ok(targets.paths.includes('/en/old-slug'))
  assert.ok(targets.paths.includes('/new-slug'))
  assert.ok(targets.paths.includes('/en/new-slug'))
  assert.ok(targets.paths.includes('/feed'))
  assert.ok(targets.paths.includes('/en/feed'))
})

test('/api/search and /api/tags filter results by lang query parameter', async () => {
  const previousApiUrl = process.env.ATRIUM_BLOG_API_URL
  const previousFetch = globalThis.fetch
  process.env.ATRIUM_BLOG_API_URL = 'https://atrium.test/api/v1/blog'

  const samplePosts = [
    {
      id: 'post-zh',
      title: '中文测试文章',
      slug: 'test-post',
      summary: '中文摘要',
      tags: ['技术'],
      type: ['Post'],
      status: ['Published'],
      formats: [],
      fullWidth: false,
      date: 1770000000000,
      lang: 'zh'
    },
    {
      id: 'post-en',
      title: 'English Test Post',
      slug: 'test-post',
      summary: 'English summary',
      tags: ['Tech'],
      type: ['Post'],
      status: ['Published'],
      formats: [],
      fullWidth: false,
      date: 1770000000000,
      lang: 'en'
    }
  ]

  globalThis.fetch = async () =>
    Response.json({
      data: samplePosts,
      meta: {
        schemaVersion: 1,
        revision: 'rev-1',
        syncedAt: '2026-11-15T00:00:00.000Z',
        nextCursor: null
      }
    })

  try {
    const enSearchRes = await getSearch(new NextRequest('http://localhost/api/search?q=test&lang=en'))
    assert.equal(enSearchRes.status, 200)
    const enSearchJson = await enSearchRes.json()
    assert.deepEqual(enSearchJson.posts.map((p: { id: string }) => p.id), ['post-en'])

    const zhSearchRes = await getSearch(new NextRequest('http://localhost/api/search?q=test&lang=zh'))
    assert.equal(zhSearchRes.status, 200)
    const zhSearchJson = await zhSearchRes.json()
    assert.deepEqual(zhSearchJson.posts.map((p: { id: string }) => p.id), ['post-zh'])

    const enTagsRes = await getTags(new NextRequest('http://localhost/api/tags?lang=en'))
    assert.equal(enTagsRes.status, 200)
    assert.deepEqual(await enTagsRes.json(), { tags: { Tech: 1 } })
  } finally {
    globalThis.fetch = previousFetch
    if (previousApiUrl === undefined) {
      delete process.env.ATRIUM_BLOG_API_URL
    } else {
      process.env.ATRIUM_BLOG_API_URL = previousApiUrl
    }
  }
})

test('FONTS_EN_SERIF and getArticleContentMaxWidthClass apply Scheme A English typography and 44rem measure', () => {
  assert.equal(FONTS_EN_SERIF[0], 'var(--font-source-serif-4)')
  assert.ok(
    FONTS_EN_SERIF.indexOf('var(--font-source-serif-4)') <
      FONTS_EN_SERIF.indexOf('var(--font-noto-serif-sc)')
  )

  assert.equal(getArticleContentMaxWidthClass(false, 'zh'), ARTICLE_CONTENT_MAX_WIDTH_CLASS)
  assert.equal(getArticleContentMaxWidthClass(false, 'en'), ARTICLE_EN_CONTENT_MAX_WIDTH_CLASS)
  assert.equal(getArticleContentMaxWidthClass(false, 'en-US'), ARTICLE_EN_CONTENT_MAX_WIDTH_CLASS)
  assert.equal(getArticleContentMaxWidthClass(true, 'en'), ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS)
  assert.equal(getArticleContentMaxWidthClass(true, 'zh'), ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS)

  assert.equal(getArticleTocLeft('zh'), ARTICLE_TOC_LEFT)
  assert.equal(getArticleTocLeft('en'), ARTICLE_EN_TOC_LEFT)
  assert.equal(getArticleTocLeft('en-US'), ARTICLE_EN_TOC_LEFT)
})

test('links explicit translations with independent slugs without pairing unrelated or ambiguous works', () => {
  const zh: PostData = {
    id: 'zh', title: '中文', slug: 'chinese-slug', summary: '', tags: [],
    type: ['Post'], status: ['Published'], formats: [], fullWidth: false,
    date: 1770000000000, lang: 'zh', workId: 'essay-1'
  }
  const en: PostData = { ...zh, id: 'en', title: 'English', slug: 'english-slug', lang: 'en' }
  const unrelated: PostData = { ...en, id: 'unrelated', slug: zh.slug, workId: 'essay-2' }
  const posts = [zh, unrelated, en]
  const resolution = resolvePostVariant(posts, zh.slug, 'zh')
  assert.equal(resolution.translation?.id, en.id)
  assert.equal(resolvePostVariant(posts, en.slug, 'en').translation?.id, zh.id)
  assert.equal(resolvePostVariant(posts, unrelated.slug, 'en').translation, null)
  assert.equal(resolvePostVariant([...posts, { ...en, id: 'duplicate', slug: 'duplicate' }], zh.slug, 'zh').translation, null)
  assert.deepEqual(resolvePostVariant([zh], zh.slug, 'en'), { post: zh, isFallback: true, translation: null })

  const alternates = {
    'zh-CN': 'https://blog.jihuayu.com/chinese-slug',
    en: 'https://blog.jihuayu.com/en/english-slug',
    'x-default': 'https://blog.jihuayu.com/chinese-slug'
  }
  assert.deepEqual(buildPageMetadata({ slug: zh.slug, lang: 'zh', translatedPath: en.slug }).alternates?.languages, alternates)
  assert.deepEqual(buildPageMetadata({ slug: en.slug, lang: 'en', translatedPath: zh.slug }).alternates?.languages, alternates)
  assert.equal(buildPageMetadata({ slug: zh.slug, lang: 'en', noIndex: true }).alternates?.languages, undefined)
})
