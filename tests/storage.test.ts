import { describe, expect, it } from 'vitest'
import {
  importImage,
  loadDraft,
  makePicture,
  parseProject,
  saveDraft,
  serializeProject,
  type Project,
} from '../src/storage'

const sample: Project = {
  name: '雪の山 · Céu 🌙',
  settings: { width: 180, height: 120, folds: 9, distance: 750, angle: 45, paper: 'A4', guides: false },
  pictures: [
    { ...makePicture('/art/day.svg'), turn: 3, flip: true, x: 0, zoom: 2.3 },
    makePicture('/art/night.svg'),
  ],
}

const file = (...parts: BlobPart[]) => new File(parts, 'snow.foldscape')
const parse = (patch: Record<string, unknown>) =>
  parseProject(file(JSON.stringify({ format: 'foldscape', version: 1, ...sample, ...patch })))

describe('本地项目格式', () => {
  it('往返保存中文、表情和每张图片的独立裁切', async () => {
    const blob = serializeProject(sample)
    expect(blob.type).toBe('application/json')
    expect(await parseProject(file(blob))).toEqual(sample)
  })

  it('兼容参数边界并舍弃未知字段', async () => {
    const settings = { ...sample.settings, width: 460, height: 65, distance: 450, angle: 55, folds: 24 }
    const pictures = [makePicture('/art/reef.svg'), makePicture('/art/tide.svg')]
    const result = await parse({ pictures, settings: { ...settings, extra: 1 }, unexpected: 'test' })
    expect(result).toEqual({ ...sample, settings, pictures })
  })

  it('拒绝损坏的 JSON、超大文件和未知版本', async () => {
    await expect(parseProject(file('{'))).rejects.toThrow('project')
    await expect(parseProject({ size: 42 * 1024 ** 2 } as File)).rejects.toThrow('project')
    await expect(parse({ version: 2 })).rejects.toThrow('project')
    await expect(parse({ format: 'other' })).rejects.toThrow('project')
    await expect(parse({ name: ' ' })).rejects.toThrow('project')
    await expect(parse({ name: 'test\nname' })).rejects.toThrow('project')
    await expect(parse({ pictures: [sample.pictures[0]] })).rejects.toThrow('project')
  })

  it('不接受越界物理参数或被隐式转换的类型', async () => {
    for (const change of [
      { width: 99 },
      { height: 166 },
      { folds: 5.5 },
      { distance: 2501 },
      { angle: '45' },
      { paper: 'Tabloid' },
      { guides: 'false' },
    ]) {
      await expect(parse({ settings: { ...sample.settings, ...change } })).rejects.toThrow('project')
    }
  })

  it('拒绝非法裁切参数、远程图片、伪造的内置路径和非位图内容', async () => {
    for (const change of [
      { x: -0.1 },
      { y: 1.001 },
      { turn: 2.5 },
      { flip: 1 },
      { zoom: 0.9 },
      { src: 'https://example.org/logo.png' },
      { src: '/art/../art/day.svg' },
      { src: 'data:image/svg+xml;base64,PHN2Zy8+' },
      { src: 'data:image/png;base64,PHN2Zy8+' },
      { src: 'data:image/jpeg;base64,%PDF' },
    ]) {
      const pictures = [{ ...sample.pictures[0], ...change }, sample.pictures[1]]
      await expect(parse({ pictures })).rejects.toThrow('project')
    }
  })
})

describe('位图导入', () => {
  it('拒绝伪装成 JPEG 的 SVG、截断的文件和过大文件', async () => {
    const svg = new File(['<svg></svg>'], 'fake.jpg', { type: 'image/jpeg' })
    await expect(importImage(svg)).rejects.toThrow('imageType')
    await expect(importImage(file(new Uint8Array([255, 216])))).rejects.toThrow('imageType')
    await expect(importImage({ size: 25 * 1024 ** 2 } as File)).rejects.toThrow('imageSize')
  })

  it('在分配画布前按文件头拦截异常像素尺寸', async () => {
    const png = new Uint8Array([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 32, 0, 0, 0, 32, 0, 8, 2, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 73, 69, 78, 68, 0, 0, 0, 0,
    ])
    await expect(importImage(file(png))).rejects.toThrow('imageSize')
  })
})

it('存储不可用时显示可识别的错误，写入队列不会挂起', async () => {
  await expect(saveDraft(sample)).rejects.toThrow('storage')
  await expect(saveDraft(sample)).rejects.toThrow('storage')
  await expect(loadDraft()).rejects.toThrow('storage')
})
