'use client'

import { useEffect, useRef } from 'react'
import { unwrapRing } from '@/lib/life/atlas'
import type { PublicMapResponse } from '@/lib/life/types'

import 'leaflet/dist/leaflet.css'

export default function PublicAtlas({ data, select }: {
  data: PublicMapResponse
  select: (id: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = host.current
    if (!element) return undefined
    let disposed = false
    let cleanup: (() => void) | undefined
    void Promise.all([
      import('leaflet'), import('topojson-client'), import('world-atlas/countries-50m.json')
    ]).then(([L, topo, source]) => {
      if (disposed) return
      const map = L.map(element, { minZoom: 0, zoomSnap: 0.25, maxZoom: 15, maxBounds: [[-86, -190], [86, 190]] })
      const observer = new ResizeObserver(() => map.invalidateSize())
      observer.observe(element)
      cleanup = () => { observer.disconnect(); map.remove() }
      map.attributionControl.addAttribution('Natural Earth')
      const atlas = source.default as unknown as Parameters<typeof topo.feature>[0]
      const countries = topo.feature(atlas, atlas.objects.countries)
      if (countries.type === 'FeatureCollection') {
        for (const { geometry } of countries.features) {
          if (geometry.type === 'Polygon') geometry.coordinates = geometry.coordinates.map(unwrapRing)
          if (geometry.type === 'MultiPolygon') {
            geometry.coordinates = geometry.coordinates.map(polygon => polygon.map(unwrapRing))
          }
        }
      }
      L.geoJSON(countries, {
        style: { fillColor: '#f6f3e9', fillOpacity: 1, color: '#b8c3b7', weight: 0.7 },
        interactive: false
      }).addTo(map)
      const bounds = L.latLngBounds([])
      for (const trip of data.trips) {
        for (const segment of trip.segments) {
          const line = segment.map(([lng, lat]) => L.latLng(lat, lng))
          L.polyline(line, { color: '#317a75', weight: 3 }).addTo(map)
          line.forEach(point => bounds.extend(point))
        }
      }
      for (const place of data.places) {
        const point = L.latLng(place.lat, place.lng)
        bounds.extend(point)
        const label = document.createElement('span')
        label.textContent = place.label
        L.circleMarker(point, {
          radius: 7, color: 'white', weight: 2, fillColor: '#bf522b', fillOpacity: 1
        }).bindTooltip(label, { permanent: data.places.length <= 8, direction: 'top' })
          .on('click', () => select(place.id)).addTo(map)
      }
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 6 })
      else map.fitBounds([[-53, -170], [75, 170]])
    })
    return () => { disposed = true; cleanup?.() }
  }, [data, select])
  return <div ref={host} aria-label="公开足迹地图" className="isolate h-[clamp(320px,55vh,650px)] w-full overflow-hidden rounded-xl" style={{ background: '#dbeaf0' }} />
}
