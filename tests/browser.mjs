import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { mkdir, readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = server.resolvedUrls.local[0]
const dir = 'output/playwright/'
await mkdir(dir, { recursive: true })
const browsers = { chrome: chromium, firefox, webkit }
let browser
const names = process.argv.slice(2)
try {
  for (const name of names.length ? names : ['chrome']) {
    browser = await browsers[name].launch(
      name === 'chrome' ? { channel: process.env.CHROME_CHANNEL || 'chrome' } : {},
    )
    const context = await browser.newContext({
      viewport: { width: 1366, height: 850 },
      locale: 'en-US',
      acceptDownloads: true,
    })
    const page = await context.newPage()
    const errors = []
    context.on('weberror', (e) => errors.push(String(e.error())))
    page.setDefaultTimeout(8000)
    const at = (s) => page.locator(s)
    const click = (s) => at(s).first().click()
    const snap = async (key) => {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: dir + name + '-' + key + '.png' })
    }
    const set = async (selector, value) => {
      await at(selector).first().fill(String(value))
      await at(selector).first().press('Enter')
    }
    const get = async (selector, filename) => {
      const request = page.waitForEvent('download', { timeout: 15000 })
      await click(selector)
      const download = await request
      const file = dir + name + '-' + filename
      await download.saveAs(file)
      return readFile(file)
    }
    await page.goto(url)
    await at('.paperArea canvas').waitFor()
    await page.waitForFunction(() => document.querySelector('.paperArea canvas').width > 400)
    await snap('studio')
    console.log(name, '编辑器', browser.version())
    if (name === 'chrome') {
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
      const issues = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      )
      assert.deepEqual(issues, [])
    }
    await click('.side.b')
    assert.equal(await at('.degrees').textContent(), '45°')
    await click('.side.a')
    assert.equal(await at('.degrees').textContent(), '-45°')
    await click('.play')
    await page.waitForFunction(() => document.querySelector('.degrees').textContent !== '-45°')
    await click('.play')
    await click('.level')
    await click('.exp')
    const html = await get('.exports button:nth-child(2)', 'alpine.html')
    assert.ok(html.length > 30000)
    const card = await context.newPage()
    card.setDefaultTimeout(7000)
    await card.goto(pathToFileURL(dir + name + '-alpine.html').href)
    await card.locator('#b').click()
    await card.waitForFunction(() => document.querySelector('canvas').width > 400)
    assert.equal(await card.locator('input').inputValue(), '100')
    await card.locator('#a').click()
    assert.equal(await card.locator('input').inputValue(), '-100')
    await card.screenshot({ path: dir + name + '-card.png' })
    await card.close()
    assert.deepEqual(errors, [])
    console.log(name, '独立卡片')
    await click('.language>button')
    await click('button[lang=zh]')
    await snap('zh')
    await click('.exp')
    const pdf = await get('.exports button:first-child', 'alpine.pdf')
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
    for (const [n, file] of [
      [3, 'flat.png'],
      [4, 'snapshot.png'],
    ]) {
      await click('.exp')
      const png = await get('.exports button:nth-child(' + n + ')', file)
      assert.equal(png.readUInt32BE(16), n === 3 ? 2989 : 2560)
      assert.equal(png.readUInt32BE(20), n === 3 ? 1417 : 1800)
      if (n === 3) {
        const pos = png.indexOf('pHYs')
        assert.ok(pos > 0)
        assert.equal(png.readUInt32BE(pos + 4), 11811)
        assert.equal(png.readUInt32BE(pos + 8), 11811)
        assert.equal(png[pos + 12], 1)
      }
    }
    console.log(name, '导出 PDF、展开图和 3D 快照')
    await click('.tabs button:nth-child(2)')
    await set('.dimensions input', 460)
    await click('.guides')
    assert.equal(await at('.guides').getAttribute('aria-checked'), 'true')
    await click('.sheetNav button:last-child')
    assert.ok((await at('.sheetNav span').textContent()).includes('2 /'))
    await snap('layout')
    await click('.tabs button')
    await set('.dimensions input', 450)
    await page.reload()
    await at('.paperArea canvas').waitFor()
    assert.equal(await at('.dimensions input').first().inputValue(), '450', '修改后立即刷新')
    await set('.dimensions input', 460)
    await click('.link')
    await click('.gallery button:nth-child(2)')
    await click('.crop')
    await click('.editTools button:nth-child(2)')
    await click('.editTools button:nth-child(3)')
    await at('dialog input[type=range]').fill('2')
    await click('.actions .primary')
    await click('.swap')
    await click('.fileMenu>button')
    const raw = await get('.fileMenu .menu button:last-child', 'saved.foldscape')
    const doc = JSON.parse(raw.toString())
    assert.equal(doc.settings.width, 460)
    assert.equal(doc.pictures[1].turn, 1)
    assert.equal(doc.pictures[1].flip, true)
    assert.equal(doc.pictures[1].zoom, 2)
    await page.reload()
    await at('.paperArea canvas').waitFor()
    assert.equal(await at('.dimensions input').first().inputValue(), '460')
    await at('input[type=file]')
      .first()
      .setInputFiles(dir + name + '-studio.png')
    await at('.busy').waitFor({ state: 'hidden' })
    await click('.fileMenu>button')
    const uploaded = JSON.parse(
      (await get('.fileMenu .menu button:last-child', 'photo.foldscape')).toString(),
    )
    assert.ok(uploaded.pictures[0].src.startsWith('data:image/'))
    await at('input[type=file]')
      .last()
      .setInputFiles({ name: 'bad.foldscape', mimeType: 'application/json', buffer: Buffer.from('{}') })
    await at('.toast').waitFor()
    await click('.toast button')
    await at('input[type=file]')
      .last()
      .setInputFiles(dir + name + '-saved.foldscape')
    await at('.busy').waitFor({ state: 'hidden' })
    await click('.fileMenu>button')
    assert.deepEqual(
      JSON.parse((await get('.fileMenu .menu button:last-child', 'reload.foldscape')).toString()),
      doc,
    )
    console.log(name, '多页、裁剪、文件校验、图片替换和草稿恢复')
    await set('.dimensions input', 181)
    await page.keyboard.press('Control+z')
    assert.equal(await at('.dimensions input').first().inputValue(), '460')
    await page.keyboard.press('Control+y')
    assert.equal(await at('.dimensions input').first().inputValue(), '181')
    await click('.language>button')
    await click('button[lang=pt]')
    for (const [width, height] of [
      [320, 680],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1320, 800],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(100)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, '页面横向溢出')
      if (width === 390) {
        await snap('mobile')
        await click('.expand')
        await click('.degrees')
        assert.equal(await at('.degrees').textContent(), '0°')
        await click('.expand')
        await click('.guideBtn')
        await snap('help')
        await page.keyboard.press('Escape')
      }
    }
    if (name === 'chrome') {
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
      await context.setOffline(true)
      await page.reload()
      await at('.stage canvas').waitFor()
      assert.equal(await at('.dimensions input').first().inputValue(), '181')
      await click('.exp')
      await get('.exports button:first-child', 'offline.pdf')
      await context.setOffline(false)
      console.log(name, '离线刷新和 PDF 导出')
      const standalone = await browser.newPage({ locale: 'en-US' })
      const requests = []
      standalone.on('request', (r) => {
        if (/^https?:/.test(r.url())) requests.push(r.url())
      })
      await standalone.goto(pathToFileURL('output/Foldscape.html').href)
      await standalone.locator('.paperArea canvas').waitFor({ timeout: 8000 })
      await standalone.locator('.link').click()
      await standalone.locator('.gallery button').last().click()
      await standalone.locator('.exp').click()
      const pdf = standalone.waitForEvent('download', { timeout: 15000 })
      await standalone.locator('.exports button').first().click()
      await (await pdf).saveAs(dir + 'portable.pdf')
      assert.deepEqual(requests, [])
      await standalone.close()
      console.log(name, '单文件版无网络请求')
    }
    assert.deepEqual(errors, [])
    console.log(name, '通过')
    await browser.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
