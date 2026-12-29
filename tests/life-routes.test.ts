import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildLifeMediaProxyPath,
  detectReservedSlugConflicts,
  isReservedLifeSlug,
  isSafeLifeInternalPath,
  LIFE_RESERVED_TOP_LEVEL_SLUGS
} from '../lib/life/routes'
import { zhDictionary } from '../lib/i18n/zh'
import { enDictionary } from '../lib/i18n/en'
import nextConfig from '../next.config'

test('detectReservedSlugConflicts catches zh/en blog slugs colliding with Life routes', () => {
  const conflicts = detectReservedSlugConflicts([
    { slug: 'about', lang: 'zh' },
    { slug: 'life', lang: 'zh' },
    { slug: 'trip/2026', lang: 'en' },
    { slug: 'food', lang: 'zh' },
    { slug: 'map', lang: 'en' },
    { slug: 'my-travel-essay', lang: 'zh' }
  ])

  assert.equal(conflicts.length, 4)
  assert.deepEqual(
    conflicts.map(c => c.reservedPrefix),
    ['life', 'trip', 'food', 'map']
  )
  assert.equal(isReservedLifeSlug('LIFE'), true)
  assert.equal(isReservedLifeSlug('atrium-fixture-post'), false)
  assert.deepEqual([...LIFE_RESERVED_TOP_LEVEL_SLUGS], ['life', 'trip', 'food', 'map'])
})

test('isSafeLifeInternalPath restricts drawer/template links to allowed Life routes', () => {
  assert.equal(isSafeLifeInternalPath('/life'), true)
  assert.equal(isSafeLifeInternalPath('/life/m/abc-123'), true)
  assert.equal(isSafeLifeInternalPath('/trip/yunnan-2026'), true)
  assert.equal(isSafeLifeInternalPath('/food/laojie-laohua-gulou'), true)
  assert.equal(isSafeLifeInternalPath('/map?year=2026&kind=meal'), true)

  assert.equal(isSafeLifeInternalPath('https://evil.example/phish'), false)
  assert.equal(isSafeLifeInternalPath('//evil.example/path'), false)
  assert.equal(isSafeLifeInternalPath('javascript:alert(1)'), false)
  assert.equal(isSafeLifeInternalPath('/api/life/moments'), false)
})

test('buildLifeMediaProxyPath encodes path segments cleanly', () => {
  assert.equal(
    buildLifeMediaProxyPath('mom-1', '2', 'link-a', 'thumb'),
    '/api/life/media/mom-1/2/link-a/thumb'
  )
})

test('i18n dictionaries include LIFE navigation label in both zh and en', () => {
  assert.equal(zhDictionary.nav.LIFE, '生活')
  assert.equal(enDictionary.nav.LIFE, 'Life')
})

test('next.config rewrites exclude life, trip, food, and map from blog markdown discovery', async () => {
  assert.ok(typeof nextConfig.rewrites === 'function')
  const rewrites = await nextConfig.rewrites()
  assert.ok(rewrites && !Array.isArray(rewrites))
  const slugRewrite = rewrites.beforeFiles?.find(r => r.destination === '/.well-known/home.md/:slug')
  assert.ok(slugRewrite)
  assert.match(slugRewrite.source, /life\|trip\|food\|map/)
})
