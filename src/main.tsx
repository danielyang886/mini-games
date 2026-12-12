import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Languages,
  ChevronDown,
  Undo2,
  Redo2,
  FolderOpen,
  FileDown,
  FilePlus2,
  Pencil,
  Download,
  BookOpen,
  Check,
  Printer,
  Image as ImageIcon,
  Orbit,
  Camera,
  LoaderCircle,
  LockKeyhole,
  X,
  TriangleAlert,
} from 'lucide-react'
import { translate, language, type Key } from './copy'
import { loadDraft, saveDraft, parseProject, serializeProject, importImage, type Project } from './storage'
import { Controls, Modal, Editor, pairs, pairNames, pictures } from './Controls'
import { Stage, initialView } from './Stage'
import { defaults, offset, geometry } from './geometry'
import { imageQuality, loadPair, urlOf, type Pair } from './texture'
import { download, exportFile, type Format } from './download'
import { pageCount } from './print'
import '@fontsource-variable/dm-sans'
import './style.css'

type Panel = 'gallery' | 'help' | 'rename' | 'new' | 'export' | 'edit' | null
type Model = { p: Project; imgs: Pair }
function starter(): Project {
  return { name: translate(language())('alpine'), settings: { ...defaults }, pictures: pictures(0) }
}
const formats = [
  ['pdf', 'info', Printer],
  ['html', 'interactive', Orbit],
  ['png', 'art', ImageIcon],
  ['current', 'snapshot', Camera],
] as const
const languages = [
  ['en', 'English'],
  ['zh', '简体中文'],
  ['pt', 'Português'],
] as const

function Studio({ start, offline }: { start: Model; offline: boolean }) {
  const [lang, chooseLang] = useState(language),
    t = translate(lang)
  const [model, setModel] = useState(start)
  const { p, imgs } = model,
    s = p.settings
  const [status, setStatus] = useState<'saving' | 'storage' | 'auto'>(offline ? 'storage' : 'auto')
  const [view, setView] = useState(initialView)
  const [playing, play] = useState(false),
    [focus, setFocus] = useState(false)
  const [menu, show] = useState<'file' | 'lang' | null>(null)
  const [modal, open] = useState<Panel>(null)
  const [chosen, choose] = useState(0)
  const [task, setTask] = useState<'loading' | 'savingFile' | null>(null)
  const [error, fail] = useState<Key | null>(null)
  const [dragging, drag] = useState(false)
  const [name, rename] = useState('')
  const upload = useRef<HTMLInputElement>(null),
    projectInput = useRef<HTMLInputElement>(null)
  const history = useRef<{ back: Project[]; forward: Project[]; key?: string; time: number }>({
    back: [],
    forward: [],
    time: 0,
  })
  const stack = history.current
  const pending = useRef(false)
  const replaceTarget = useRef(0)
  const quality = imageQuality(p, imgs)
  const flatWidth = geometry(s).at(-1)!.u
  const count = pageCount(s)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('language', lang)
    } catch {
      /* 语言仅在本次打开生效 */
    }
  }, [lang])
  useEffect(() => {
    if (p === start.p && offline) return
    let current = true
    setStatus('saving')
    saveDraft(p).then(
      () => {
        if (current) setStatus('auto')
      },
      () => {
        if (current) setStatus('storage')
      },
    )
    return () => {
      current = false
    }
  }, [p, start.p, offline])
  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => fail(null), 6000)
    return () => clearTimeout(timer)
  }, [error])
  useEffect(() => {
    const click = (e: Event) => {
      if (!(e.target as Element).closest('.menuBox')) show(null)
    }
    const keys = (e: KeyboardEvent) => {
      if (task || modal) return
      if (e.key === 'Escape') {
        show(null)
        setFocus(false)
      }
      if (
        (e.target as Element).matches('input:not([type=range]),textarea,select') &&
        !['s', 'o'].includes(e.key.toLowerCase())
      )
        return
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        switch (e.key.toLowerCase()) {
          case 'z':
            e.preventDefault()
            undo(e.shiftKey)
            break
          case 'y':
            e.preventDefault()
            undo(true)
            break
          case 's':
            e.preventDefault()
            save()
            break
          case 'o':
            e.preventDefault()
            projectInput.current?.click()
            break
        }
      }
    }
    document.addEventListener('pointerdown', click)
    document.addEventListener('keydown', keys)
    return () => {
      document.removeEventListener('pointerdown', click)
      document.removeEventListener('keydown', keys)
    }
  })
  function close() {
    open(null)
    show(null)
  }
  function panel(v: Panel) {
    show(null)
    open(v)
    play(false)
    rename(p.name)
  }
  function save() {
    close()
    download(serializeProject(p), p.name + '.foldscape')
  }
  async function busy(fn: () => Promise<void>, label: 'loading' | 'savingFile' = 'loading') {
    if (pending.current) return
    play(false)
    pending.current = true
    setTask(label)
    fail(null)
    try {
      if (label === 'savingFile') await new Promise((resolve) => setTimeout(resolve, 50))
      await fn()
    } catch (e) {
      const key = (e as Error).message
      fail(['imageType', 'imageSize', 'project', 'storage'].includes(key) ? (key as Key) : 'fail')
    } finally {
      setTask(null)
      pending.current = false
    }
  }
  function update(next: Project, key?: string, decoded?: Pair) {
    if (pending.current && !decoded) return
    if (
      next.pictures === p.pictures &&
      next.name === p.name &&
      JSON.stringify(next.settings) === JSON.stringify(s)
    )
      return
    function commit(images: Pair) {
      const now = Date.now()
      if (!key || key !== stack.key || now - stack.time > 700) {
        stack.back.push(p)
        if (stack.back.length > 40) stack.back.shift()
        // 只保留最近几次大图片替换，避免历史记录持续占用移动设备内存。
        const large = new Set<string>()
        for (let i = stack.back.length - 1; i >= 0; i--) {
          for (const pic of stack.back[i].pictures) if (pic.src.length > 250000) large.add(pic.src)
          if (large.size > 6) {
            stack.back.splice(0, i + 1)
            break
          }
        }
      }
      stack.time = now
      stack.key = key
      stack.forward = []
      setModel({ p: next, imgs: images })
      if (next.settings.angle !== s.angle)
        setView({ yaw: (view.yaw / s.angle) * next.settings.angle, pitch: view.pitch })
    }
    if (decoded) commit(decoded)
    else if (next.pictures.every((pic, i) => pic.src === p.pictures[i].src)) commit(imgs)
    else if (next.pictures.every((pic, i) => pic.src === p.pictures[1 - i].src)) commit([imgs[1], imgs[0]])
    else void busy(async () => commit(await loadPair(next)))
  }
  function undo(redo = false) {
    const from = redo ? stack.forward : stack.back,
      to = redo ? stack.back : stack.forward
    const next = from.at(-1)
    if (!next) return
    void busy(async () => {
      const images = next.pictures.every((pic, i) => pic.src === p.pictures[i].src)
        ? imgs
        : await loadPair(next)
      from.pop()
      to.push(p)
      stack.key = undefined
      setModel({ p: next, imgs: images })
    })
  }
  function ingest(files: FileList, i: number) {
    drag(false)
    if (!files.length) return
    const list = Array.from(files)
    if (list.length > 2) {
      fail('drop')
      return
    }
    close()
    const isProject = list.length === 1 && list[0].name.toLowerCase().endsWith('.foldscape')
    void busy(async () => {
      let next: Project
      if (isProject) next = await parseProject(list[0])
      else {
        const pics: [...Project['pictures']] = [...p.pictures]
        if (list.length === 2) {
          pics[0] = await importImage(list[0])
          pics[1] = await importImage(list[1])
        } else pics[i] = await importImage(list[0])
        next = { ...p, pictures: pics }
      }
      const images = await loadPair(next)
      if (isProject) setView(initialView)
      // 解码成功再替换整个项目，任一文件失败都保留原图。
      update(next, undefined, images)
    })
  }
  function replace(i: number) {
    replaceTarget.current = i
    upload.current?.click()
  }
  const clickMenu = (id: 'lang' | 'file') => show(menu === id ? null : id)
  const where = t('fourthText')
    .replace('{x}', String(Math.round(offset(s))))
    .replace('{d}', String(s.distance))
  return (
    <div
      className={'studio' + (focus ? ' focused' : '')}
      onDragOver={(e) => {
        e.preventDefault()
        if (!modal && !(e.target as Element).closest('.thumb')) drag(true)
        else drag(false)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) drag(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        if (!modal) ingest(e.dataTransfer.files, 0)
      }}
    >
      <header>
        <h1 className="brand" aria-label="Foldscape">
          <img src={urlOf('/mark.svg')} alt="" />
          <span>Foldscape</span>
        </h1>
        <div className="rule" />
        <div className="menuBox fileMenu">
          <button
            aria-label={p.name + ' · ' + t('file')}
            aria-expanded={menu === 'file'}
            onClick={() => clickMenu('file')}
          >
            <span>{p.name}</span>
            <ChevronDown />
          </button>
          {menu === 'file' && (
            <div className="menu layer">
              <button onClick={() => panel('rename')}>
                <Pencil />
                {t('rename')}
              </button>
              <button onClick={() => panel('new')}>
                <FilePlus2 />
                {t('new')}
              </button>
              <button
                onClick={() => {
                  show(null)
                  projectInput.current?.click()
                }}
              >
                <FolderOpen />
                {t('open')}
              </button>
              <button onClick={save}>
                <FileDown />
                {t('save')}
              </button>
            </div>
          )}
        </div>
        <div className="space" />
        <button aria-label={t('undo')} title={t('undo')} disabled={!stack.back.length} onClick={() => undo()}>
          <Undo2 />
        </button>
        <button
          aria-label={t('redo')}
          title={t('redo')}
          disabled={!stack.forward.length}
          onClick={() => undo(true)}
        >
          <Redo2 />
        </button>
        <div className="rule mid" />
        <div className="menuBox language">
          <button
            aria-label={t('lang')}
            title={t('lang')}
            aria-expanded={menu === 'lang'}
            onClick={() => clickMenu('lang')}
          >
            <Languages />
          </button>
          {menu === 'lang' && (
            <div className="menu layer">
              {languages.map(([k, label]) => (
                <button
                  key={k}
                  lang={k}
                  onClick={() => {
                    chooseLang(k)
                    show(null)
                  }}
                >
                  {label}
                  {k === lang && <Check />}
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="guideBtn" title={t('kit')} aria-label={t('kit')} onClick={() => panel('help')}>
          <BookOpen />
          <span>{t('kit')}</span>
        </button>
        <button className="primary exp" aria-label={t('export')} onClick={() => panel('export')}>
          <Download />
          <span>{t('export')}</span>
        </button>
      </header>
      <div className="workspace">
        <Controls
          p={p}
          imgs={imgs}
          t={t}
          apply={update}
          gallery={() => panel('gallery')}
          help={() => panel('help')}
          edit={(i) => {
            choose(i)
            panel('edit')
          }}
          replace={replace}
          drop={ingest}
          status={status}
        />
        <Stage
          p={p}
          imgs={imgs}
          lang={lang}
          focus={focus}
          setFocus={setFocus}
          view={view}
          setView={setView}
          playing={playing}
          play={play}
        />
      </div>
      <input
        ref={upload}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          if (e.target.files) ingest(e.target.files, replaceTarget.current)
          e.target.value = ''
        }}
      />
      <input
        ref={projectInput}
        type="file"
        hidden
        accept=".foldscape"
        onChange={(e) => {
          if (e.target.files) ingest(e.target.files, 0)
          e.target.value = ''
        }}
      />
      {modal === 'edit' && (
        <Editor
          pic={p.pictures[chosen]}
          s={s}
          img={imgs[chosen]}
          t={t}
          close={close}
          replace={() => replace(chosen)}
          save={(pic) => {
            const pics: [...Project['pictures']] = [...p.pictures]
            pics[chosen] = pic
            update({ ...p, pictures: pics })
            close()
          }}
        />
      )}
      {modal === 'gallery' && (
        <Modal title={t('gallery')} close={close} t={t}>
          <div className="gallery">
            {pairs.map((pair, i) => (
              <button
                key={i}
                onClick={() => {
                  update({
                    ...p,
                    pictures: pictures(i),
                    name: pairNames.some((n) => languages.some(([l]) => p.name === translate(l)(n)))
                      ? t(pairNames[i])
                      : p.name,
                  })
                  close()
                }}
              >
                {pair.map((img) => (
                  <img key={img} src={urlOf('/art/' + img + '.svg')} alt="" />
                ))}
                <span>{t(pairNames[i])}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {modal === 'help' && (
        <Modal title={t('help')} t={t} close={close} wide>
          <p>{t('intro')}</p>
          <div className="diagram">
            <svg viewBox="0 0 400 163" role="img" aria-label={t('measure')}>
              <path d="M200 16V142 M20 142H380" stroke="#9390af" strokeDasharray="4 4" />
              {[-1, 1].map((side) => {
                const eye = 200 + ((side * offset(s)) / s.distance) * 126
                return (
                  <g key={side}>
                    <path d={'M200 16 L' + eye + ' 142'} fill="none" stroke="#aaa1db" strokeWidth="1.5" />
                    <circle cx={eye} cy="142" r="14" fill="#5041c2" />
                    <text x={eye} y="147" textAnchor="middle" fontSize="14" fontWeight="600" fill="white">
                      {side === -1 ? 'A' : 'B'}
                    </text>
                  </g>
                )
              })}
              <polyline
                points={geometry(s)
                  .map((pt) =>
                    [200 + ((pt.x - s.width / 2) * 126) / s.distance, 16 + (pt.z * 126) / s.distance].join(
                      ',',
                    ),
                  )
                  .join(' ')}
                fill="none"
                stroke="#6250db"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <g fontSize="13" fill="#40376b">
                <text x="18" y="56">
                  {s.distance} mm
                </text>
                <path d="M10 16h6m-3 0v126m-3 0h6" stroke="#9390af" />
                <text x="208" y="132">
                  {Math.round(offset(s))} mm
                </text>
              </g>
            </svg>
          </div>
          {(['first', 'second', 'third', 'fourth'] as const).map((k, i) => (
            <div className="step" key={k}>
              <b>{i + 1}</b>
              <div>
                <h3>{t(k)}</h3>
                <p>{k === 'fourth' ? where : t((k + 'Text') as Key)}</p>
              </div>
            </div>
          ))}
          <p className="privacy">
            <LockKeyhole />
            {t('privacy')}
          </p>
        </Modal>
      )}
      {modal === 'export' && (
        <Modal title={t('export')} t={t} close={close}>
          <p className="meta">
            {s.paper} · {count} {t(count === 1 ? 'page' : 'pages')} · {t('flat')} {flatWidth.toFixed(1)} ×{' '}
            {s.height} mm · {quality} ppi
          </p>
          {quality < 150 && (
            <p className="warn">
              <TriangleAlert />
              {t('low')}
            </p>
          )}
          <div className="exports">
            {formats.map(([id, desc, Icon]) => (
              <button
                key={id}
                onClick={() => {
                  close()
                  void busy(() => exportFile(id as Format, p, imgs, lang, view.yaw, view.pitch), 'savingFile')
                }}
              >
                <Icon />
                <span>
                  <strong>{t(id)}</strong>
                  <small>{t(desc)}</small>
                </span>
                <Download />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {(modal === 'new' || modal === 'rename') && (
        <Modal t={t} title={t(modal)} close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (modal === 'new') {
                update(starter())
                setView(initialView)
              } else if (name.trim()) update({ ...p, name: name.trim() })
              close()
            }}
          >
            {modal === 'new' ? (
              <p>{t('fresh')}</p>
            ) : (
              <input
                type="text"
                aria-label={t('name')}
                value={name}
                maxLength={120}
                onChange={(e) => rename(e.target.value)}
                autoFocus
              />
            )}
            <div className="actions">
              <button type="button" onClick={close}>
                {t('cancel')}
              </button>
              <button className="primary" disabled={!name.trim()}>
                {t('done')}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {dragging && <div className="drop">{t('drop')}</div>}
      {task && (
        <div className="busy">
          <span role="status">
            <LoaderCircle />
            {t(task)}
          </span>
        </div>
      )}
      {error && (
        <div className="toast" role="alert">
          {t(error)}
          <button onClick={() => fail(null)} aria-label={t('close')}>
            <X />
          </button>
        </div>
      )}
    </div>
  )
}

async function startApp() {
  let p: Project | null = null,
    offline = false
  try {
    p = await loadDraft()
  } catch {
    offline = true
  }
  p ??= starter()
  const imgs = await loadPair(p)
  createRoot(document.getElementById('root')!).render(<Studio start={{ p, imgs }} offline={offline} />)
}
startApp().catch(() => {
  const root = document.getElementById('root')!
  root.textContent = translate(language())('fail')
})
if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => undefined))
}
