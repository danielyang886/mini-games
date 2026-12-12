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
  $('#score').textContent = '0 克'
  $('#turn').textContent = '第 1 / 5 竿'
  message.textContent = target === null ? '准备好了吗？' : '好友成绩（自报）' + target + ' 克'
  play.textContent = '抛竿'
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
  $('#score').textContent = total + ' 克'
  const result = grams ? '钓到 ' + grams + ' 克！' : elapsed < cast.biteMs ? '提早了！' : '鱼跑了！'
  message.textContent = result
  phase = 'ready'
  play.textContent = '下一竿'
  if (index === casts.length) {
    phase = 'done'
    const verdict = target === null ? '共 ' + total + ' 克' :
      total === target ? '平局' : total > target ? '赢了 ' + (total-target) + ' 克' : '输了 ' + (target-total) + ' 克'
    message.textContent = result + ' · ' + verdict
    play.textContent = '再挑战同一局'
    share.hidden = false
    share.textContent = '复制好友挑战链接'
  }
}

function tick() {
  const elapsed = performance.now() - start
  const bite = casts[index].biteMs
  if (elapsed >= bite + 700) return settle(elapsed)
  if (elapsed >= bite && lake.className !== 'bite') {
    lake.className = 'bite'
    message.textContent = '咬钩了！快提竿！'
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
  $('#turn').textContent = '第 ' + (index+1) + ' / 5 竿'
  message.textContent = '等浮漂下沉…'
  play.textContent = '提竿'
  tick()
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'waiting') {
    pausedAt = performance.now()
    cancelAnimationFrame(frame)
    phase = 'paused'
    message.textContent = '已暂停'
    play.textContent = '继续钓鱼'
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
    share.textContent = '已复制，发给好友比一比！'
  } catch {
    prompt('复制挑战链接发给好友', url.href)
  }
}
reset(valid('seed', 0xffffffff) ? Number(query.get('seed')) : freshSeed())
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('../../sw.js')
