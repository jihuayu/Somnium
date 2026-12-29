// Leaflet 按平面坐标连线。跨越日界线时选择离前一点最近的经度副本。
// 环绕极点的闭环无法如此展开，保留原有的极区边界。
export function unwrapRing(ring: number[][]) {
  let previous = ring[0]?.[0]
  const result = ring.map(([lng, lat]) => {
    previous = lng + 360 * Math.round((previous - lng) / 360)
    return [previous, lat]
  })
  return previous === ring[0]?.[0] ? result : ring
}
