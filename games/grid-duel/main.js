import { t, onLanguage } from "../language.js";
import {start, resolveRound} from './rules.js'

const $ = s => document.querySelector(s)
const lock = $('#lock'), status = $('p'), invite = $('input')
const icons = ['', '●','◆','✕']
let state, mode, pick, first, passing, last, seat, room, token, busy, epoch=0
const cells = Array.from({length:25}, (_,i)=>{
  const el = document.createElement('button')
  $('#board').append(el)
  el.onclick = ()=>{ pick=i; render() }
  el.onkeydown = e=>{
    const delta = {ArrowUp:-5,ArrowDown:5,ArrowLeft:-1,ArrowRight:1}[e.key]
    if(!delta) return
    e.preventDefault()
    for(let j=i+delta; cells[j]; j+=delta){
      if(!cells[j].disabled){ cells[j].focus(); break }
    }
  }
  return el
})
function computer(){
  let best=-1, choice
  state.board.forEach((v,i)=>{
    if(v) return
    const near=[i-5,i+5,i%5?i-1:-1,i%5<4?i+1:-1]
    const weight=near.reduce((s,j)=>s+([.14, .38, 1][state.board[j]]||0), Math.random()*1.25)
    if(weight>best){best=weight;choice=i}
  })
  return choice
}
function begin(next){
  epoch++
  mode=next
  state=start()
  pick=first=null
  passing=busy=false
  last=[]
  seat=0
  invite.hidden=true
  if(mode==='solo') first=computer()
  render()
}
function render(){
  const net=mode==='online', end=state.round===8
  const names=mode==='solo'?[t('你', "You"),t('电脑', "CPU")]:[t('紫方', "Purple"),t('橙方', "Orange")]
  const turn=mode==='pair' && first!==null?1:seat
  const waiting=net && (!state.ready || state.locked || state.agreed)
  $('strong').textContent=t('第 ', "Round ")+Math.min(8,state.round+1)+t('/8 轮', "/8")
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.id===mode))
  names.forEach((name,i)=>{
    $('section .p'+(i+1)+' span').textContent=name
    $('section .p'+(i+1)+' b').textContent=state.scores[i]
  })
  cells.forEach((el,i)=>{
    const owner=state.board[i]
    el.disabled=!!owner||end||passing||waiting||busy
    const selected=pick===i
    el.className='p'+(selected?turn+1:owner)+(selected?' pick':last.includes(i)?' fresh':'')
    el.textContent=icons[selected?turn+1:owner]
    el.setAttribute('aria-label',String.fromCharCode(65+i%5)+(1+Math.floor(i/5))+' '+(selected?t('已选择', "Selected"):[t('空格', "Empty"),...names,t('障碍', "Blocked")][owner]))
  })
  const diff=state.scores[0]-state.scores[1]
  const result=diff===0?t('平局', "Tie"):names[diff>0?0:1]+t('获胜！',diff>0&&mode==='solo'?' win!':' wins!')
  status.textContent=end?result+(state.agreed?t(' · 等待对方再来一局', " \u00b7 Waiting for rematch"):''):
    passing?t('请把设备交给橙方', "Pass the device to Orange"):net&&!state.ready?t('复制上方链接邀请好友', "Copy the link above to invite a friend"):state.locked?t('已锁定，等待对手', "Locked in. Waiting for opponent"):
    (net?t('你是', "You are "):'')+names[turn]+(pick===null?t(' · 请选择空格', " \u00b7 Pick an empty cell"):t(' · 可改选，确认后锁定', " \u00b7 Change your pick or lock in"))
  lock.disabled=busy||waiting||(!passing&&!end&&pick===null)
  lock.textContent=end?t('再来一局', "Rematch"):passing?t('我是橙方，开始选格', "Orange ready"):state.locked?t('已锁定', "Locked"):t('锁定落子', "Lock in")
}
lock.onclick=()=>{
  if(mode==='online') return sync(state.round===8?'again':'move')
  if(state.round===8) return begin(mode)
  if(passing){passing=false;render();return}
  if(first===null){first=pick;passing=true}
  else{
    last=mode==='solo'?[pick,first]:[first,pick]
    state=resolveRound(state,...last)
    first=mode==='solo'?computer():null
  }
  pick=null
  render()
}
$('#help').onclick=()=>$('dialog').showModal()
for(const id of ['solo','pair']) $('#'+id).onclick=()=>{
  history.replaceState(null,'',location.pathname)
  begin(id)
}
begin('solo')
onLanguage(render)

let timer, request=0
async function sync(action){
  clearTimeout(timer)
  if(busy)return
  const current=epoch, serial=++request
  busy=action!=="poll"
  if(action!=='poll') render()
  try{
    const res=await fetch('/rooms',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({room,token,action,cell:pick,round:state.round,game:state.game}),signal:AbortSignal.timeout(6000)})
    const data=await res.json()
    if(current!==epoch||serial!==request)return
    if(data.error){
      status.textContent=t(data.error,({'房间已满':'Room limit reached','房间已失效，请重新建房':'Room expired. Create a new one.','房间已有两位玩家':'Room already has two players','轮次已变更':'Round changed','落子无效':'Invalid move'})[data.error] || 'Room error')
      if(data.fatal)return
      pick=null
    }else{
      room=data.room
      seat=data.seat
      localStorage.setItem(room,token)
      history.replaceState(null,'','#'+room)
      invite.value=location.href
      invite.hidden=data.ready
      if(data.locked||state.round!==data.round||state.game!==data.game)pick=null
      state=data
      last=data.last
    }
    busy=false
    render()
  }catch{
    if(current!==epoch||serial!==request)return
    status.textContent=t('连接中断，正在重试…', "Reconnecting\u2026")
    busy=false
  }
  if(current===epoch)timer=setTimeout(()=>{if(current===epoch&&!busy)sync(!room?'create':state.game==null?'join':'poll')},950)
}
function connect(id){
  begin('online')
  room=id
  token=(id&&localStorage.getItem(id))||Array.from(crypto.getRandomValues(new Uint32Array(6))).join('-')
  sync(id?'join':'create')
}
if($('meta[name=rooms]')){
  $('#online').hidden=false
  $('#online').onclick=()=>connect('')
  invite.onclick=()=>invite.select()
  if(location.hash)connect(location.hash.slice(1))
}
