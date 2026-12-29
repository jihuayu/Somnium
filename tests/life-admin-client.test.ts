import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createLifeAdminClient,
  generateIdempotencyKey,
  LifeAdminApiError
} from '../lib/life/adminClient'

test('adminClient sends credentials include, CORS-compatible headers, Idempotency-Key on create, and surfaces 409 conflict', async () => {
  const requests: Array<{ url: string; method?: string; headers: Record<string, string>; credentials?: RequestCredentials }> = []

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input)
    const headers = (init?.headers || {}) as Record<string, string>
    requests.push({ url, method: init?.method, headers, credentials: init?.credentials })

    if (init?.method === 'POST' && url.endsWith('/admin/moments')) {
      const payload = JSON.parse(String(init.body))
      assert.equal(payload.privateNote, '')
      assert.equal(payload.cityHint, '福州')
      assert.equal(payload.city, undefined)
      return new Response(
        JSON.stringify({
          data: {
            id: 'mom-created-1',
            version: '1',
            hasUnpublishedChanges: true,
            kind: 'meal',
            localDay: '2026-12-27',
            tz: 'Asia/Shanghai',
            timePrecision: 'day',
            sortNo: 1,
            body: '鱼丸',
            locationPolicy: 'hidden',
            timePolicy: 'day',
            mediaLinks: [],
            updatedAt: '2026-12-28T00:00:00.000Z'
          }
        }),
        { status: 201, headers: { 'content-type': 'application/json' } }
      )
    }

    if (init?.method === 'PATCH') {
      return new Response(
        JSON.stringify({
          error: {
            code: 'version_conflict',
            message: 'Record was updated on another device.',
            currentVersion: '5'
          }
        }),
        { status: 409, headers: { 'content-type': 'application/json' } }
      )
    }

    return new Response(JSON.stringify({ error: { code: 'not_found', message: 'Not found' } }), { status: 404 })
  }

  const client = createLifeAdminClient({
    origin: 'https://atrium.example.com',
    fetchImplementation: mockFetch
  })

  const opKey = generateIdempotencyKey('test-meal')
  const created = await client.createMoment(
    {
      kind: 'meal',
      localDay: '2026-12-27',
      tz: 'Asia/Shanghai',
      timePrecision: 'day',
      body: '鱼丸',
      privateNote: null,
      city: '福州',
      locationPolicy: 'hidden',
      timePolicy: 'day'
    },
    opKey
  )

  assert.equal(created.id, 'mom-created-1')
  assert.equal(requests[0].credentials, 'include')
  assert.equal(requests[0].headers['X-Requested-With'], undefined)
  assert.equal(requests[0].headers['Idempotency-Key'], opKey)

  await assert.rejects(
    () => client.updateMoment('mom-created-1', { body: '修改后' }, '1'),
    error => {
      assert.ok(error instanceof LifeAdminApiError)
      assert.equal(error.status, 409)
      assert.equal(error.code, 'version_conflict')
      assert.equal(error.currentVersion, '5')
      return true
    }
  )

  assert.equal(requests[1].headers['If-Match'], '"1"')
})
