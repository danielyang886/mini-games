import { geometry, offset, type Lang, type Point, type Settings } from './geometry'

// 全部布局都以毫米为单位，从纸张左上角计算。预览与 PDF 共用同一份制图指令。
const papers = { A4: [297, 210], A3: [420, 297], Letter: [279.4, 215.9] } as const
const mm = 72 / 25.4
const marginX = 13
const marginY = 22.5
const gap = 7
const instructions = 12
const ink = '#172430'
const muted = '#465568'
const ridge = '#c43c29'
const trough = '#12659a'

type Span = { start: number; end: number; number: number }
type Sheet = { art?: Span; jigs: Span[] }

// 只允许在谷折处分纸。先最小化页数，再最小化宽度平方和，以免留下难以拼接的窄条。
function partition(points: Point[], axis: 'x' | 'u', limit: number): Span[] {
  const best = [{ pages: 0, cost: 0, prev: -1 }]
  for (let end = 2; end < points.length; end += 2) {
    let choice = { pages: Infinity, cost: Infinity, prev: -1 }
    for (let start = end - 2; start >= 0; start -= 2) {
      const length = points[end][axis] - points[start][axis]
      if (length > limit + 1e-8) break
      const prev = best[start / 2]
      const pages = prev.pages + 1
      const cost = prev.cost + length ** 2
      if (pages < choice.pages || (pages === choice.pages && cost < choice.cost)) {
        choice = { pages, cost, prev: start }
      }
    }
    if (choice.prev < 0) throw new RangeError('A full pleat does not fit this sheet')
    best.push(choice)
  }
  const spans: Span[] = []
  for (let end = points.length - 1; end > 0;) {
    const { prev, pages } = best[end / 2]
    spans.unshift({ start: prev, end, number: pages })
    end = prev
  }
  return spans
}

export function planPrint(s: Settings) {
  const [width, height] = papers[s.paper]
  const points = geometry(s)
  const depth = Math.max(...points.map((p) => p.z))
  const available = height - 2 * marginY
  if (s.height > available) throw new RangeError('Artwork too tall')
  const art = partition(points, 'u', width - 2 * marginX)
  const jigs = partition(points, 'x', width - 2 * marginX)
  const pages: Sheet[] = art.map((part) => ({ art: part, jigs: [] }))
  // 缩减标题留白可省纸时才压紧排版，纸样和定位尺本身始终不缩放。
  const positions = (pitch: number, withArt: boolean) => {
    const room = available - instructions - (withArt ? s.height + gap : 0)
    return Math.max(0, Math.floor(room / pitch))
  }
  let padding = 14
  let extraPages = Infinity
  for (let p = 14; p >= 7; p--) {
    const remaining = Math.max(0, jigs.length - art.length * positions(depth + p, true))
    const extra = Math.ceil(remaining / positions(depth + p, false))
    if (extra < extraPages) {
      extraPages = extra
      padding = p
    }
  }
  const jigPitch = depth + padding
  // 定位尺上方的标题、两侧接缝标记及底部说明都留在打印安全区。
  let next = 0
  for (let i = 0; next < jigs.length; i++) {
    if (!pages[i]) pages.push({ jigs: [] })
    const count = positions(jigPitch, Boolean(pages[i].art))
    if (!pages[i].art && count < 1) throw new RangeError('Jig too tall')
    if (count > 0) {
      pages[i].jigs = jigs.slice(next, next + count)
      next += pages[i].jigs.length
    }
  }
  return { width, height, points, pages, jigPitch, padding, artCount: art.length, jigCount: jigs.length }
}

export function pageCount(s: Settings) {
  return planPrint(s).pages.length
}

const copy = {
  en: {
    size: 'Actual size 100%  ·  Single-sided',
    part: 'Print',
    score: 'Score between matching marks before trimming.',
    join: 'Score, trim, then tape edges together in order from behind. Fold seams as valleys.',
    cut: 'Trim corners',
    peak: 'Mountain · toward you',
    valley: 'Valley · away from you',
    jig: 'Alignment strip',
    guide: 'Top view   /   Front edge below',
    align: 'Stand the print on the zigzag with the peaks facing you.',
    assemble: 'Join strips edge to edge in order. Stand the print on the zigzag with the peaks facing you.',
    view: (d: number, x: number) =>
      `At mid-height, move ${d} mm straight back from the center, then ${x} mm left for A or right for B.`,
  },
  zh: {
    size: '实际大小 100%  ·  单面打印',
    part: '画面',
    score: '先对准上下标记压出折痕，再沿四角裁切。',
    join: '先压痕再裁切。按顺序对齐边缘，在背面用胶带拼接。接缝处谷折。',
    cut: '裁切角标',
    peak: '山折 · 朝向自己',
    valley: '谷折 · 远离自己',
    jig: '定位尺',
    guide: '俯视图   /   下方朝向观众',
    align: '把折纸画立在锯齿线上，让山折棱朝向自己。',
    assemble: '定位尺按序对齐拼接。把折纸画立在锯齿线上，让山折棱朝向自己。',
    view: (d: number, x: number) =>
      `与画心保持同一高度，从画心垂直后退 ${d} mm，再向左平移 ${x} mm 看 A，向右平移 ${x} mm 看 B。`,
  },
  pt: {
    size: 'Tamanho real 100%  ·  Só frente',
    part: 'Imagem',
    score: 'Vinque entre as marcas correspondentes antes de cortar.',
    join: 'Vinque, corte e una as bordas em ordem com fita no verso. Dobre as emendas em vale.',
    cut: 'Marcas de corte',
    peak: 'Montanha · para você',
    valley: 'Vale · para trás',
    jig: 'Guia de alinhamento',
    guide: 'Vista de cima   /   Frente embaixo',
    align: 'Coloque a imagem em pé sobre o zigue-zague com os picos voltados para você.',
    assemble:
      'Una as guias em ordem, borda a borda. Apoie a imagem no zigue-zague com os picos voltados para você.',
    view: (d: number, x: number) =>
      `Na altura do centro, recue ${d} mm em linha reta. Desloque-se ${x} mm à esquerda para ver A ou à direita para ver B.`,
  },
}

type Line = { x1: number; y1: number; x2: number; y2: number; color: string; weight: number; dash: number[] }
type Label = {
  x: number
  y: number
  text: string
  max: number
  size: number
  bold: boolean
  color: string
  align: 'left' | 'center' | 'right'
}
type Artwork = { x: number; y: number; w: number; h: number; from: number; to: number }
type Plan = ReturnType<typeof planPrint>

export function sheetDrawing(s: Settings, plan: Plan, lang: Lang, index: number) {
  const { width: w, height: h, points, jigPitch, padding, pages, jigCount, artCount } = plan
  const { art, jigs } = pages[index]
  const t = copy[lang]
  const lines: Line[] = []
  const labels: Label[] = []
  let image: Artwork | undefined
  function line(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color = ink,
    weight = 0.22,
    dash: number[] = [],
  ) {
    lines.push({ x1, y1, x2, y2, color, weight, dash })
  }
  function label(
    x: number,
    y: number,
    text: string,
    max: number,
    size = 3.2,
    bold = false,
    color = ink,
    align: Label['align'] = 'center',
  ) {
    labels.push({ x, y, text, max, size, bold, color, align })
  }
  // 山折和谷折分别使用尖峰、凹谷图形，黑白打印时仍能分辨。
  function symbol(x: number, y: number, peak: boolean, scale = 1) {
    const d = (peak ? 1 : -1) * scale * 0.7
    const color = peak ? ridge : trough
    line(x - scale * 0.85, y + d, x, y - d, color, 0.34)
    line(x + scale * 0.85, y + d, x, y - d, color, 0.34)
    if (peak) line(x - scale * 0.85, y + d, x + scale * 0.85, y + d, color, 0.34)
  }
  function trim(x: number, y: number, dx: number, dy: number) {
    line(x + 0.35 * dx, y, x + 2.8 * dx, y)
    line(x, y + 0.35 * dy, x, y + 3.8 * dy)
  }
  const header = 12.8
  label(13, header, 'Foldscape', 27, 4.4, true, ink, 'left')
  line(41, header - 1.8, 41, header + 1.8, muted)
  label(45, header, `${index + 1} / ${pages.length}`, 14, 3.4, true, ink, 'left')
  label(w - 13, header, `${s.paper}   ·   ${t.size}`, 65, 3.1, true, muted, 'right')
  const heading = art
    ? `${t.part} ${art.number}/${artCount}    ·    ${artCount > 1 ? t.join : t.score}`
    : t.jig
  label((w - 19) / 2, header, heading, w - 146, 3.1, false, muted)

  const foot = h - 12.8
  trim(16, foot + 1.3, -1, -1)
  label(19, foot, t.cut, 39, 3.1, false, ink, 'left')
  symbol(62, foot, true, 1.8)
  label(67, foot, t.peak, 49, 3.1, false, ridge, 'left')
  symbol(122, foot, false, 1.8)
  label(127, foot, t.valley, 49, 3.1, false, trough, 'left')
  label(w - 68, foot, '50 mm', 17, 3.1, true, ink, 'right')
  line(w - 63, foot, w - 13, foot, ink, 0.3)
  for (let i = 0; i <= 10; i++) {
    const x = w - 63 + i * 5
    const delta = i % 2 ? 0.8 : 1.8
    line(x, foot - delta, x, foot + delta)
  }

  const jigSpace = jigs.length ? jigs.length * jigPitch + instructions : 0
  const total = (art ? s.height + (jigs.length ? gap : 0) : 0) + jigSpace
  let y = (h - total) / 2
  if (art) {
    const first = points[art.start].u
    const last = points[art.end].u
    const length = points[points.length - 1].u
    const left = (w - (last - first)) / 2
    image = { x: left, y, w: last - first, h: s.height, from: first / length, to: last / length }
    const bottom = y + s.height
    for (const dir of [-1, 1]) {
      const x = dir === -1 ? left : left + image.w
      trim(x, y, dir, -1)
      trim(x, bottom, dir, 1)
    }
    for (let i = art.start + 1; i < art.end; i++) {
      const x = left + points[i].u - first
      const peak = i % 2 === 1
      const color = peak ? ridge : trough
      for (const dir of [-1, 1]) {
        const edge = dir === -1 ? y : bottom
        symbol(x, edge + dir * 3.9, peak)
        line(x, edge + dir * 0.15, x, edge + dir * 2.5, color)
      }
      if (s.guides) {
        const dash = peak ? [2, 1, 0.45, 1] : [1, 1]
        line(x, y, x, bottom, '#ffffff', 0.36, dash)
        line(x, y, x, bottom, color, 0.16, dash)
      }
    }
    y = bottom + gap
  }

  // 定位尺必须直接使用各个顶点的 x、z 坐标，近距离观看时峰点并非居中。
  for (const jig of jigs) {
    const start = points[jig.start].x
    const end = points[jig.end].x
    const left = (w - (end - start)) / 2
    const top = y + 1 + (4 * padding) / 7
    label(
      w / 2,
      y + padding / 6,
      `${t.jig} ${jig.number}/${jigCount}    ·    ${(end - start).toFixed(1)} mm    ·    ${t.guide}`,
      w - 30,
      3.4,
      true,
    )
    const base = y + jigPitch - padding / 7
    for (const x of [left, left + end - start]) line(x, top - padding / 7, x, base, ink, 0.16, [1, 0.55])
    line(left, top, left + end - start, top, muted, 0.12, [0.7, 0.8])
    for (let i = jig.start; i < jig.end; i++) {
      const a = points[i]
      const b = points[i + 1]
      line(left + a.x - start, top + a.z, left + b.x - start, top + b.z, ink, 0.34)
    }
    y += jigPitch
  }
  if (jigs.length) {
    label(w / 2, y + 3.2, jigCount > 1 ? t.assemble : t.align, w - 30, 3.25, true)
    label(w / 2, y + 9, t.view(s.distance, Math.round(offset(s))), w - 30, 3.1, false, muted)
  }
  return { image, lines, labels }
}

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  return ctx
}

// 字形只在小标签内栅格化，确保系统中文字体可用，折线与量尺仍保持矢量精度。
function rasterLabel(label: Label) {
  const scale = 16
  const ctx = surface((label.max + 1) * scale, label.size * 1.45 * scale)
  const w = ctx.canvas.width / scale
  const h = ctx.canvas.height / scale
  const dx = label.align === 'left' ? 0.5 : label.align === 'center' ? w / 2 : w - 0.5
  ctx.font = `${label.bold ? 700 : 400} ${label.size * scale}px Arial, "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.textAlign = label.align
  ctx.textBaseline = 'middle'
  ctx.fillStyle = label.color
  ctx.fillText(label.text, dx * scale, (h / 2) * scale, label.max * scale)
  return { canvas: ctx.canvas, w, h, x: label.x - dx, y: label.y - h / 2 }
}

function crop(flat: HTMLCanvasElement, image: Artwork) {
  // 相邻页的取样边界使用同一个取整值，避免重复或漏掉接缝像素。
  const x = Math.round(image.from * flat.width)
  const width = Math.round(image.to * flat.width) - x
  return { x, width }
}

export function previewPage(s: Settings, flat: HTMLCanvasElement, lang: Lang, index: number) {
  const plan = planPrint(s)
  const { image, labels, lines } = sheetDrawing(s, plan, lang, index)
  const factor = 1400 / plan.width
  const ctx = surface(1400, factor * plan.height)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.scale(factor, factor)
  ctx.imageSmoothingQuality = 'high'
  if (image) {
    const { x, width } = crop(flat, image)
    ctx.drawImage(flat, x, 0, width, flat.height, image.x, image.y, image.w, image.h)
  }
  for (const { x1, y1, x2, y2, color, weight, dash } of lines) {
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.setLineDash(dash)
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  for (const l of labels) {
    const label = rasterLabel(l)
    ctx.drawImage(label.canvas, label.x, label.y, label.w, label.h)
    label.canvas.width = 0
  }
  return ctx.canvas
}

async function imageBytes(flat: HTMLCanvasElement, image: Artwork) {
  const { x, width } = crop(flat, image)
  let tile = flat
  if (width !== flat.width) {
    const ctx = surface(width, flat.height)
    ctx.drawImage(flat, x, 0, width, flat.height, 0, 0, width, flat.height)
    tile = ctx.canvas
  }
  // 分页编码，避免在移动端为每一页解码整张超宽大图。
  const blob = await new Promise<Blob | null>((resolve) => tile.toBlob(resolve, 'image/jpeg', 0.98))
  if (tile !== flat) tile.width = 0
  if (!blob) throw new Error('Could not encode print image')
  return blob.arrayBuffer()
}

export async function printPDF(s: Settings, flat: HTMLCanvasElement, lang: Lang) {
  const { PDFDocument, PrintScaling, Duplex, rgb } = await import('pdf-lib')
  const plan = planPrint(s)
  const doc = await PDFDocument.create()
  doc.setTitle(`Foldscape · ${s.width} × ${s.height} mm · ${s.paper}`)
  doc.setLanguage(lang === 'zh' ? 'zh-CN' : lang === 'pt' ? 'pt-BR' : 'en')
  const prefs = doc.catalog.getOrCreateViewerPreferences()
  prefs.setPrintScaling(PrintScaling.None)
  prefs.setDuplex(Duplex.Simplex)
  for (let i = 0; i < plan.pages.length; i++) {
    const page = doc.addPage([plan.width * mm, plan.height * mm])
    const { image, labels, lines } = sheetDrawing(s, plan, lang, i)
    const position = (box: { x: number; y: number; w: number; h: number }) => ({
      x: box.x * mm,
      y: (plan.height - box.y - box.h) * mm,
      width: box.w * mm,
      height: box.h * mm,
    })
    if (image) page.drawImage(await doc.embedJpg(await imageBytes(flat, image)), position(image))
    for (const { x1, y1, x2, y2, color, weight, dash } of lines) {
      const n = Number.parseInt(color.slice(1), 16)
      page.drawLine({
        start: { x: x1 * mm, y: (plan.height - y1) * mm },
        end: { x: x2 * mm, y: (plan.height - y2) * mm },
        thickness: weight * mm,
        dashArray: dash.map((d) => d * mm),
        color: rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255),
      })
    }
    for (const l of labels) {
      const label = rasterLabel(l)
      page.drawImage(await doc.embedPng(label.canvas.toDataURL('image/png')), position(label))
      label.canvas.width = 0
    }
  }
  return doc.save()
}
