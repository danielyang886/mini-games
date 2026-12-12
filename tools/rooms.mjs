import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {start,resolveRound} from '../games/grid-duel/rules.js'

const rooms=new Map()
function update({room,token,action,round,game,cell}){
  if(typeof token!=='string'||!/^\d+(-\d+){5}$/.test(token))throw Error()
  if(action==='create'){
    if(rooms.size>=500)return {error:'房间已满',fatal:true}
    room=crypto.randomUUID()
    rooms.set(room,{keys:[token],game:0,state:start(),moves:[],votes:[],last:[]})
  }
  const r=rooms.get(room)
  if(!r)return {error:'房间已失效，请重新建房',fatal:true}
  if(action==='join'&&r.keys.length===1&&token!==r.keys[0])r.keys.push(token)
  const seat=r.keys.indexOf(token)
  if(seat<0)return {error:'房间已有两位玩家',fatal:true}
  r.time=Date.now()
  if(action==='move'||action==='again'){
    if(game!==r.game||round!==r.state.round||r.keys.length!==2)return {error:'轮次已变更'}
    if(action==='move'){
      if(round>=8||r.moves[seat]!=null||!Number.isInteger(cell)||r.state.board[cell]!==0)return {error:'落子无效'}
      r.moves[seat]=cell
      if(r.moves[0]!=null&&r.moves[1]!=null){
        r.state=resolveRound(r.state,...r.moves)
        r.last=r.moves
        r.moves=[]
      }
    }else if(round===8){
      r.votes[seat]=true
      if(r.votes[0]&&r.votes[1]){
        r.game++
        r.state=start()
        r.votes=[]
        r.last=[]
      }
    }
  }
  return {...r.state,room,seat,game:r.game,last:r.last,ready:r.keys.length===2,
    locked:r.moves[seat]!=null,agreed:!!r.votes[seat]}
}
setInterval(()=>{
  for(const [id,r] of rooms)if(Date.now()-r.time>1800000)rooms.delete(id)
},60000).unref()

const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2',jpg:'image/jpeg',webmanifest:'application/manifest+json'}
export const server=createServer(async(req,res)=>{
  try{
    if(req.url==='/rooms'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
      let body=''
      for await(const chunk of req){
        body+=chunk
        if(body.length>1024)throw Error()
      }
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify(update(JSON.parse(body))))
      return
    }
    let path=new URL(req.url,'http://localhost').pathname
    if(path.endsWith('/'))path+='index.html'
    const mime=types[path.split('.').pop()]
    if(!mime||!/^\/[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..'))throw Error()
    let file=await readFile(new URL('../dist'+path,import.meta.url))
    if(path==='/games/grid-duel/index.html')file=file.toString().replace('<head>','<head><meta name="rooms">')
    // 房间版始终加载当前服务上的页面。
    if(path==='/sw.js')file='self.addEventListener("install",()=>self.skipWaiting())'
    res.setHeader('Content-Type',mime)
    res.end(file)
  }catch{res.writeHead(400);res.end()}
})
if(import.meta.main)server.listen(Number(process.env.PORT||4174),process.env.HOST||'127.0.0.1')
