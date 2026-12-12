export type Lang = 'en' | 'zh' | 'pt'
export interface Settings {
  width: number
  height: number
  folds: number
  distance: number
  angle: number
  paper: 'A4' | 'A3' | 'Letter'
  guides: boolean
}
export interface Point {
  x: number
  z: number
  u: number
}
export const defaults: Settings = {
  width: 180,
  height: 120,
  folds: 9,
  distance: 750,
  angle: 45,
  paper: 'A4',
  guides: false,
}
export const radians = (deg: number) => (deg * Math.PI) / 180
export const offset = (s: Settings) => s.distance * Math.tan(radians(s.angle))
export const aspect = (s: Settings) => (s.width * Math.cos(radians(s.angle))) / s.height

// 从两个观察点分别穿过相对的谷线。两条射线相交处就是峰线。
// u 是实际纸面弧长。折面宽度随位置变化，不使用等宽条带近似。
export function geometry(s: Settings): Point[] {
  const pitch = s.width / s.folds
  const t = pitch / (2 * offset(s) + pitch)
  const points: Point[] = []
  for (let i = 0; i <= 2 * s.folds; i++) {
    const mid = (i * pitch) / 2
    const x = i % 2 ? mid + (s.width / 2 - mid) * t : mid
    const z = i % 2 ? s.distance * t : 0
    const last = points[i - 1]
    points.push({ x, z, u: last ? last.u + Math.hypot(x - last.x, z - last.z) : 0 })
  }
  return points
}

// 通过纸上任意一点投射回基准平面。垂直方向以画面中线为原点。
export function mapColumn(s: Settings, a: Point, b: Point, t: number, eye: number) {
  const z = a.z + (b.z - a.z) * t
  const x = a.x + (b.x - a.x) * t
  const scale = 1 / (1 - z / s.distance)
  return { fraction: (eye + (x - eye) * scale) / s.width, scale }
}
