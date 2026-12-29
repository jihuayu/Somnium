/**
 * Synthetic cross-repo test fixtures aligned to Somnium Life Spec sections 06, 07, 08, 11.
 * Used exclusively by unit/contract tests and the local fixture HTTP server.
 */

import { buildLifeMediaProxyPath } from './routes'
import type {
  AdminGalleryItem,
  AdminImportBatch,
  AdminInboxItem,
  AdminMoment,
  AdminPlace,
  PublicCalendarResponse,
  PublicMapResponse,
  PublicMoment,
  PublicRestaurantDetail,
  PublicRestaurantSummary,
  PublicTripDetail,
  PublicTripSummary
} from './types'

export const FIXTURE_WITHDRAWN_MOMENT_ID = '00000000-0000-4000-8000-000000000404'

const photoNoodle1 = {
  linkId: 'link-noodle-1',
  momentId: 'mom-fuzhou-noodle-1',
  revision: '2',
  width: 1600,
  height: 1200,
  caption: '刚出锅的捞化与卤味',
  alt: '福州捞化一碗',
  thumbUrl: buildLifeMediaProxyPath('mom-fuzhou-noodle-1', '2', 'link-noodle-1', 'thumb'),
  displayUrl: buildLifeMediaProxyPath('mom-fuzhou-noodle-1', '2', 'link-noodle-1', 'display')
}

const photoNoodle2 = {
  linkId: 'link-noodle-2',
  momentId: 'mom-fuzhou-noodle-2',
  revision: '1',
  width: 1200,
  height: 1600,
  caption: '第二次来加了花蛤和油条',
  alt: '加料捞化',
  thumbUrl: buildLifeMediaProxyPath('mom-fuzhou-noodle-2', '1', 'link-noodle-2', 'thumb'),
  displayUrl: buildLifeMediaProxyPath('mom-fuzhou-noodle-2', '1', 'link-noodle-2', 'display')
}

const photoNoodle3 = {
  linkId: 'link-noodle-3',
  momentId: 'mom-fuzhou-noodle-2',
  revision: '1',
  width: 1600,
  height: 1067,
  caption: '街角老店招牌',
  alt: '街角老店外景',
  thumbUrl: buildLifeMediaProxyPath('mom-fuzhou-noodle-2', '1', 'link-noodle-3', 'thumb'),
  displayUrl: buildLifeMediaProxyPath('mom-fuzhou-noodle-2', '1', 'link-noodle-3', 'display')
}

const photoDali = {
  linkId: 'link-dali-1',
  momentId: 'mom-dali-erhai',
  revision: '1',
  width: 1600,
  height: 1067,
  caption: '洱海西岸冬日晨雾',
  alt: '大理洱海晨雾',
  thumbUrl: buildLifeMediaProxyPath('mom-dali-erhai', '1', 'link-dali-1', 'thumb'),
  displayUrl: buildLifeMediaProxyPath('mom-dali-erhai', '1', 'link-dali-1', 'display')
}

export const FIXTURE_PUBLIC_MOMENTS: PublicMoment[] = [
  {
    id: 'mom-fuzhou-fishball',
    revision: '1',
    kind: 'meal',
    localDay: '2026-12-27',
    period: 'evening',
    tz: 'Asia/Shanghai',
    body: '昨晚在福州吃了鱼丸，汤头很清，下次还会去。',
    location: {
      level: 'city',
      label: '福州',
      city: '福州',
      lat: 26.0745,
      lng: 119.2965
    },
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
    id: '66021333-8b5e-4736-85bc-fe20ae5dcc7e',
    revision: '1',
    kind: 'meal',
    localDay: '2026-12-20',
    tz: 'Asia/Shanghai',
    body: '汤很鲜，下次还想来。',
    location: {
      level: 'city',
      label: '大理',
      city: '大理',
      lat: 25.6065,
      lng: 100.2676
    },
    meal: {
      dishes: [{ position: 1, name: '菌菇汤' }],
      revisit: 'yes'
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
    meal: {
      dishes: [{ position: 1, name: '阳春面' }],
      revisit: null
    },
    trip: null,
    photos: []
  },
  {
    id: 'mom-fuzhou-noodle-2',
    revision: '1',
    kind: 'meal',
    localDay: '2026-11-12',
    tz: 'Asia/Shanghai',
    body: '隔了两个月再来吃捞化，记得少放醋果然更合口味。',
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
    photos: [photoNoodle2, photoNoodle3]
  },
  {
    id: 'mom-fuzhou-noodle-1',
    revision: '2',
    kind: 'meal',
    localDay: '2026-09-08',
    tz: 'Asia/Shanghai',
    body: '第一次来鼓楼老街吃捞化，配卤大肠和油饼。',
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
        { position: 1, name: '招牌捞化' },
        { position: 2, name: '卤大肠' }
      ],
      revisit: 'yes',
      partySize: 2,
      totalMinor: 4600,
      currency: 'CNY'
    },
    trip: null,
    photos: [photoNoodle1]
  },
  {
    id: 'mom-kunming-start',
    revision: '1',
    kind: 'stop',
    localDay: '2025-12-30',
    occurredTime: '14:20',
    tz: 'Asia/Shanghai',
    body: '从昆明南站出发，准备一路向西跨年。',
    location: {
      level: 'city',
      label: '昆明',
      city: '昆明',
      lat: 25.0389,
      lng: 102.7183
    },
    meal: null,
    trip: {
      id: 'trip-yunnan-sichuan-2025',
      slug: 'yunnan-sichuan-cross-year',
      title: '滇川跨年慢游'
    },
    photos: []
  },
  {
    id: 'mom-dali-erhai',
    revision: '1',
    kind: 'meal',
    localDay: '2026-01-01',
    occurredTime: '12:10',
    tz: 'Asia/Shanghai',
    body: '新年第一天在洱海边喝热汤、吃烤乳扇。',
    location: {
      level: 'place',
      label: '苍山脚下小馆（古城店）',
      city: '大理',
      placeSlug: 'cangshan-bistro-oldtown',
      branch: '古城店',
      lat: 25.6948,
      lng: 100.1636
    },
    meal: {
      dishes: [
        { position: 1, name: '酸辣鱼' },
        { position: 2, name: '烤乳扇' }
      ],
      revisit: 'yes'
    },
    trip: {
      id: 'trip-yunnan-sichuan-2025',
      slug: 'yunnan-sichuan-cross-year',
      title: '滇川跨年慢游'
    },
    photos: [photoDali]
  },
  {
    id: 'mom-chengdu-end',
    revision: '1',
    kind: 'stop',
    localDay: '2026-01-03',
    tz: 'Asia/Shanghai',
    body: '飞抵成都休整，顺路看了冬日银杏尾巴。',
    location: {
      level: 'city',
      label: '成都',
      city: '成都',
      lat: 30.5728,
      lng: 104.0668
    },
    meal: null,
    trip: {
      id: 'trip-yunnan-sichuan-2025',
      slug: 'yunnan-sichuan-cross-year',
      title: '滇川跨年慢游'
    },
    photos: []
  }
]

export const FIXTURE_PUBLIC_TRIPS: PublicTripDetail[] = [
  {
    id: 'trip-yunnan-sichuan-2025',
    revision: '1',
    slug: 'yunnan-sichuan-cross-year',
    title: '滇川跨年慢游',
    startDate: '2025-12-30',
    endDate: '2026-01-03',
    tz: 'Asia/Shanghai',
    intro: '跨年从昆明到大理再飞成都，中间丽江一站设为私密未公开。',
    cities: ['昆明', '大理', '成都'],
    momentCount: 3,
    mealCount: 1,
    photoCount: 1,
    years: [2025, 2026],
    cover: photoDali,
    articleSlug: null,
    hasDisconnectedGap: true,
    moments: FIXTURE_PUBLIC_MOMENTS.filter(m => m.trip?.id === 'trip-yunnan-sichuan-2025'),
    legs: [
      {
        id: 'leg-km-dl',
        fromMomentId: 'mom-kunming-start',
        toMomentId: 'mom-dali-erhai',
        mode: 'rail',
        source: 'recorded',
        distanceM: 328000,
        geometry: [
          [102.7183, 25.0389],
          [100.1636, 25.6948]
        ],
        position: 1
      }
    ]
  }
]

export const FIXTURE_PUBLIC_TRIP_SUMMARIES: PublicTripSummary[] = FIXTURE_PUBLIC_TRIPS.map(
  ({ moments: _m, legs: _l, hasDisconnectedGap: _g, ...summary }) => summary
)

export const FIXTURE_PUBLIC_RESTAURANTS: PublicRestaurantDetail[] = [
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
    cover: photoNoodle2,
    recentDishes: ['花蛤捞化', '油条', '招牌捞化', '卤大肠'],
    visits: FIXTURE_PUBLIC_MOMENTS.filter(m => m.location?.placeSlug === 'laojie-laohua-gulou'),
    linkedTrips: []
  },
  {
    slug: 'cangshan-bistro-oldtown',
    name: '苍山脚下小馆',
    branch: '古城店',
    city: '大理',
    visitCount: 1,
    latestLocalDay: '2026-01-01',
    revisit: 'yes',
    lat: 25.6948,
    lng: 100.1636,
    cover: photoDali,
    recentDishes: ['酸辣鱼', '烤乳扇'],
    visits: FIXTURE_PUBLIC_MOMENTS.filter(m => m.location?.placeSlug === 'cangshan-bistro-oldtown'),
    linkedTrips: [
      {
        id: 'trip-yunnan-sichuan-2025',
        slug: 'yunnan-sichuan-cross-year',
        title: '滇川跨年慢游'
      }
    ]
  }
]

export const FIXTURE_PUBLIC_RESTAURANT_SUMMARIES: PublicRestaurantSummary[] =
  FIXTURE_PUBLIC_RESTAURANTS.map(({ visits: _v, linkedTrips: _t, ...summary }) => summary)

export const FIXTURE_PUBLIC_MAP: PublicMapResponse = {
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
      thumbUrl: photoNoodle2.thumbUrl
    },
    {
      id: 'city-fuzhou',
      label: '福州',
      level: 'city',
      city: '福州',
      slug: null,
      kind: 'meal',
      lat: 26.0745,
      lng: 119.2965,
      count: 1,
      years: [2026],
      months: ['2026-12'],
      monthCounts: [1],
      thumbUrl: null
    },
    {
      id: 'place-cangshan-bistro',
      label: '苍山脚下小馆（古城店）',
      level: 'place',
      city: '大理',
      slug: 'cangshan-bistro-oldtown',
      kind: 'meal',
      lat: 25.6948,
      lng: 100.1636,
      count: 1,
      years: [2026],
      months: ['2026-01'],
      monthCounts: [1],
      thumbUrl: photoDali.thumbUrl
    },
    {
      id: 'city-kunming',
      label: '昆明',
      level: 'city',
      city: '昆明',
      slug: null,
      kind: 'stop',
      lat: 25.0389,
      lng: 102.7183,
      count: 1,
      years: [2025],
      months: ['2025-12'],
      monthCounts: [1],
      thumbUrl: null
    },
    {
      id: 'city-chengdu',
      label: '成都',
      level: 'city',
      city: '成都',
      slug: null,
      kind: 'stop',
      lat: 30.5728,
      lng: 104.0668,
      count: 1,
      years: [2026],
      months: ['2026-01'],
      monthCounts: [1],
      thumbUrl: null
    }
  ],
  trips: [
    {
      id: 'trip-yunnan-sichuan-2025',
      slug: 'yunnan-sichuan-cross-year',
      title: '滇川跨年慢游',
      startDate: '2025-12-30',
      endDate: '2026-01-03',
      years: [2025, 2026],
      segments: [
        [
          [102.7183, 25.0389],
          [100.1636, 25.6948]
        ]
      ]
    }
  ]
}

export const FIXTURE_CALENDAR_2026_12: PublicCalendarResponse = {
  month: '2026-12',
  days: [
    { localDay: '2026-12-27', count: 1, kinds: ['meal'], cover: null },
    { localDay: '2026-12-20', count: 1, kinds: ['meal'], cover: null },
    { localDay: '2026-12-18', count: 1, kinds: ['meal'], cover: null }
  ]
}

export const FIXTURE_ADMIN_PLACES: AdminPlace[] = [
  {
    id: 'place-uuid-1',
    version: '3',
    slug: 'laojie-laohua-gulou',
    kind: 'restaurant',
    name: '老街捞化',
    branch: '鼓楼店',
    city: '福州',
    address: '鼓楼区某老街 18 号',
    lat: 26.0822,
    lng: 119.3035,
    visitCount: 2
  },
  {
    id: 'd8dba751-6193-4310-9047-c5df8247b575',
    version: '1',
    slug: 'cangshan-bistro-oldtown',
    kind: 'restaurant',
    name: '苍山脚下小馆',
    branch: '古城店',
    city: '大理',
    address: '大理古城人民路',
    lat: 25.6948,
    lng: 100.1636,
    visitCount: 1
  }
]

export const FIXTURE_ADMIN_MOMENTS: AdminMoment[] = [
  {
    id: 'mom-fuzhou-fishball',
    version: '2',
    publishedRevision: '1',
    hasUnpublishedChanges: true,
    tripId: null,
    placeId: null,
    placeName: null,
    placeBranch: null,
    city: '福州',
    kind: 'meal',
    localDay: '2026-12-27',
    occurredAt: null,
    period: 'evening',
    tz: 'Asia/Shanghai',
    timePrecision: 'day',
    sortNo: 10,
    body: '昨晚在福州吃了鱼丸，汤头很清，下次还会去。',
    privateNote: '老板收现金也可以扫码，下次少放胡椒',
    locationPolicy: 'city',
    timePolicy: 'day',
    reviewState: 'recorded_private',
    meal: {
      totalMinor: 3200,
      unitMinor: 1600,
      amountBasis: 'total',
      currency: 'CNY',
      partySize: 2,
      revisit: 'yes',
      pricePublic: false,
      dishes: [{ position: 1, name: '鱼丸' }]
    },
    mediaLinks: [],
    updatedAt: '2026-12-28T00:30:00.000Z'
  }
]

export const FIXTURE_ADMIN_INBOX: AdminInboxItem[] = [
  {
    id: 'inbox-item-1',
    inboxId: 'inbox-batch-1',
    itemKey: 'item-amount-conflict',
    version: '1',
    group: 'amount_conflict',
    state: 'pending',
    rawText: '小票合计 86 元，优惠实付 68 元，口述写了 78 元。',
    receivedAt: '2026-12-27T12:15:00.000Z',
    tz: 'Asia/Shanghai',
    momentId: 'mom-fuzhou-fishball',
    suggestedLocalDay: '2026-12-27',
    suggestedCity: '福州',
    amountConflictOptions: [
      { source: 'receipt', label: '小票合计', totalMinor: 8600, currency: 'CNY' },
      { source: 'receipt', label: '小票实付', totalMinor: 6800, currency: 'CNY' },
      { source: 'user', label: '口述金额', totalMinor: 7800, currency: 'CNY' }
    ],
    fieldSources: { localDay: 'user', totalMinor: 'receipt' },
    lockedFields: []
  },
  {
    id: 'inbox-item-2',
    inboxId: 'inbox-batch-2',
    itemKey: 'item-unlinked-place',
    version: '1',
    group: 'unlinked_place',
    state: 'pending',
    rawText: '在大理那家又吃了菌菇汤，有多个候选分店。',
    receivedAt: '2026-12-27T13:00:00.000Z',
    tz: 'Asia/Shanghai',
    suggestedLocalDay: '2026-12-27',
    suggestedCity: '大理',
    suggestedPlaceName: '苍山脚下小馆',
    candidatePlaces: FIXTURE_ADMIN_PLACES,
    fieldSources: { city: 'user' },
    lockedFields: []
  },
  {
    id: 'inbox-item-3',
    inboxId: 'inbox-batch-3',
    itemKey: 'item-missing-date',
    version: '1',
    group: 'missing_date',
    state: 'pending',
    rawText: '有空想去吃那家海鲜面，或者上周已经吃过了？',
    receivedAt: '2026-12-27T14:00:00.000Z',
    tz: 'Asia/Shanghai',
    suggestedLocalDay: null,
    suggestedCity: '福州',
    fieldSources: { city: 'inferred' },
    lockedFields: []
  },
  {
    id: 'inbox-item-4',
    inboxId: 'inbox-batch-4',
    itemKey: 'item-possible-dup',
    version: '1',
    group: 'possible_duplicate',
    state: 'pending',
    rawText: '12月27日晚福州鱼丸 32 元（疑似与已有记录重复）',
    receivedAt: '2026-12-27T15:00:00.000Z',
    tz: 'Asia/Shanghai',
    duplicateOfMomentId: 'mom-fuzhou-fishball',
    suggestedLocalDay: '2026-12-27',
    suggestedCity: '福州',
    fieldSources: { localDay: 'user' },
    lockedFields: []
  },
  {
    id: 'inbox-item-5',
    inboxId: 'inbox-batch-5',
    itemKey: 'item-photo-failed',
    version: '1',
    group: 'photo_failed',
    state: 'pending',
    rawText: '上传的 HEIC 原图转码失败，可点击单张重试。',
    receivedAt: '2026-12-27T16:00:00.000Z',
    tz: 'Asia/Shanghai',
    failedAssetId: 'asset-failed-1',
    errorMessage: 'IMAGE_DECODE_FAILED: unsupported codec',
    fieldSources: {},
    lockedFields: []
  }
]

export const FIXTURE_GALLERY_ITEMS: AdminGalleryItem[] = [
  {
    galleryId: 'gal-erhai-001',
    title: '洱海冬日晨雾',
    thumbUrl: photoDali.thumbUrl,
    width: 1600,
    height: 1067,
    takenAt: '2026-01-01T08:15:00+08:00',
    available: true
  }
]

export const FIXTURE_IMPORT_BATCH: AdminImportBatch = {
  id: 'import-batch-yunnan',
  status: 'ready',
  cameraOffsetsSec: {
    'Sony ILCE-7M3': -120,
    'RICOH GR IIIx': 45
  },
  gapMinutes: 90,
  distanceKm: 2,
  candidates: [
    {
      candidateKey: 'cand-day1-dali',
      localDay: '2026-01-01',
      cameraModel: 'Sony ILCE-7M3',
      photoCount: 6,
      suggestedTitle: '洱海西岸与古城午餐',
      suggestedCity: '大理',
      suggestedKind: 'meal',
      hasGps: false,
      lockedFields: ['suggestedCity'],
      warning: '缺少 GPS 坐标，请人工确认地点'
    }
  ]
}
