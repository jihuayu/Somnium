import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AtriumLifeApiError,
  createAtriumLifeClient,
  isAtriumLifeNotFoundError,
  parsePublicMoment, parsePublicMapResponse
} from '../lib/server/atriumLife'
import { createAtriumLifeFixtureServer } from './fixtures/atrium-life-fixture.mjs'
import { FIXTURE_WITHDRAWN_MOMENT_ID } from '../lib/life/fixtureData'

test('parsePublicMoment strictly whitelists fields and strips private attributes and city-level placeSlug', () => {
  const dirtyUpstream = {
    id: 'mom-1',
    revision: '3',
    kind: 'meal',
    localDay: '2026-12-20',
    body: '汤很鲜',
    privateNote: 'SECRET_PRIVATE_NOTE',
    ownerId: 'owner-secret',
    exif: { gps: [25.6, 100.2] },
    location: {
      level: 'city',
      label: '大理',
      city: '大理',
      placeSlug: 'leaked-hidden-branch',
      branch: '不应该出现的分店名',
      lat: 25.6065,
      lng: 100.2676
    },
    meal: {
      dishes: [{ position: 1, name: '菌菇汤' }],
      revisit: 'yes'
    },
    photos: [
      {
        linkId: 'link-1',
        width: 1600,
        height: 1200,
        caption: '热汤',
        alt: '菌菇汤',
        rawUrl: 'https://r2-private.example/secret-raw.jpg'
      }
    ]
  }

  const parsed = parsePublicMoment(dirtyUpstream) as unknown as Record<string, unknown>
  assert.equal('privateNote' in parsed, false)
  assert.equal('ownerId' in parsed, false)
  assert.equal('exif' in parsed, false)

  const loc = parsed.location as Record<string, unknown>
  assert.equal(loc.level, 'city')
  assert.equal(loc.placeSlug, undefined)
  assert.equal(loc.branch, undefined)

  const photos = parsed.photos as Array<Record<string, unknown>>
  assert.equal(photos.length, 1)
  assert.equal(photos[0].thumbUrl, '/api/life/media/mom-1/3/link-1/thumb')
  assert.equal(photos[0].displayUrl, '/api/life/media/mom-1/3/link-1/display')
  assert.equal('rawUrl' in photos[0], false)
})

test('parsePublicMoment strips hidden location completely', () => {
  const parsed = parsePublicMoment({
    id: 'mom-hidden',
    revision: '1',
    kind: 'note',
    localDay: '2026-12-21',
    body: '家中随记',
    location: { level: 'hidden', label: '我家', lat: 26.1, lng: 119.3 },
    photos: []
  })
  assert.equal(parsed.location, null)
})

test('atriumLife client uses cache: no-store, omits Cookie/Authorization, and handles withdrawn 404 against live fixture', async () => {
  const server = createAtriumLifeFixtureServer()
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1/life`

  const observedInit: Array<{ cache?: RequestCache; headers?: HeadersInit }> = []
  const wrappedFetch: typeof fetch = (input, init) => {
    observedInit.push({ cache: init?.cache, headers: init?.headers })
    return globalThis.fetch(input, init)
  }

  const client = createAtriumLifeClient({ baseUrl, fetchImplementation: wrappedFetch })

  try {
    const list = await client.listMoments({ year: 2026, kind: 'meal' })
    assert.ok(list.data.length >= 3)

    // Verify no-store & zero cookie forwarding
    assert.equal(observedInit[0].cache, 'no-store')
    const headersObj = observedInit[0].headers as Record<string, string>
    assert.equal(headersObj.Cookie, undefined)
    assert.equal(headersObj.Authorization, undefined)

    // Withdrawn moment returns 404
    await assert.rejects(
      () => client.getMoment(FIXTURE_WITHDRAWN_MOMENT_ID),
      error => isAtriumLifeNotFoundError(error) && error instanceof AtriumLifeApiError
    )

    // Withdrawn media revision returns 404; valid revision returns image/png
    const withdrawnMedia = await client.fetchMedia(FIXTURE_WITHDRAWN_MOMENT_ID, '1', 'link-1', 'thumb')
    assert.equal(withdrawnMedia.status, 404)

    const validMedia = await client.fetchMedia('mom-fuzhou-noodle-1', '2', 'link-noodle-1', 'display')
    assert.equal(validMedia.status, 200)
    assert.equal(validMedia.headers.get('content-type'), 'image/png')
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
})

test('地图接受生产 points、tripLines 和仅年份的路线', () => {
  const data = parsePublicMapResponse({
    points: [{ id: 'a', level: 'city', label: '上海', lat: 31, lng: 121, years: [2025], slug: 'private' }],
    tripLines: [{ tripId: 'b', slug: 'trip', title: '旅程', year: 2026, segments: [[[121,31],[122,32]]] }]
  })
  assert.equal(data.places[0].slug, null)
  assert.equal(data.trips[0].id, 'b')
  assert.deepEqual(data.years, [2026, 2025])
})
