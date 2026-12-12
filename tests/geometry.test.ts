import { describe, it, expect } from 'vitest'
import { defaults, geometry, mapColumn, offset } from '../src/geometry'

describe('折纸光学模型', () => {
  it('边界组合在两个观察位均能无缝覆盖整幅图，另一个面的投影宽度为零', () => {
    for (const width of [100, 180, 460])
      for (const distance of [450, 750, 2500])
        for (const angle of [35, 45, 55])
          for (const folds of [4, 9, 24]) {
            const s = { ...defaults, width, distance, angle, folds }
            const points = geometry(s)
            expect(points).toHaveLength(2 * folds + 1)
            for (let i = 0; i < 2 * folds; i++) {
              const a = points[i],
                b = points[i + 1]
              expect(b.x).toBeGreaterThan(a.x)
              expect(b.u - a.u).toBeCloseTo(Math.hypot(b.x - a.x, b.z - a.z), 10)
              const eye = width / 2 + (i % 2 ? 1 : -1) * offset(s)
              for (const t of [0, 0.25, 0.5, 0.75, 1]) {
                const { fraction, scale } = mapColumn(s, a, b, t, eye)
                const wrong = mapColumn(s, a, b, t, width - eye)
                expect(wrong.fraction).toBeCloseTo(Math.floor((i + 1) / 2) / folds, 10)
                expect(scale).toBeGreaterThanOrEqual(1)
                if (t === 0 || t === 1) expect(fraction).toBeCloseTo((Math.floor(i / 2) + t) / folds, 10)
                const x = a.x + t * (b.x - a.x),
                  z = a.z + t * (b.z - a.z)
                expect(eye + (fraction * width - eye) * (1 - z / distance)).toBeCloseTo(x, 10)
              }
            }
          }
  })
  it('纸面左右对称，基准宽度和峰深正确', () => {
    const pts = geometry(defaults)
    expect(pts.at(-1)?.u).toBeCloseTo(253.041, 0)
    expect(pts[1].z).toBeCloseTo(9.8684, 4)
    for (const [i, p] of pts.entries()) expect(p.x + pts.at(-1 - i)!.x).toBeCloseTo(180, 9)
  })
})
