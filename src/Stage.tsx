import { useState, useRef, useEffect, useMemo, useLayoutEffect, type CSSProperties } from 'react'
import {
  Box,
  Printer,
  Maximize,
  Minimize,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Rotate3D,
  Scan,
  MoveHorizontal,
} from 'lucide-react'
import { geometry, offset, type Lang } from './geometry'
import { translate } from './copy'
import { drawPaper } from './render'
import { createMotion, type Motion } from './motion'
import { type Project } from './storage'
import { texture, type Pair } from './texture'
import { pixels } from './download'
import { pageCount, previewPage } from './print'

export type View = { yaw: number; pitch: number }
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
export const initialView = { yaw: -19, pitch: 17 }
export function Stage({
  p,
  imgs,
  lang,
  focus,
  setFocus,
  view,
  setView,
  playing,
  play,
}: {
  p: Project
  imgs: Pair
  lang: Lang
  focus: boolean
  setFocus: (v: boolean) => void
  view: View
  setView: (v: View) => void
  playing: boolean
  play: (v: boolean) => void
}) {
  const t = translate(lang),
    s = p.settings
  const [layout, setLayout] = useState(false),
    [zoom, setZoom] = useState(100)
  const [sheet, setSheet] = useState(0)
  const count = pageCount(s),
    index = Math.min(sheet, count - 1)
  const can = useRef<HTMLCanvasElement>(null),
    holder = useRef<HTMLDivElement>(null)
  const origin = useRef({ x: 0, y: 0, yaw: 0, pitch: 0 })
  const [moving, move] = useState(false)
  const gpu = useRef<Motion | null | undefined>(null)
  const [dim, setDim] = useState([1, 1])
  const yaw = clamp(view.yaw, -s.angle, s.angle)
  const calibrated = !playing && Math.abs(yaw) === s.angle && view.pitch === 0
  const fold = useMemo(() => geometry(s), [s])
  const flat = useMemo(() => texture(p, imgs, Math.min(165, (3150 * 25.4) / fold.at(-1)!.u)), [p, imgs, fold])
  const tex = useMemo(() => pixels(flat), [flat])
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([entry]) => setDim([entry.contentRect.width, entry.contentRect.height]))
    obs.observe(holder.current!)
    return () => obs.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (layout) {
      const page = previewPage(s, flat, lang, index)
      const c = can.current!
      c.width = page.width
      c.height = page.height
      c.getContext('2d')!.drawImage(page, 0, 0)
      return
    }
    const c = can.current!,
      [w, h] = dim
    if (w < 10 || h < 10) return
    if ((moving || playing) && gpu.current === null) gpu.current = createMotion()
    const live = moving || playing,
      fast = live ? gpu.current : undefined
    const k = Math.min(
      live ? (fast ? 1.2 : 1) : Math.max(1.55, devicePixelRatio),
      (live ? (fast ? 1350 : 710) : 1940) / w,
      (live ? (fast ? 940 : 480) : 1520) / h,
    )
    if (c.width !== Math.round(w * k)) c.width = Math.round(w * k)
    if (c.height !== Math.round(h * k)) c.height = Math.round(h * k)
    drawPaper(c, tex, s, fold, yaw, view.pitch, zoom / 100, fast ?? undefined)
  }, [layout, s, flat, lang, index, dim, tex, fold, yaw, view.pitch, zoom, moving, playing])
  useEffect(() => {
    if (!playing) return
    const start = performance.now() - Math.asin(yaw / s.angle) * 1450
    let id = 0
    const tick = (now: number) => {
      const v = Math.sin((now - start) / 1450)
      setView({ yaw: v * s.angle, pitch: 17 * (1 - v ** 4) })
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, s.angle, setView])
  function aim(v: number) {
    play(false)
    setView({ yaw: v, pitch: 17 * (1 - (v / s.angle) ** 4) })
  }
  function reset() {
    play(false)
    setZoom(100)
    setView(initialView)
  }
  function mode(v: boolean) {
    setLayout(v)
    setSheet(0)
    play(false)
    setZoom(100)
  }
  const printWidth =
    (Math.min(dim[0] * 0.9, dim[1] * (s.paper === 'Letter' ? 1.29 : 1.414) * 0.89) * zoom) / 100
  return (
    <main className={'stage' + (layout ? ' printed' : '')}>
      <div className="stageTop">
        <div className="tabs layer">
          <button aria-pressed={!layout} onClick={() => mode(false)}>
            <Box />
            {t('preview')}
          </button>
          <button aria-pressed={layout} onClick={() => mode(true)}>
            <Printer />
            {t('layout')}
          </button>
        </div>
        <div className="toolset">
          <div className="zoom layer">
            <button aria-label={t('zoomOut')} disabled={zoom <= 50} onClick={() => setZoom(zoom - 10)}>
              <Minus />
            </button>
            <button className="percent" title={t('resetView')} onClick={reset}>
              {zoom}%
            </button>
            <button aria-label={t('zoomIn')} disabled={zoom >= 180} onClick={() => setZoom(zoom + 10)}>
              <Plus />
            </button>
          </div>
          <button
            className="layer expand"
            aria-label={t(focus ? 'shrink' : 'expand')}
            title={t(focus ? 'shrink' : 'expand')}
            onClick={() => setFocus(!focus)}
          >
            {focus ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </div>
      <div className="viewport" ref={holder}>
        <div
          className="paperArea"
          style={layout ? { width: printWidth + 32, height: printWidth * canRatio(s.paper) + 32 } : undefined}
        >
          <canvas
            ref={can}
            aria-label={t(layout ? 'layout' : 'drag')}
            style={layout ? { width: printWidth } : undefined}
            onPointerDown={(e) => {
              if (layout || !e.isPrimary) return
              play(false)
              move(true)
              e.currentTarget.setPointerCapture(e.pointerId)
              origin.current = { x: e.clientX, y: e.clientY, yaw, pitch: view.pitch }
            }}
            onPointerMove={(e) => {
              if (layout || !e.currentTarget.hasPointerCapture(e.pointerId)) return
              const o = origin.current
              const angle = clamp(o.yaw + ((e.clientX - o.x) * s.angle * 2.5) / dim[0], -s.angle, s.angle)
              const tilt = clamp(o.pitch + ((e.clientY - o.y) * 80) / dim[1], 0, 38)
              setView({ yaw: angle, pitch: tilt })
            }}
            onLostPointerCapture={() => move(false)}
          />
        </div>
      </div>
      {layout ? (
        <div className="sheetNav layer">
          <button aria-label={t('prev')} disabled={index === 0} onClick={() => setSheet(index - 1)}>
            <ChevronLeft />
          </button>
          <span>
            {s.paper} &nbsp;·&nbsp; {index + 1} / {count}
          </span>
          <button aria-label={t('next')} disabled={index === count - 1} onClick={() => setSheet(index + 1)}>
            <ChevronRight />
          </button>
        </div>
      ) : (
        <div className="stageBottom">
          <div className="scrub layer">
            <button
              className="play"
              aria-label={t(playing ? 'pause' : 'play')}
              onClick={() => play(!playing)}
            >
              {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
            <div className="rule" />
            <button className="side a" title={t('left')} aria-label={t('left')} onClick={() => aim(-s.angle)}>
              A
            </button>
            <div className="scrubTrack">
              <input
                type="range"
                min={-s.angle}
                max={s.angle}
                step=".1"
                value={yaw}
                aria-label={t('look')}
                onChange={(e) => aim(+e.target.value)}
                style={{ '--pos': (yaw / s.angle + 1) * 50 + '%' } as CSSProperties}
              />
            </div>
            <button
              className="side b"
              title={t('right')}
              aria-label={t('right')}
              onClick={() => aim(s.angle)}
            >
              B
            </button>
            <div className="rule" />
            <button
              className="degrees"
              title={t('center')}
              aria-label={Math.round(yaw) + '° · ' + t('center')}
              onClick={() => aim(0)}
            >
              {Math.round(yaw)}°
            </button>
          </div>
          <span className="hint" title={t('snap')}>
            <MoveHorizontal />
            {calibrated
              ? t('position')
                  .replace('{d}', String(s.distance))
                  .replace('{x}', String(Math.round(offset(s))))
                  .replace('{side}', t(yaw < 0 ? 'toLeft' : 'toRight'))
              : t('drag')}
          </span>
        </div>
      )}
      {!layout && (
        <button aria-label={t('resetView')} className="level" title={t('resetView')} onClick={reset}>
          <Rotate3D />
        </button>
      )}
      {layout && zoom !== 100 && (
        <button aria-label={t('resetView')} className="level" onClick={reset}>
          <Scan />
        </button>
      )}
    </main>
  )
}

function canRatio(p: string) {
  return p === 'Letter' ? 215.9 / 279.4 : 210 / 297
}
