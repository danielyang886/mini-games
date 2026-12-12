import {show,t} from "../language.js"
import { fishingRound, catchWeight } from './rules.js'

const $ = selector => document.querySelector(selector)
const lake = $('#lake')
const play = $('#play')
const share = $('#share')
const message = $('h2')
const query = new URLSearchParams(location.search)
const valid = (key, max) => /^\d{1,10}$/.test(query.get(key)) && Number(query.get(key)) <= max
const target = valid('seed', 0xffffffff) && valid('g', 15000) ? Number(query.get('g')) : null
let seed, casts, index, total, phase, start, frame, pausedAt
let lastAction = -Infinity

function reset(value) {
  cancelAnimationFrame(frame)
  seed = value
  casts = fishingRound(seed)
  phase = 'ready'
  index = total = 0
  lake.className = ''
  $('ol').replaceChildren(...casts.map(() => {
    const item = document.createElement('li')
    item.textContent = '—'
    return item
  }))
  show($('#score'), '0 克', '0 g')
  show($('#turn'), '第 1 / 5 竿', 'Cast 1 / 5')
  show(message, target === null ? '准备好了吗？' : '好友成绩（自报）' + target + ' 克', target===null?'Ready?':'Friend (self-reported) · '+target+' g')
  show(play, '抛竿', 'Cast')
  share.hidden = true
}

function freshSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}

function settle(elapsed) {
  cancelAnimationFrame(frame)
  const cast = casts[index]
  const grams = catchWeight(cast, elapsed)
  total += grams
  const slot = $('ol').children[index++]
  slot.textContent = grams
  slot.className = grams ? 'hit' : 'miss'
  lake.className = grams ? 'caught' : ''
  show($('#score'), total + ' 克', total+' g')
  const result = grams ? '钓到 ' + grams + ' 克！' : elapsed < cast.biteMs ? '提早了！' : '鱼跑了！'
  const outcome = grams ? 'Caught ' + grams + ' g!' : elapsed < cast.biteMs ? 'Too early!' : 'It got away!'
  show(message,result,outcome)
  phase = 'ready'
  show(play, '下一竿', 'Next cast')
  if (index === casts.length) {
    phase = 'done'
    const verdict = target === null ? '共 ' + total + ' 克' :
      total === target ? '平局' : total > target ? '赢了 ' + (total-target) + ' 克' : '输了 ' + (target-total) + ' 克'
    const summary = target === null ? 'Total ' + total + ' g' :
      total === target ? 'Tie' : total > target ? 'Won by ' + (total-target) + ' g' : 'Lost by ' + (target-total) + ' g'
    show(message,result + ' · ' + verdict,outcome + ' · ' + summary)
    show(play, '再挑战同一局', 'Replay round')
    share.hidden = false
    show(share, '复制好友挑战链接', 'Copy challenge link')
  }
}

function tick() {
  const elapsed = performance.now() - start
  const bite = casts[index].biteMs
  if (elapsed >= bite + 700) return settle(elapsed)
  if (elapsed >= bite && lake.className !== 'bite') {
    lake.className = 'bite'
    show(message, '咬钩了！快提竿！', 'A bite! Strike now!')
  }
  frame = requestAnimationFrame(tick)
}

function action() {
  const now = performance.now()
  if (document.hidden || now - lastAction < 220) return
  lastAction = now
  if (phase === 'waiting') return settle(now - start)
  if (phase === 'done') return reset(seed)
  if (phase === 'paused') {
    start += now - pausedAt
  } else {
    start = now
  }
  phase = 'waiting'
  lake.className = ''
  show($('#turn'), '第 ' + (index+1) + ' / 5 竿', 'Cast '+(index+1)+' / 5')
  show(message, '等浮漂下沉…', 'Wait for the float to dip…')
  show(play, '提竿', 'Strike')
  tick()
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'waiting') {
    pausedAt = performance.now()
    cancelAnimationFrame(frame)
    phase = 'paused'
    show(message, '已暂停', 'Paused')
    show(play, '继续钓鱼', 'Resume fishing')
  }
})
play.onclick = action
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.target.closest('button:not(#play),a')) return
  event.preventDefault()
  if (!event.repeat) action()
})
$('#new').onclick = () => {
  history.replaceState(null, '', location.pathname)
  location.reload()
}
share.onclick = async () => {
  const url = new URL(location.pathname, location.origin)
  url.search = new URLSearchParams({ seed, g: total })
  try {
    await navigator.clipboard.writeText(url.href)
    show(share, '已复制，发给好友比一比！', 'Copied! Challenge a friend.')
  } catch {
    prompt(t('复制挑战链接发给好友','Copy this challenge link'), url.href)
  }
}
reset(valid('seed', 0xffffffff) ? Number(query.get('seed')) : freshSeed())
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('../../sw.js')
