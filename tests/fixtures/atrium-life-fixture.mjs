import { createServer } from 'node:http'

const port = Number(process.env.ATRIUM_LIFE_FIXTURE_PORT || 4011)
const basePath = '/api/v1/life'

// 1x1 transparent PNG
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

const WITHDRAWN_MOMENT_ID = '00000000-0000-4000-8000-000000000404'

const moments = [
  {
    id: 'mom-fuzhou-fishball',
    revision: '1',
    kind: 'meal',
    localDay: '2026-12-27',
    period: 'evening',
    tz: 'Asia/Shanghai',
    body: '昨晚在福州吃了鱼丸，汤头很清，下次还会去。',
    location: { level: 'city', label: '福州', city: '福州', lat: 26.0745, lng: 119.2965 },
    meal: {
      dishes: [{ position: 1, name: '鱼丸' }],
      revisit: 'yes',
      partySize: 2,
      totalMinor: 3200,
      currency: 'CNY'
    },
    trip: null,
    photos: []
  },
  {
    id: 'mom-home-noodles-no-place',
    revision: '1',
    kind: 'meal',
    localDay: '2026-12-18',
    tz: 'Asia/Shanghai',
    body: '在家自己煮了一碗阳春面，没有店名也没有拍照。',
    location: null,
    meal: { dishes: [{ position: 1, name: '阳春面' }], revisit: null },
    trip: null,
    photos: []
  },
  {
    id: 'mom-fuzhou-noodle-2',
    revision: '1',
    kind: 'meal',
    localDay: '2026-11-12',
    tz: 'Asia/Shanghai',
    body: '隔了两个月再来吃捞化，少放醋更合口味。',
    location: {
      level: 'place',
      label: '老街捞化（鼓楼店）',
      city: '福州',
      placeSlug: 'laojie-laohua-gulou',
      branch: '鼓楼店',
      lat: 26.0822,
      lng: 119.3035
    },
    meal: {
      dishes: [
        { position: 1, name: '花蛤捞化' },
        { position: 2, name: '油条' }
      ],
      revisit: 'yes',
      partySize: 1,
      totalMinor: 2800,
      currency: 'CNY'
    },
    trip: null,
    photos: [
      {
        linkId: 'link-noodle-2',
        momentId: 'mom-fuzhou-noodle-2',
        revision: '1',
        width: 1200,
        height: 1600,
        caption: '第二次来加了花蛤和油条',
        alt: '加料捞化'
      },
      {
        linkId: 'link-noodle-3',
        momentId: 'mom-fuzhou-noodle-2',
        revision: '1',
        width: 1600,
        height: 1067,
        caption: '街角老店招牌',
        alt: '街角老店外景'
      }
    ]
  },
  {
    id: 'mom-fuzhou-noodle-1',
    revision: '2',
    kind: 'meal',
    localDay: '2026-09-08',
    tz: 'Asia/Shanghai',
    body: '第一次来鼓楼老街吃捞化。',
    location: {
      level: 'place',
      label: '老街捞化（鼓楼店）',
      city: '福州',
      placeSlug: 'laojie-laohua-gulou',
      branch: '鼓楼店',
      lat: 26.0822,
      lng: 119.3035
    },
    meal: {
      dishes: [{ position: 1, name: '招牌捞化' }],
      revisit: 'yes',
      partySize: 2,
      totalMinor: 4600,
      currency: 'CNY'
    },
    trip: null,
    photos: [
      {
        linkId: 'link-noodle-1',
        momentId: 'mom-fuzhou-noodle-1',
        revision: '2',
        width: 1600,
        height: 1200,
        caption: '刚出锅的捞化',
        alt: '福州捞化一碗'
      }
    ]
  }
]

const trips = [
  {
    id: 'trip-yunnan-sichuan-2025',
    revision: '1',
    slug: 'yunnan-sichuan-cross-year',
    title: '滇川跨年慢游',
    startDate: '2025-12-30',
    endDate: '2026-01-03',
    tz: 'Asia/Shanghai',
    intro: '跨年从昆明到大理再飞成都，中间一站私密未公开。',
    cities: ['昆明', '大理', '成都'],
    momentCount: 2,
    mealCount: 1,
    photoCount: 0,
    years: [2025, 2026],
    cover: null,
    articleSlug: null,
    hasDisconnectedGap: true,
    moments: [
      {
        id: 'mom-kunming-start',
        revision: '1',
        kind: 'stop',
        localDay: '2025-12-30',
        tz: 'Asia/Shanghai',
        body: '昆明出发',
        location: { level: 'city', label: '昆明', city: '昆明', lat: 25.0389, lng: 102.7183 },
        meal: null,
        trip: { id: 'trip-yunnan-sichuan-2025', slug: 'yunnan-sichuan-cross-year', title: '滇川跨年慢游' },
        photos: []
      },
      {
        id: 'mom-chengdu-end',
        revision: '1',
        kind: 'stop',
        localDay: '2026-01-03',
        tz: 'Asia/Shanghai',
        body: '成都休整',
        location: { level: 'city', label: '成都', city: '成都', lat: 30.5728, lng: 104.0668 },
        meal: null,
        trip: { id: 'trip-yunnan-sichuan-2025', slug: 'yunnan-sichuan-cross-year', title: '滇川跨年慢游' },
        photos: []
      }
    ],
    legs: []
  }
]

const restaurants = [
  {
    slug: 'laojie-laohua-gulou',
    name: '老街捞化',
    branch: '鼓楼店',
    city: '福州',
    visitCount: 2,
    latestLocalDay: '2026-11-12',
    revisit: 'yes',
    lat: 26.0822,
    lng: 119.3035,
    cover: null,
    recentDishes: ['花蛤捞化', '油条', '招牌捞化'],
    visits: moments.filter(m => m.location?.placeSlug === 'laojie-laohua-gulou'),
    linkedTrips: []
  }
]

function writeJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  })
  res.end(JSON.stringify(body))
}

export function createAtriumLifeFixtureServer() {
  return createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    if (!url.pathname.startsWith(basePath)) {
      writeJson(res, 404, { error: { code: 'not_found', message: 'Not found' } })
      return
    }
    const path = url.pathname.slice(basePath.length)

    if (req.method === 'GET' && path === '/moments') {
      const year = url.searchParams.get('year')
      const kind = url.searchParams.get('kind')
      const filtered = moments.filter(m => {
        if (year && !m.localDay.startsWith(year)) return false
        if (kind && m.kind !== kind) return false
        return true
      })
      writeJson(res, 200, { data: filtered, page: { nextCursor: null, hasMore: false } })
      return
    }

    if (req.method === 'GET' && path.startsWith('/moments/')) {
      const id = decodeURIComponent(path.slice('/moments/'.length))
      if (id === WITHDRAWN_MOMENT_ID) {
        writeJson(res, 404, { error: { code: 'not_found', message: 'Withdrawn' } })
        return
      }
      const found = moments.find(m => m.id === id)
      if (!found) {
        writeJson(res, 404, { error: { code: 'not_found', message: 'Not found' } })
        return
      }
      writeJson(res, 200, { data: found })
      return
    }

    if (req.method === 'GET' && path === '/trips') {
      const summaries = trips.map(({ moments: _m, legs: _l, hasDisconnectedGap: _g, ...rest }) => rest)
      writeJson(res, 200, { data: summaries, page: { nextCursor: null } })
      return
    }

    if (req.method === 'GET' && path.startsWith('/trips/')) {
      const slug = decodeURIComponent(path.slice('/trips/'.length))
      const found = trips.find(t => t.slug === slug || t.id === slug)
      if (!found) {
        writeJson(res, 404, { error: { code: 'not_found', message: 'Not found' } })
        return
      }
      writeJson(res, 200, { data: found })
      return
    }

    if (req.method === 'GET' && path === '/restaurants') {
      const summaries = restaurants.map(({ visits: _v, linkedTrips: _t, ...rest }) => rest)
      writeJson(res, 200, { data: summaries, page: { nextCursor: null } })
      return
    }

    if (req.method === 'GET' && path.startsWith('/restaurants/')) {
      const slug = decodeURIComponent(path.slice('/restaurants/'.length))
      const found = restaurants.find(r => r.slug === slug)
      if (!found) {
        writeJson(res, 404, { error: { code: 'not_found', message: 'Not found' } })
        return
      }
      writeJson(res, 200, { data: found })
      return
    }

    if (req.method === 'GET' && path === '/map') {
      writeJson(res, 200, {
        data: {
          clustered: false,
          years: [2026, 2025],
          places: [
            {
              id: 'place-laojie-laohua-gulou',
              label: '老街捞化（鼓楼店）',
              level: 'place',
              city: '福州',
              slug: 'laojie-laohua-gulou',
              kind: 'meal',
              lat: 26.0822,
              lng: 119.3035,
              count: 2,
              years: [2026],
              months: ['2026-11', '2026-09'],
              monthCounts: [1, 1],
              thumbUrl: null
            }
          ],
          trips: []
        }
      })
      return
    }

    if (req.method === 'GET' && path === '/calendar') {
      const month = url.searchParams.get('month') || '2026-12'
      writeJson(res, 200, {
        data: {
          month,
          days:
            month === '2026-12'
              ? [
                  { localDay: '2026-12-27', count: 1, kinds: ['meal'], cover: null },
                  { localDay: '2026-12-18', count: 1, kinds: ['meal'], cover: null }
                ]
              : []
        }
      })
      return
    }

    if (req.method === 'GET' && path.startsWith('/media/')) {
      const segments = path.slice('/media/'.length).split('/')
      const [momentId, revision, , variant] = segments
      if (
        momentId === WITHDRAWN_MOMENT_ID ||
        revision === '0' ||
        (variant !== 'thumb' && variant !== 'display')
      ) {
        writeJson(res, 404, { error: { code: 'not_found', message: 'Media withdrawn' } })
        return
      }
      res.writeHead(200, {
        'content-type': 'image/png',
        'content-length': String(TINY_PNG.byteLength),
        'cache-control': 'no-store'
      })
      res.end(TINY_PNG)
      return
    }

    writeJson(res, 404, { error: { code: 'not_found', message: 'Not found' } })
  })
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createAtriumLifeFixtureServer()
  server.listen(port, '127.0.0.1', () => {
    console.log('ATRIUM_LIFE_FIXTURE_URL=http://127.0.0.1:' + port + basePath)
  })
  const shutdown = () => server.close(() => process.exit(0))
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
