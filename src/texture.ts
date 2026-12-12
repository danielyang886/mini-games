import { aspect, geometry, mapColumn, offset, type Settings } from './geometry'
import type { Picture, Project } from './storage'
export type Pair = [HTMLImageElement, HTMLImageElement]
export function surface(w: number, h: number) {
  const can = document.createElement('canvas')
  can.width = Math.max(1, Math.round(w))
  can.height = Math.max(1, Math.round(h))
  return can
}
declare const __EMBEDDED__: Record<string, string> | undefined
export const urlOf = (src: string) =>
  src.startsWith('/') ? (typeof __EMBEDDED__ !== 'undefined' ? __EMBEDDED__[src] : '.' + src) : src
export async function loadPair(p: Project): Promise<Pair> {
  const load = async (pic: Picture) => {
    const img = new Image()
    img.src = urlOf(pic.src)
    await img.decode()
    return img
  }
  return Promise.all([load(p.pictures[0]), load(p.pictures[1])])
}
export function coverage(img: HTMLImageElement, pic: Picture, w: number, h: number) {
  const rotated = pic.turn % 2
  const iw = rotated ? img.naturalHeight : img.naturalWidth,
    ih = rotated ? img.naturalWidth : img.naturalHeight
  const k = Math.max(w / iw, h / ih) * pic.zoom
  return { overflowX: Math.max(0, iw * k - w), overflowY: Math.max(0, ih * k - h), k }
}
export function paintCrop(can: HTMLCanvasElement, img: HTMLImageElement, pic: Picture) {
  const { width: w, height: h } = can
  const ctx = can.getContext('2d')!
  const { overflowX, overflowY, k } = coverage(img, pic, w, h)
  ctx.save()
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(w / 2 + overflowX * (0.5 - pic.x), h / 2 + overflowY * (0.5 - pic.y))
  ctx.scale(pic.flip ? -k : k, k)
  ctx.rotate((pic.turn * Math.PI) / 2)
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
  ctx.restore()
}
export function resolution(s: Settings) {
  const width = geometry(s).at(-1)!.u
  return Math.min(
    300,
    Math.floor((7900 * 25.4) / width),
    Math.floor(25.4 * Math.sqrt(15_000_000 / (width * s.height))),
  )
}
export function imageQuality(p: Project, imgs: Pair) {
  const s = p.settings,
    h = s.height / 25.4,
    w = aspect(s) * h
  return Math.floor(
    Math.min(
      resolution(s),
      ...imgs.map((img, i) =>
        p.pictures[i].src.startsWith('/') ? Infinity : 1 / coverage(img, p.pictures[i], w, h).k,
      ),
    ),
  )
}

// 预览和印刷使用同一逆投影。先裁好源图，再逐列采样以保留谷线两边的连续性。
export function texture(p: Project, imgs: Pair, dpi: number) {
  const s = p.settings,
    pts = geometry(s)
  const width = pts.at(-1)!.u
  const out = surface((width * dpi) / 25.4, (s.height * dpi) / 25.4)
  const ctx = out.getContext('2d')!
  const peakRatio = 1 - pts[1].z / s.distance
  const src = surface((out.height * aspect(s)) / peakRatio, out.height / peakRatio)
  const scale = out.width / width
  for (const side of [0, 1]) {
    paintCrop(src, imgs[side], p.pictures[side])
    const eye = s.width / 2 + (side ? 1 : -1) * offset(s)
    for (let j = side; j < pts.length - 1; j += 2) {
      const a = pts[j],
        b = pts[j + 1]
      const start = Math.round(a.u * scale),
        end = Math.round(b.u * scale)
      for (let x = start; x < end; x++) {
        const t = (x - start + 0.5) / (end - start)
        const { fraction, scale: k } = mapColumn(s, a, b, t, eye)
        const h = src.height * peakRatio * k
        const u = Math.min(src.width - 1, Math.max(0, fraction * src.width - 0.5))
        ctx.drawImage(src, u, (src.height - h) / 2, 1, h, x, 0, 1, out.height)
      }
    }
  }
  return out
}
