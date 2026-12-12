import { useState, useRef, useLayoutEffect, type ReactNode, type CSSProperties } from 'react'
import {
  ArrowLeftRight,
  ImagePlus,
  Grid2X2,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  X,
  Upload,
  Crop,
  Info,
  Check,
  HardDrive,
  TriangleAlert,
  LoaderCircle,
} from 'lucide-react'
import { aspect, type Settings } from './geometry'
import { type Text } from './copy'
import { type Project, type Picture, makePicture } from './storage'
import { coverage, paintCrop, type Pair } from './texture'
import { pageCount } from './print'

export const pairs = [
  ['day', 'night'],
  ['reef', 'tide'],
  ['dune', 'dusk'],
]
export function pictures(i: number): [Picture, Picture] {
  return [makePicture('/art/' + pairs[i][0] + '.svg'), makePicture('/art/' + pairs[i][1] + '.svg')]
}
export const pairNames = ['alpine', 'reef', 'dune'] as const

export function Modal({
  title,
  close,
  t,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  t: Text
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label={t('close')} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Field({
  value,
  min,
  max,
  unit = '',
  label,
  onChange,
}: {
  value: number
  min: number
  max: number
  unit?: string
  label: string
  onChange: (v: number) => void
}) {
  const [draft, set] = useState<string | null>(null)
  const [bad, mark] = useState(false)
  return (
    <div className={'field' + (bad ? ' bad' : '')} title={min + ' – ' + max + ' ' + unit}>
      <input
        type="number"
        aria-label={label}
        inputMode="numeric"
        min={min}
        max={max}
        step="1"
        value={draft ?? value}
        onChange={(e) => {
          const v = e.target.value
          set(v)
          mark(+v < min || +v > max)
          if (+v >= min && +v <= max) onChange(Math.round(+v))
        }}
        onBlur={() => {
          if (draft !== null && draft !== '') onChange(Math.min(max, Math.max(min, Math.round(+draft))))
          mark(false)
          set(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
      {unit && <span>{unit}</span>}
    </div>
  )
}
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
}) {
  return (
    <input
      aria-label={label}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(+e.target.value)}
      style={{ '--pos': ((value - min) / (max - min)) * 100 + '%' } as CSSProperties}
    />
  )
}

function Thumb({ pic, img, ratio }: { pic: Picture; img: HTMLImageElement; ratio: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!
    // 保留完整的源图缩略图，强调与成品比例差异显著的取景区域。
    const crop = document.createElement('canvas')
    crop.width = Math.ceil(Math.max(480, 355 * ratio))
    crop.height = Math.ceil(crop.width / ratio)
    paintCrop(crop, img, pic)
    paintCrop(canvas, img, pic)
    if (ratio > 1.85 || ratio < 0.92 || pic.zoom !== 1 || pic.x !== 0.5 || pic.y !== 0.5) {
      const fit = Math.min(480 / crop.width, 355 / crop.height)
      const cw = crop.width * fit,
        ch = crop.height * fit
      ctx.fillStyle = 'rgba(22,20,42,.75)'
      ctx.fillRect(0, 0, 480, 355)
      ctx.drawImage(crop, (480 - cw) / 2, (355 - ch) / 2, cw, ch)
    }
  }, [pic, img, ratio])
  return <canvas aria-hidden="true" ref={ref} width={480} height={355} />
}

export function Controls({
  p,
  imgs,
  t,
  apply,
  edit,
  replace,
  gallery,
  help,
  drop,
  status,
}: {
  p: Project
  imgs: Pair
  t: Text
  apply: (v: Project, key?: string) => void
  edit: (i: number) => void
  replace: (i: number) => void
  gallery: () => void
  help: () => void
  drop: (files: FileList, i: number) => void
  status: 'auto' | 'saving' | 'storage'
}) {
  const s = p.settings
  const update = (settings: Partial<Settings>, key?: string) =>
    apply({ ...p, settings: { ...s, ...settings } }, key)
  const pages = pageCount(s)
  const dims = ([key, min, max]: ['width' | 'height', number, number]) => (
    <div>
      <span>{t(key)}</span>
      <Field
        value={s[key]}
        min={min}
        max={max}
        unit="mm"
        label={t(key)}
        onChange={(v) => update({ [key]: v }, key)}
      />
    </div>
  )
  const slider = (key: 'folds' | 'distance' | 'angle', min: number, max: number, unit: string, step = 1) => (
    <div className="setting">
      <div className="row">
        <span>{t(key)}</span>
        <Field
          label={t(key)}
          min={min}
          max={max}
          value={s[key]}
          unit={unit}
          onChange={(v) => update({ [key]: v }, key)}
        />
      </div>
      <Range
        label={t(key)}
        value={s[key]}
        min={min}
        max={max}
        step={step}
        onChange={(v) => update({ [key]: v }, key)}
      />
    </div>
  )
  return (
    <aside>
      <section className="pair">
        <div className="row">
          <h2>{t('images')}</h2>
          <button className="link" onClick={gallery}>
            <Grid2X2 />
            {t('gallery')}
          </button>
        </div>
        <div className="thumbs">
          {p.pictures.map((pic, i) => (
            <div
              className="thumb"
              key={i}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.stopPropagation()
                e.preventDefault()
                drop(e.dataTransfer.files, i)
              }}
            >
              <button className="crop" onClick={() => edit(i)} aria-label={t('crop') + ' ' + (i ? 'B' : 'A')}>
                <Thumb pic={pic} img={imgs[i]} ratio={aspect(s)} />
                <b>{i ? 'B' : 'A'}</b>
                <span>
                  <Crop />
                </span>
              </button>
              <div className="row">
                <button className="edit" onClick={() => edit(i)}>
                  {t(i ? 'right' : 'left')}
                </button>
                <button
                  className="replace"
                  title={t('replace')}
                  aria-label={t('replace') + ' ' + (i ? 'B' : 'A')}
                  onClick={() => replace(i)}
                >
                  <ImagePlus />
                </button>
              </div>
            </div>
          ))}
          <button
            className="swap"
            title={t('swap')}
            aria-label={t('swap')}
            onClick={() => apply({ ...p, pictures: [p.pictures[1], p.pictures[0]] })}
          >
            <ArrowLeftRight />
          </button>
        </div>
      </section>
      <section className="settings">
        <div className="row">
          <h2>{t('dimensions')}</h2>
          <button className="subtle" title={t('measure')} aria-label={t('measure')} onClick={help}>
            <Info />
          </button>
        </div>
        <div className="dimensions">
          {dims(['width', 100, 460])}
          {dims(['height', 65, 165])}
        </div>
        {slider('folds', 4, 24, '')}
        {slider('distance', 450, 2500, 'mm', 25)}
        {slider('angle', 35, 55, '°')}
      </section>
      <section className="papers">
        <div className="row">
          <h2>{t('paper')}</h2>
          <span className="muted">
            {pages} {t(pages === 1 ? 'page' : 'pages')}
          </span>
        </div>
        <div className="paperSizes" role="group" aria-label={t('paperSize')}>
          {(['A4', 'A3', 'Letter'] as const).map((paper) => (
            <button key={paper} aria-pressed={s.paper === paper} onClick={() => update({ paper })}>
              {paper}
            </button>
          ))}
        </div>
        <button
          className="guides"
          role="switch"
          aria-checked={s.guides}
          onClick={() => update({ guides: !s.guides })}
        >
          {t('guides')}
          <span />
        </button>
      </section>
      <div className={'local ' + status} title={t('privacy')}>
        {status === 'auto' ? <HardDrive /> : status === 'storage' ? <TriangleAlert /> : <LoaderCircle />}
        {t(status)}
      </div>
    </aside>
  )
}

export function Editor({
  s,
  pic,
  img,
  save,
  t,
  replace,
  close,
}: {
  s: Settings
  pic: Picture
  img: HTMLImageElement
  save: (pic: Picture) => void
  t: Text
  replace: () => void
  close: () => void
}) {
  const [value, set] = useState(pic)
  const can = useRef<HTMLCanvasElement>(null)
  const pos = useRef({ x: 0, y: 0, dx: 0, dy: 0 })
  const ratio = aspect(s),
    h = Math.min(780, 1100 / ratio)
  useLayoutEffect(() => {
    paintCrop(can.current!, img, value)
  }, [img, value])
  const limit = (n: number) => Math.max(0, Math.min(1, n))
  return (
    <Modal title={t('crop')} close={close} t={t}>
      <div className="cropBox">
        <canvas
          ref={can}
          height={Math.round(h)}
          width={Math.round(h * ratio)}
          tabIndex={0}
          aria-label={t('move')}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            pos.current = { x: value.x, y: value.y, dx: e.clientX, dy: e.clientY }
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
            const { width, height } = e.currentTarget.getBoundingClientRect(),
              { overflowX, overflowY } = coverage(img, value, width, height)
            const o = pos.current
            set({
              ...value,
              x: overflowX > 0.5 ? limit(o.x - (e.clientX - o.dx) / overflowX) : 0.5,
              y: overflowY > 0.5 ? limit(o.y - (e.clientY - o.dy) / overflowY) : 0.5,
            })
          }}
          onKeyDown={(e) => {
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            set({
              ...value,
              x: limit(value.x + (e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0) * 0.04),
              y: limit(value.y + (e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0) * 0.04),
            })
          }}
        />
      </div>
      <p className="muted">{t('move')}</p>
      <div className="row">
        <span>{t('scale')}</span>
        <span>{Math.round(value.zoom * 100)}%</span>
      </div>
      <Range
        label={t('scale')}
        min={1}
        max={5}
        step={0.01}
        value={value.zoom}
        onChange={(zoom) => set({ ...value, zoom })}
      />
      <div className="editTools">
        <button className="outline" onClick={replace}>
          <Upload />
          {t('replace')}
        </button>
        <button
          title={t('rotate')}
          aria-label={t('rotate')}
          onClick={() => set({ ...value, turn: (value.turn + 1) % 4, x: 0.5, y: 0.5 })}
        >
          <RotateCw />
        </button>
        <button
          title={t('flip')}
          aria-label={t('flip')}
          aria-pressed={value.flip}
          onClick={() => set({ ...value, flip: !value.flip })}
        >
          <FlipHorizontal2 />
        </button>
        <button title={t('home')} aria-label={t('home')} onClick={() => set(makePicture(pic.src))}>
          <RotateCcw />
        </button>
      </div>
      <div className="actions">
        <button onClick={close}>{t('cancel')}</button>
        <button className="primary" onClick={() => save(value)}>
          <Check />
          {t('done')}
        </button>
      </div>
    </Modal>
  )
}
