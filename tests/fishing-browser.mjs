import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { fishingRound } from '../games/fishing/rules.js'

const server = await preview({preview:{host:'127.0.0.1',port:0}})
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({hasTouch:true, viewport:{width:360,height:680}})
  page.setDefaultTimeout(5000)
  await page.clock.install()
  await page.goto(server.resolvedUrls.local[0] + 'games/fishing/?seed=42')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()+1000)))
  const tap = () => page.tap('#play')
  const advance = ms => page.clock.runFor(ms)
  const casts = fishingRound(42)
  let total = 0
  for (const [i,cast] of casts.entries()) {
    await tap()
    if (i === 0) {
      await tap()
      assert.equal(await page.innerText('#play'),'提竿')
      await advance(400)
      await tap()
      assert.match(await page.innerText('h2'),/提早/)
    } else if (i === 1) {
      await advance(cast.biteMs+800)
      assert.match(await page.innerText('h2'),/跑了/)
    } else {
      if (i === 2) {
        await page.evaluate(() => {
          Object.defineProperty(document,'hidden',{value:true,configurable:true})
          document.dispatchEvent(new Event('visibilitychange'))
          delete document.hidden
        })
        await advance(6000)
        assert.equal(await page.innerText('#play'),'继续钓鱼')
        await tap()
      }
      await advance(cast.biteMs+100)
      await tap()
      total += cast.grams
    }
    assert.equal(await page.innerText('#score'),total+' 克')
    await advance(300)
  }
  await page.evaluate(() => { navigator.clipboard.writeText = async text => { window.link = text } })
  await page.tap('#share')
  const link = await page.evaluate(() => window.link)
  assert.ok(link.endsWith('?seed=42&g='+total))
  await tap()
  assert.equal(await page.innerText('#score'),'0 克')
  await page.goto(link)
  assert.match(await page.innerText('h2'),new RegExp(total+' 克'))
  await page.setViewportSize({width:680,height:360})
  assert.ok(await page.evaluate(() => document.querySelector('#play').getBoundingClientRect().bottom <= innerHeight))
  for (const [i,cast] of casts.entries()) {
    await tap()
    await advance(i < 2 ? 350 : cast.biteMs+100)
    await tap()
    await advance(300)
  }
  assert.match(await page.innerText('h2'),/平局/)
  await page.tap('#new')
  await page.waitForURL('**/games/fishing/')
  assert.equal(await page.innerText('#score'),'0 克')
  console.log('触控、重复输入、提前、超时、暂停、五竿结算、分享、横屏平局和换局通过')
} finally {
  await browser.close()
  await server.close()
}
