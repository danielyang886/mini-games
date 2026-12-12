import type { Settings } from './geometry'

export type Picture = {
  src: string
  zoom: number
  x: number
  y: number
  turn: number
  flip: boolean
}

export type Project = {
  name: string
  settings: Settings
  pictures: [Picture, Picture]
}

const MiB = 1024 * 1024
const maxEdge = 4096
const maxEncoded = 15 * MiB
const presets = new Set(['day', 'night', 'reef', 'tide', 'dune', 'dusk'].map((n) => '/art/' + n + '.svg'))

export function makePicture(src: string): Picture {
  return { src, x: 0.5, y: 0.5, zoom: 1, turn: 0, flip: false }
}

function check(ok: unknown, code = 'project'): asserts ok {
  if (!ok) throw new Error(code)
}

// 先读取文件头，拒绝超大画布和动画，再交给浏览器解码。扩展名和 MIME 均不作为凭据。
function inspect(buffer: ArrayBuffer, embedded: boolean) {
  const data = new DataView(buffer)
  const u8 = (i: number) => data.getUint8(i)
  const u16 = (i: number) => data.getUint16(i)
  const u32 = (i: number) => data.getUint32(i)
  const tag = (i: number) => String.fromCharCode(u8(i), u8(i + 1), u8(i + 2), u8(i + 3))
  const size = (type: string, w: number, h: number) => {
    check(w && h, 'imageType')
    const edge = embedded ? maxEdge : 16384
    check(w <= edge && h <= edge && w * h <= 50_000_000, 'imageSize')
    return type
  }
  if (u32(0) === 0x89504e47 && u32(4) === 0x0d0a1a0a && tag(12) === 'IHDR') {
    for (let p = 8; p + 12 <= data.byteLength; p += 12 + u32(p)) {
      const type = tag(p + 4)
      check(type !== 'acTL' && (!embedded || type !== 'eXIf'), 'imageType')
      if (type === 'IEND' && p + 12 === data.byteLength) {
        return size('image/png', u32(16), u32(20))
      }
    }
  }
  if (u16(0) === 0xffd8 && u16(data.byteLength - 2) === 0xffd9) {
    // 跳过 JPEG 元数据等可变长度段，读 SOF 的像素尺寸。
    for (let p = 2; p + 8 < data.byteLength && u8(p) === 0xff;) {
      while (u8(p) === 0xff) p++
      const marker = u8(p++)
      const length = u16(p)
      check(length >= 2 && p + length <= data.byteLength, 'imageType')
      check(!embedded || marker !== 0xe1, 'imageType')
      if ([0xc0, 0xc1, 0xc2].includes(marker)) return size('image/jpeg', u16(p + 5), u16(p + 3))
      p += length
    }
  }
  if (!embedded && tag(0) === 'RIFF' && tag(8) === 'WEBP') {
    switch (tag(12)) {
      case 'VP8 ':
        return size('image/webp', data.getUint16(26, true) & 0x3fff, data.getUint16(28, true) & 0x3fff)
      case 'VP8L': {
        const bits = data.getUint32(21, true)
        return size('image/webp', (bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1)
      }
      case 'VP8X': {
        check(!(u8(20) & 2), 'imageType')
        const dim = (i: number) => data.getUint16(i, true) + (u8(i + 2) << 16) + 1
        return size('image/webp', dim(24), dim(27))
      }
    }
  }
  throw new Error('imageType')
}

async function decode(blob: Blob) {
  const image = new Image()
  const url = URL.createObjectURL(blob)
  try {
    image.src = url
    await image.decode()
    check(image.naturalWidth && image.naturalHeight, 'imageType')
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

function encode(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('imageType'))), type, quality)
  })
}

function dataURL(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onabort = reader.onerror = () => reject(new Error('imageType'))
    reader.readAsDataURL(blob)
  })
}

export async function importImage(file: File): Promise<Picture> {
  check(file.size <= 24 * MiB, 'imageSize')
  try {
    const type = inspect(await file.arrayBuffer(), false)
    // 现代浏览器将 EXIF 朝向计入自然尺寸和 drawImage，重新编码后不再携带原始元数据。
    const image = await decode(file.slice(0, file.size, type))
    const { naturalWidth: w, naturalHeight: h } = image
    check(w * h <= 50_000_000 && Math.max(w, h) <= 16384, 'imageSize')
    const scale = Math.min(1, maxEdge / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    try {
      const ctx = canvas.getContext('2d', { alpha: false })
      check(ctx, 'imageType')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const lossless = type === 'image/png' && file.size <= 5 * MiB
      let blob = await encode(canvas, lossless ? 'image/png' : 'image/jpeg', 0.94)
      if (blob.size > maxEncoded) blob = await encode(canvas, 'image/jpeg', 0.84)
      check(blob.size <= maxEncoded, 'imageSize')
      return makePicture(await dataURL(blob))
    } finally {
      canvas.width = canvas.height = 0
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'imageSize') throw error
    throw new Error('imageType')
  }
}

function record(value: unknown): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value))
}

function within(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && n >= min && n <= max
}

function picture(value: unknown): Picture {
  record(value)
  const { src, x, y, zoom, turn, flip } = value
  check(typeof src === 'string' && (presets.has(src) || /^data:image\/(jpeg|png);base64,/.test(src)))
  check(within(x, 0, 1) && within(y, 0, 1) && within(zoom, 1, 5))
  check(within(turn, 0, 3) && Number.isInteger(turn) && typeof flip === 'boolean')
  return { src, x, y, zoom, turn, flip }
}

// 只取已识别的字段，避免把项目文件中的任意键扩散到编辑器状态。
function project(value: unknown): Project {
  record(value)
  const { name, settings, pictures } = value
  check(typeof name === 'string' && name.trim() && name.length <= 120 && !/[\x00-\x1f\x7f]/.test(name))
  check(Array.isArray(pictures) && pictures.length === 2)
  record(settings)
  const { width, height, folds, distance, angle, paper, guides } = settings
  check(within(width, 100, 460) && within(height, 65, 165))
  check(within(folds, 4, 24) && Number.isInteger(folds))
  check(within(distance, 450, 2500) && within(angle, 35, 55))
  check((paper === 'A4' || paper === 'A3' || paper === 'Letter') && typeof guides === 'boolean')
  return {
    name,
    settings: { width, height, folds, distance, angle, paper, guides },
    pictures: [picture(pictures[0]), picture(pictures[1])],
  }
}

async function verifyRaster(src: string) {
  if (presets.has(src)) return
  const data = src.slice(src.indexOf(',') + 1)
  check(data.length <= (maxEncoded * 4) / 3 && data.length % 4 === 0 && !/[^A-Za-z0-9+/=]/.test(data))
  const bytes = atob(data)
  const buffer = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) buffer[i] = bytes.charCodeAt(i)
  const type = inspect(buffer.buffer, true)
  check(src.startsWith('data:' + type + ';'))
  const image = await decode(new Blob([buffer], { type }))
  check(image.naturalHeight <= maxEdge && image.naturalWidth <= maxEdge)
}

async function restore(value: unknown) {
  record(value)
  check(value.format === 'foldscape' && value.version === 1)
  const result = project(value)
  for (const { src } of result.pictures) await verifyRaster(src)
  return result
}

function snapshot(p: Project) {
  return { format: 'foldscape', version: 1, ...project(p) }
}

export async function parseProject(file: File): Promise<Project> {
  check(file.size <= 41 * MiB)
  try {
    return await restore(JSON.parse(await file.text()))
  } catch {
    throw new Error('project')
  }
}

export function serializeProject(p: Project): Blob {
  return new Blob([JSON.stringify(snapshot(p))], { type: 'application/json' })
}

let connection: IDBDatabase | undefined
function openDatabase() {
  if (connection) return Promise.resolve(connection)
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('foldscape', 1)
    let blocked = false
    request.onupgradeneeded = () => request.result.createObjectStore('drafts')
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      blocked = true
      reject(new Error('storage'))
    }
    request.onsuccess = () => {
      if (blocked) request.result.close()
      else {
        const db = request.result
        connection = db
        db.onversionchange = db.onclose = () => {
          if (connection === db) connection = undefined
          db.close()
        }
        resolve(db)
      }
    }
  })
}

async function transaction(value?: ReturnType<typeof snapshot>): Promise<unknown> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('drafts', value ? 'readwrite' : 'readonly')
    const store = tx.objectStore('drafts')
    const request = value ? store.put(value, 'latest') : store.get('latest')
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error)
  })
}

// 入队时截取快照，按调用顺序等事务提交。一次失败不应阻断后续保存。
let writes = Promise.resolve()

export async function saveDraft(p: Project): Promise<void> {
  const value = snapshot(p)
  const task = writes.then(() => transaction(value))
  writes = task.then(
    () => {},
    () => {},
  )
  try {
    await task
  } catch {
    throw new Error('storage')
  }
}

export async function loadDraft(): Promise<Project | null> {
  try {
    await writes
    const value = await transaction()
    return value === undefined ? null : await restore(value)
  } catch {
    throw new Error('storage')
  }
}
