import {server} from '../tools/rooms.mjs'
import {chromium,firefox} from 'playwright'
import assert from 'node:assert/strict'
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const base='http://127.0.0.1:'+server.address().port+'/'
const a=await chromium.launch({channel:'chrome'})
const b=await firefox.launch()
try{
  const p=await a.newPage({locale:"zh-CN",viewport:{width:320,height:568},hasTouch:true})
  const q=await b.newPage({locale:"en-US"})
  for(const page of [p,q])page.setDefaultTimeout(6500)
  await p.goto(process.env.SITE||base)
  await p.click('a[href="./games/grid-duel/"]')
  for(let i=0;i<8;i++){
    await p.locator('#board button:enabled').first().tap()
    await p.tap('#lock')
  }
  await p.waitForSelector('#lock:text("再来一局")')
  await p.click('#pair')
  await p.focus('#board button')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('Space')
  await p.click('#lock')
  assert.equal(await p.locator('.pick').count(),0)
  await p.click('#lock')
  await p.locator('#board button').nth(1).click()
  await p.click('#lock')
  await p.waitForSelector('.p3')
  await p.goto(base+'games/grid-duel/')
  await p.click('#online')
  await p.waitForSelector('input:visible')
  await q.goto(await p.inputValue('input'))
  for(let i=0;i<8;i++){
    await p.locator('#board button').nth(i).click()
    await p.click('#lock')
    await p.waitForSelector('#lock:text("已锁定")')
    if(!i){
      await p.reload()
      await p.waitForSelector('#lock:text("已锁定")')
      const room=p.url().split('#')[1]
      const token=await p.evaluate(id=>localStorage.getItem(id),room)
      const post=async data=>(await fetch(base+'rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room,token,game:0,round:0,...data})})).json()
      assert.ok((await post({action:'move',cell:2})).error)
      assert.ok((await post({action:'join',token:'1-2-3-4-5-6'})).fatal)
      assert.deepEqual((await post({action:'poll'})).last,[])
    }
    await q.locator('#board button').nth(24-i).click()
    await q.click('#lock')
    for(const page of [p,q])await page.waitForSelector('#board button.p1:nth-child('+(i+1)+')')
  }
  await p.click('#lock:text("再来一局")')
  await q.click('#lock:text("Rematch")')
  await p.waitForSelector('strong:text("第 1/8 轮")')
  await q.waitForSelector('strong:text("Round 1/8")')
  console.log('练习、同屏、房间及重赛通过')
}finally{await a.close();await b.close();server.close()}
