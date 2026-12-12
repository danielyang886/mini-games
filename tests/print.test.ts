import { describe, expect, it } from 'vitest'
import { defaults, geometry, type Settings } from '../src/geometry'
import { pageCount, planPrint, sheetDrawing } from '../src/print'

const media = ['A4', 'Letter', 'A3'] as const

describe('打印套件', () => {
  it('默认纸样及等比定位尺同页，纸张尺寸正确', () => {
    for (const paper of media) {
      const s = { ...defaults, paper }
      const plan = planPrint(s)
      expect([plan.width, plan.height]).toEqual(
        {
          A4: [297, 210],
          A3: [420, 297],
          Letter: [279.4, 215.9],
        }[paper],
      )
      expect(pageCount(s)).toBe(1)
      expect(plan.pages[0].jigs).toHaveLength(1)
      const { image, lines } = sheetDrawing(s, plan, 'zh', 0)
      expect(image?.w).toBeCloseTo(253.04, 2)
      expect(image?.h).toBe(120)
      expect(lines.some((l) => l.y1 === l.y2 && l.x2 - l.x1 === 50)).toBe(true)
    }
  })

  it('不同距离、折数、纸张及边界尺寸均不缩放、不跨峰拆页、不丢失像素列', () => {
    for (const paper of media)
      for (const width of [100, 280, 460]) {
        for (const height of [65, 165])
          for (const angle of [35, 55]) {
            for (const distance of [450, 2500])
              for (const folds of [4, 5, 13, 24]) {
                const s: Settings = { ...defaults, paper, width, height, angle, distance, folds }
                const plan = planPrint(s)
                let lastArt = 0
                let lastJig = 0
                let lastPixel = 0
                let actual = 0
                for (const [i, page] of plan.pages.entries()) {
                  const drawing = sheetDrawing(s, plan, 'pt', i)
                  expect(
                    drawing.lines.every(
                      (l) =>
                        [l.x1, l.x2].every((x) => x >= 10 && x <= plan.width - 10) &&
                        [l.y1, l.y2].every((y) => y >= 8 && y <= plan.height - 8),
                    ),
                  ).toBe(true)
                  if (page.art) {
                    const image = drawing.image!
                    expect(page.art.start).toBe(lastArt)
                    expect(page.art.end % 2).toBe(0)
                    lastArt = page.art.end
                    expect(Math.round(image.from * 5607)).toBe(lastPixel)
                    lastPixel = Math.round(image.to * 5607)
                    expect(image.x).toBeGreaterThanOrEqual(13 - 1e-8)
                    expect(image.y).toBeGreaterThanOrEqual(22.5 - 1e-8)
                    expect(image.h).toBe(height)
                    actual += image.w
                    expect(
                      drawing.lines.every(
                        (l) => Math.max(l.y1, l.y2) <= image.y || Math.min(l.y1, l.y2) >= image.y + image.h,
                      ),
                    ).toBe(true)
                  }
                  for (const jig of page.jigs) {
                    expect(jig.start).toBe(lastJig)
                    expect(jig.end % 2).toBe(0)
                    lastJig = jig.end
                  }
                }
                expect(lastPixel).toBe(5607)
                expect(lastArt).toBe(2 * folds)
                expect(lastJig).toBe(2 * folds)
                expect(actual).toBeCloseTo(geometry(s).at(-1)!.u, 8)
              }
          }
      }
  })

  it('经偏移的定位尺与实际纸面逐段等长，峰线均朝向观众', () => {
    const s = { ...defaults, width: 460, angle: 35, folds: 4, distance: 450, height: 165 }
    const plan = planPrint(s)
    expect(plan.pages).toHaveLength(5)
    expect(plan.pages.at(-1)?.jigs).toHaveLength(2)
    const edges = plan.pages
      .flatMap((_, i) => sheetDrawing(s, plan, 'en', i).lines)
      .filter((l) => l.x2 - l.x1 > 4 && Math.abs(l.y2 - l.y1) > 2)
    expect(edges).toHaveLength(s.folds * 2)
    for (const [i, edge] of edges.entries()) {
      const a = plan.points[i],
        b = plan.points[i + 1]
      expect(edge.x2 - edge.x1).toBeCloseTo(b.x - a.x, 9)
      expect(edge.y2 - edge.y1).toBeCloseTo(b.z - a.z, 9)
      expect(Math.hypot(edge.x2 - edge.x1, edge.y2 - edge.y1)).toBeCloseTo(b.u - a.u, 9)
    }
  })

  it('可通过收紧留白节省纸张时，仍保留足尺图像和定位尺', () => {
    const s = { ...defaults, height: 129 }
    const plan = planPrint(s)
    expect(plan.pages).toHaveLength(1)
    expect(plan.pages[0].jigs).toHaveLength(1)
    expect(sheetDrawing(s, plan, 'pt', 0).image?.h).toBe(s.height)
    expect(plan.pages[0].jigs[0].end).toBe(2 * s.folds)
  })

  it('启用画内折线时，虚线与各个折点重合，谷折拼缝不重复标注', () => {
    const s = { ...defaults, width: 460, guides: true }
    const plan = planPrint(s)
    expect(plan.artCount).toBeGreaterThan(1)
    for (const [i, page] of plan.pages.entries()) {
      if (!page.art) continue
      const { image, lines } = sheetDrawing(s, plan, 'zh', i)
      const marks = lines.filter((l) => l.y2 - l.y1 === s.height && l.color !== '#ffffff')
      const { start, end } = page.art
      expect(marks).toHaveLength(end - start - 1)
      for (const [j, mark] of marks.entries()) {
        expect(mark.x1).toBe(mark.x2)
        expect(mark.x1 - image!.x).toBeCloseTo(plan.points[start + j + 1].u - plan.points[start].u, 9)
        expect(mark.dash.length).toBe(j % 2 ? 2 : 4)
      }
    }
  })

  it('不静默缩小超出范围的纸样', () => {
    expect(() => planPrint({ ...defaults, height: 166 })).toThrow(RangeError)
    expect(() => planPrint({ ...defaults, width: 460, folds: 1 })).toThrow(RangeError)
  })
})
