import { geometry, type Lang } from './geometry'
import { translate } from './copy'
import { drawPaper } from './render'
import { createMotion } from './motion'
import { type Project } from './storage'
import { resolution, surface, texture, type Pair } from './texture'
import { printPDF } from './print'

export type Format = 'pdf' | 'png' | 'html' | 'current'
export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name.replace(/[<>:"/\\|?*]/g, '_')
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export function pixels(c: HTMLCanvasElement) {
  return c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
}
function png(c: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('fail')))),
  )
}
// Canvas 编码器通常写入 96 ppi。按实际采样密度写入唯一的 PNG pHYs 块。
async function physicalPNG(c: HTMLCanvasElement, dpi: number) {
  const image = await png(c)
  const bytes = new DataView(await image.arrayBuffer())
  const chunk = new Uint8Array(21)
  const view = new DataView(chunk.buffer)
  view.setUint32(0, 9)
  view.setUint32(4, 0x70485973)
  view.setUint32(8, Math.round(dpi / 0.0254))
  view.setUint32(12, Math.round(dpi / 0.0254))
  view.setUint8(16, 1)
  let crc = 0xffffffff
  for (const n of chunk.subarray(4, 17)) {
    crc ^= n
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  view.setUint32(17, ~crc)
  for (let i = 8; i + 12 <= bytes.byteLength;) {
    const type = bytes.getUint32(i + 4),
      size = bytes.getUint32(i) + 12
    if (type === 0x70485973 || type === 0x49444154) {
      return new Blob([image.slice(0, i), chunk, image.slice(type === 0x70485973 ? i + size : i)], {
        type: 'image/png',
      })
    }
    i += size
  }
  throw new Error('fail')
}
function interactive(p: Project, flat: HTMLCanvasElement, lang: Lang) {
  const t = translate(lang)
  const title = p.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  // 只附带裁剪后的平面图及数值型几何。标题不参与脚本拼接。
  const html = `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${title} · Foldscape</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f3f8;color:#282737;font:16px system-ui,sans-serif;display:grid;grid-template-rows:auto 1fr auto auto;place-items:center;height:100vh;height:100dvh;padding:5vh 12px;gap:12px}
h1{font-size:1.3rem;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:90vw}
canvas{width:100%;height:100%;min-height:0;touch-action:none;cursor:grab;max-width:1150px}
div{display:flex;align-items:center;gap:12px}button{background:white;border:1px solid #dddde6;height:42px;min-width:42px;font:bold 16px system-ui;border-radius:50px;cursor:pointer}
input{accent-color:#5a4cec;width:min(43vw,350px)}small{color:#59586e}
</style><h1>${title}</h1><canvas aria-label="${t('drag')}"></canvas>
<div><button id="play" aria-label="${t('play')}">▶</button><button id="a">A</button><input type="range" aria-label="${t('look')}" min="-100" max="100" step="0.1" value="-48"><button id="b">B</button></div>
<small>Foldscape · ${t('drag')}</small><script>
const draw=${drawPaper.toString()}, motion=(${createMotion.toString()})(), s=${JSON.stringify(p.settings)}, pts=${JSON.stringify(geometry(p.settings))};
const can=document.querySelector('canvas'),slider=document.querySelector('input'),img=new Image(),playBtn=document.querySelector('#play');
let tex,start,frame,active=false;
function show(){
  if(!tex)return;
  const k=Math.min(devicePixelRatio,(active&&!motion?710:1550)/can.clientWidth,(active&&!motion?480:1100)/can.clientHeight);
  if(can.width!==Math.round(can.clientWidth*k))can.width=Math.round(can.clientWidth*k);
  if(can.height!==Math.round(can.clientHeight*k))can.height=Math.round(can.clientHeight*k);
  const value=slider.value/100;
  draw(can,tex,s,pts,s.angle*value,17*(1-value**4),1,active?motion:undefined)
}
function toggle(on){active=on;cancelAnimationFrame(frame);playBtn.textContent=on?'Ⅱ':'▶';
playBtn.setAttribute('aria-label',on?'${t('pause')}':'${t('play')}');
if(on){start=performance.now()-Math.asin(slider.value/100)*1350;frame=requestAnimationFrame(tick)}}
function tick(t){slider.value=Math.sin((t-start)/1350)*100;show();if(active)frame=requestAnimationFrame(tick)}
function set(v){toggle(false);slider.value=v;show()}
playBtn.onclick=()=>toggle(!active);
document.querySelector('#a').onclick=()=>set(-100);document.querySelector('#b').onclick=()=>set(100);
slider.oninput=()=>set(slider.value); window.onresize=show;
let origin;
can.onpointerdown=e=>{toggle(false);origin=[e.clientX,Number(slider.value)];can.setPointerCapture(e.pointerId)};
can.onpointermove=e=>{if(can.hasPointerCapture(e.pointerId))set(origin[1]+(e.clientX-origin[0])*240/can.clientWidth)};
img.onload=()=>{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
const ctx=c.getContext('2d');ctx.drawImage(img,0,0);tex=ctx.getImageData(0,0,img.width,img.height);show();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle(true)};
img.src='${flat.toDataURL('image/jpeg', 0.95)}';
</script></html>`
  return new Blob([html], { type: 'text/html;charset=utf-8' })
}
export async function exportFile(
  fmt: Format,
  p: Project,
  imgs: Pair,
  lang: Lang,
  yaw: number,
  pitch: number,
) {
  const s = p.settings
  const flat = texture(
    p,
    imgs,
    fmt === 'html' ? Math.min(160, (3600 * 25.4) / geometry(s).at(-1)!.u) : resolution(s),
  )
  if (fmt === 'pdf') {
    const bytes = await printPDF(s, flat, lang)
    download(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), p.name + '.pdf')
  } else if (fmt === 'html') {
    download(interactive(p, flat, lang), p.name + '.html')
  } else if (fmt === 'current') {
    const c = surface(2560, 1800)
    drawPaper(c, pixels(flat), s, geometry(s), yaw, pitch, 1)
    download(await png(c), p.name + '-3D.png')
  } else download(await physicalPNG(flat, resolution(s)), p.name + '.png')
}
