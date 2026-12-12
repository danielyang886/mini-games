import { chromium } from 'playwright'
import { createServer } from 'vite'

// 独立加载真正的源模块，避免依赖编辑器状态或占用开发服务器。
const server = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { host: '127.0.0.1', port: 0, hmr: false },
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  const page = await browser.newPage()
  await page.route('**/optics.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'optics.html')
  const reports = await page.evaluate(async () => {
    const { defaults, geometry } = await import('/src/geometry.ts')
    const { makePicture } = await import('/src/storage.ts')
    const { surface, loadPair, texture, resolution } = await import('/src/texture.ts')
    const { drawPaper } = await import('/src/render.ts')
    const { createMotion } = await import('/src/motion.ts')
    const gpu = createMotion()

    function solid(color) {
      const tile = surface(240, 160)
      const ctx = tile.getContext('2d')
      ctx.fillStyle = color
      ctx.fillRect(0, 0, tile.width, tile.height)
      return makePicture(tile.toDataURL('image/png'))
    }
    const pictures = [solid('#f00'), solid('#00f')]
    const imgs = await loadPair({ pictures })
    const read = (canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)

    async function checkPNG(flat, folds) {
      // 真实编码、解码后逐像素检查，每行应有 2n 条交替的红蓝条带。
      const png = await new Promise((resolve) => flat.toBlob(resolve, 'image/png'))
      if (png?.type !== 'image/png') throw new Error('PNG 编码失败')
      const img = new Image()
      img.src = URL.createObjectURL(png)
      try {
        await img.decode()
        if (img.naturalWidth !== flat.width || img.naturalHeight !== flat.height)
          throw new Error('PNG 尺寸改变')
        const copy = surface(flat.width, flat.height)
        copy.getContext('2d').drawImage(img, 0, 0)
        const { data, width, height } = read(copy)
        for (let y = 0; y < height; y++) {
          let edges = 0,
            previous = 255
          for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4
            const red = data[i]
            if (data[i + 3] !== 255 || data[i + 1] || (red !== 0 && red !== 255) || red + data[i + 2] !== 255)
              throw new Error('PNG 出现漏色或透明像素 ' + [x, y, ...data.subarray(i, i + 4)])
            if (red !== previous) edges++
            previous = red
          }
          if (edges !== 2 * folds - 1 || previous !== 0) throw new Error('PNG 折面数量或顺序错误')
        }
        copy.width = 0
        return width * height
      } finally {
        URL.revokeObjectURL(img.src)
      }
    }

    function inspect(canvas, side, folds) {
      // 仅纸面完全不透明。整个纸面测色，另查中间连续横带的透明裂缝，包含所有折缝。
      const { data, width, height } = read(canvas)
      let paper = 0,
        reds = 0,
        maxLeak = 0,
        maxError = 0
      let left = width,
        right = 0,
        top = height,
        bottom = 0
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4
          if (data[i + 3] !== 255) continue
          left = Math.min(left, x)
          right = Math.max(right, x)
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
          paper++
          if (data[i] > data[i + 2]) reds++
          if (side) {
            maxLeak = Math.max(maxLeak, data[i + 1 - side])
            maxError = Math.max(maxError, data[i + 1], 255 - data[i + 1 + side])
          }
        }
      }
      if (paper < width * height * 0.025) throw new Error('纸面覆盖不足')
      const mid = Math.floor((top + bottom) / 2),
        span = Math.floor((bottom - top) / 5)
      for (let y = mid - span; y <= mid + span; y++) {
        let previous = true,
          edges = 0
        for (let x = left; x <= right; x++) {
          const i = (y * width + x) * 4
          if (data[i + 3] !== 255) throw new Error('纸面出现裂缝 ' + [side, x, y])
          const red = data[i] > data[i + 2]
          if (red !== previous) edges++
          previous = red
        }
        if (!side && (edges !== 2 * folds - 1 || previous)) throw new Error('正面可见折面数量或顺序错误')
      }
      if (!side && Math.abs(reds / paper - 0.5) > 0.01) throw new Error('正面红蓝比例偏差超过一个百分点')
      if (maxLeak > 1 || maxError > 1)
        throw new Error('校准视角最大串色或色差超出 1/255 ' + [side, maxLeak, maxError])
      return { paper, maxLeak, redRatio: reds / paper, left, right, top, bottom }
    }

    // 色块能检出串色，但不能检出局部错位。将横纵坐标分别编码到红绿通道。
    function ramp(s) {
      const tile = surface(((1000 * s.width) / s.height) * Math.cos((s.angle * Math.PI) / 180), 1000)
      const pixels = read(tile)
      for (let y = 0; y < tile.height; y++) {
        for (let x = 0; x < tile.width; x++) {
          const i = (y * tile.width + x) * 4
          pixels.data[i] = ((x + 0.5) / tile.width) * 255
          pixels.data[i + 1] = ((y + 0.5) / tile.height) * 255
          pixels.data[i + 3] = 255
        }
      }
      tile.getContext('2d').putImageData(pixels, 0, 0)
      const target = makePicture(tile.toDataURL())
      tile.width = 0
      return target
    }

    // 由观察者和纸张外缘直接反推平面坐标。参考值不使用折面顶点或生产代码的纹理映射。
    function checkRamp(canvas, side, s, { left, right, top, bottom }) {
      const { data, width } = read(canvas)
      const r = (side * s.angle * Math.PI) / 180
      const f = s.distance / Math.cos(r)
      const h = (Math.sin(r) * s.width) / 2
      const d0 = f + h,
        d1 = f - h
      const scale = (right - left + 1) / (((f * Math.cos(r) * s.width) / 2) * (1 / d1 + 1 / d0))
      const pitch = s.width / s.folds
      const ratio = 1 - pitch / (2 * s.distance * Math.tan(Math.abs(r)) + pitch)
      let peak = 0
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const i = (y * width + x) * 4
          if (data[i + 3] !== 255) continue
          const q = (x - left + 0.5) / (right - left + 1)
          const u = (q * d0) / (d1 + (d0 - d1) * q)
          const v = 0.5 + ((((y - (top + bottom) / 2) / scale) * (d0 + (d1 - d0) * u)) / f / s.height) * ratio
          peak = Math.max(peak, Math.abs(255 * u - data[i]), Math.abs(255 * v - data[i + 1]))
        }
      }
      if (peak > 3) throw new Error('校准图坐标误差超过 3/255 ' + [side, peak])
      return peak
    }

    const results = []
    for (const overrides of [
      {},
      { width: 460, height: 165, angle: 35, distance: 450, folds: 4 },
      { width: 460, height: 65, angle: 55, distance: 450, folds: 24 },
      { width: 100, height: 165, angle: 55, distance: 2500, folds: 24 },
      { width: 100, height: 65, angle: 35, distance: 2500, folds: 4 },
    ]) {
      const s = { ...defaults, ...overrides }
      const fold = geometry(s)
      const project = { name: '校准', pictures, settings: s }
      const print = texture(project, imgs, resolution(s))
      const pixels = await checkPNG(print, s.folds)
      print.width = 0
      const preview = texture(project, imgs, Math.min(165, (3150 * 25.4) / fold.at(-1).u))
      const tex = read(preview)
      const canvas = surface(1500, 1000)
      const [left, center, right] = [-1, 0, 1].map((side) => {
        drawPaper(canvas, tex, s, fold, s.angle * side, 0, 1)
        return inspect(canvas, side, s.folds)
      })
      if (gpu) {
        for (const side of [-1, 0, 1]) {
          let accelerated = false
          drawPaper(canvas, tex, s, fold, s.angle * side, 0, 1, (...args) => (accelerated = gpu(...args)))
          if (!accelerated) throw Error('WebGL 在渲染时失效')
          // 硬件抗锯齿会混合外缘，逐像素对比投影内部的完整覆盖区。
          const { data, width, height } = read(canvas)
          const ref = side === -1 ? left : side === 1 ? right : center
          let seen = 0
          for (let y = Math.floor(height * 0.46); y < height * 0.54; y++) {
            for (let x = ref.left + 3; x < ref.right - 3; x++) {
              const i = (y * width + x) * 4
              if (data[i + 3] !== 255) throw Error('GPU 纸面出现空隙')
              if (side && data[i + 1 - side] > 1)
                throw Error('GPU 目标视点串色 ' + [x, y, side, data[i + 1 - side]])
              seen++
            }
          }
          if (seen < 2000) throw Error('GPU 验证样本不足')
        }
      }
      preview.width = 0
      const target = ramp(s)
      const calibration = { ...project, pictures: [target, target] }
      const grid = texture(
        calibration,
        await loadPair(calibration),
        Math.min(165, (3150 * 25.4) / fold.at(-1).u),
      )
      const gridPixels = read(grid)
      const errors = [-1, 1].map((side) => {
        drawPaper(canvas, gridPixels, s, fold, s.angle * side, 0, 1)
        return checkRamp(canvas, side, s, side === -1 ? left : right)
      })
      results.push({
        WebGL: gpu ? '通过' : '不可用',
        宽度: s.width,
        高度: s.height,
        角度: s.angle,
        距离: s.distance,
        折数: s.folds,
        'PNG 像素': pixels,
        两侧纸面像素: left.paper + right.paper,
        '最大串色 (0–255)': Math.max(left.maxLeak, right.maxLeak),
        正面红色占比: center.redRatio,
        '最大坐标误差 (0–255)': Math.max(...errors),
      })
      grid.width = canvas.width = 0
    }
    return results
  })
  console.table(reports)
} finally {
  await browser?.close()
  await server.close()
}
