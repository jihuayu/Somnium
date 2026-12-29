import assert from 'node:assert/strict'
import test from 'node:test'
import { unwrapRing } from '../lib/life/atlas'

test('跨日界线的陆地边界沿短边绘制，同时保留绕极闭环', () => {
  for (const sign of [1, -1]) {
    const ring = [[179 * sign, 68], [-179 * sign, 69], [179 * sign, 70], [179 * sign, 68]]
    assert.deepEqual(unwrapRing(ring)[1], [181 * sign, 69])
  }
  const polar = [[-180, -89], [179, -89], [30, -80], [-120, -80], [-180, -89]]
  assert.deepEqual(unwrapRing(polar), polar)
})
