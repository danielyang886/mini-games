import type { Point, Settings } from './geometry'
import type { Motion } from './motion'

// 保持为自足函数，互动卡片和编辑器共用同一投影及光照实现。
export function drawPaper(
  canvas: HTMLCanvasElement,
  tex: ImageData,
  s: Settings,
  fold: Point[],
  yaw: number,
  tilt: number,
  zoom: number,
  gpu?: Motion,
) {
  const W = canvas.width,
    H = canvas.height,
    ctx = canvas.getContext('2d')!
  const r = (yaw * Math.PI) / 180,
    t = (tilt * Math.PI) / 180
  const cr = Math.cos(r),
    sr = Math.sin(r),
    ct = Math.cos(t),
    st = Math.sin(t)
  const f = s.distance / (cr * ct)
  const rows = fold.map(({ x, z, u }) => {
    const X = x - s.width / 2,
      along = sr * X + cr * z
    const right = cr * X - sr * z
    const bottom = s.height * 0.5 * ct + st * along
    const near = f - ct * along + s.height * 0.5 * st
    const top = bottom - s.height * ct,
      far = near - s.height * st
    return {
      right,
      top,
      far,
      ax: (right * f) / far,
      ay: (top * f) / far,
      bx: (right * f) / near,
      by: (bottom * f) / near,
      u,
    }
  })
  const minX = Math.min(...rows.map((a) => Math.min(a.ax, a.bx)))
  const maxX = Math.max(...rows.map((a) => Math.max(a.ax, a.bx)))
  const minY = Math.min(...rows.map((a) => a.ay)),
    maxY = Math.max(...rows.map((a) => a.by))
  const k =
    zoom *
    Math.min(
      (W * 0.9) / Math.max(maxX - minX, s.width * 0.94),
      (H * 0.845) / Math.max(maxY - minY, s.height * 1.08),
    )
  const cx = (W - k * (maxX + minX)) / 2,
    cy = (H - k * (maxY + minY)) / 2 - H * 0.022
  ctx.clearRect(0, 0, W, H)
  const bw = (maxX - minX) * k,
    bh = (maxY - minY) * k
  const radius = Math.min(bw, bh)
  // 桌面上的柔和投影和折边的接触阴影
  ctx.save()
  const shadow = (spread: number, blur: number, opacity: number, dx: number, dy: number) => {
    ctx.beginPath()
    ctx.moveTo(cx + k * rows[0].bx, cy + k * rows[0].by)
    for (const p of rows) ctx.lineTo(cx + k * p.bx, cy + k * p.by)
    for (let i = rows.length - 1; i >= 0; i -= 2) {
      const p = rows[i]
      ctx.lineTo(cx + k * p.bx + radius * dx, cy + k * p.by + radius * dy)
    }
    ctx.closePath()
    if ('filter' in ctx) ctx.filter = 'blur(' + Math.max(1, blur * radius) + 'px)'
    else if (spread > 0.01) return
    ctx.lineWidth = Math.max(1, radius * spread)
    ctx.fillStyle = ctx.strokeStyle = 'rgba(32,30,45,' + opacity + ')'
    ctx.fill()
    ctx.stroke()
  }
  shadow(0.043, 0.047, 0.24, 0.16, -0.036)
  shadow(0.026, 0.02, 0.24, 0.032, -0.02)
  shadow(0.008, 0.006, 0.31, 0, -0.005)
  ctx.restore()
  const mix = Math.max(0, 1 - Math.abs(yaw / s.angle) ** 3)
  if (gpu?.(ctx, tex, rows, k, cx, cy, s.height * st, mix)) return
  const left = Math.max(0, Math.floor(cx + k * minX)),
    right = Math.min(W, Math.ceil(cx + k * maxX))
  const top = Math.max(0, Math.floor(cy + k * minY)),
    bottom = Math.min(H, Math.ceil(cy + k * maxY))
  const w = right - left,
    h = bottom - top
  const layer = ctx.getImageData(left, top, w, h)
  const dest = layer.data,
    data = tex.data
  const units = tex.width / rows[rows.length - 1].u
  // 在每条屏幕扫描线上对齐次深度插值，避免梯形两半因仿射近似出现对角接缝。
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i],
      b = rows[i + 1]
    const x0 = Math.round(a.u * units),
      x1 = Math.round(b.u * units)
    const upper = Math.max(top, Math.floor(cy + k * Math.min(a.ay, b.ay)))
    const lower = Math.min(bottom, Math.ceil(cy + k * Math.max(a.by, b.by)))
    const dark = i % 2 === 1
    for (let y = upper; y < lower; y++) {
      const Y = (y + 0.5 - cy) / k,
        denom = s.height * (f * ct - Y * st)
      const v0 = (Y * a.far - f * a.top) / denom,
        v1 = (Y * b.far - f * b.top) / denom
      const z0 = a.far + v0 * s.height * st,
        z1 = b.far + v1 * s.height * st
      const L = cx + (k * f * a.right) / z0,
        R = cx + (k * f * b.right) / z1
      if (R - L < 0.001) continue
      const start = Math.max(left, Math.round(L)),
        end = Math.min(right, Math.round(R))
      const inc = 1 / (R - L)
      for (let x = start; x < end; x++) {
        const q = (x + 0.5 - L) * inc
        const u = (q * z0) / (z1 + (z0 - z1) * q)
        const v = v0 + (v1 - v0) * u
        if (v < 0 || v > 1) continue
        const tx = Math.max(x0, Math.min(x1 - 1, x0 + u * (x1 - x0) - 0.5))
        const ty = Math.max(0, Math.min(tex.height - 1.001, v * tex.height - 0.5))
        const ix = tx | 0,
          iy = ty | 0,
          dx = tx - ix,
          dy = ty - iy
        const si = (iy * tex.width + ix) * 4,
          sj = si + tex.width * 4,
          next = ix + 1 < x1 ? 4 : 0
        const di = ((y - top) * w + x - left) * 4
        const peak = dark ? 1 - u : u
        const valley = 1 - peak,
          cube = valley * valley * valley
        const shade = 1 - mix * ((dark ? 0.27 : 0.08) * valley + (dark ? 0.115 : -0.035) + 0.09 * cube * cube)
        const edge = mix * Math.max(0, 1 - ((1 - peak) * (R - L)) / 1.6) * (dark ? 27 : 45)
        for (let c = 0; c < 3; c++) {
          const ab = data[si + c] * (1 - dx) + data[si + next + c] * dx
          const cd = data[sj + c] * (1 - dx) + data[sj + next + c] * dx
          dest[di + c] = ((1 - dy) * ab + dy * cd) * shade + edge
        }
        dest[di + 3] = 255
      }
    }
  }
  ctx.putImageData(layer, left, top)
}
