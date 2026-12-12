import { build } from 'vite'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'

const embedded = {}
for (const path of ['mark.svg', ...(await readdir('public/art')).map((file) => 'art/' + file)]) {
  embedded['/' + path] = 'data:image/svg+xml;base64,' + (await readFile('public/' + path)).toString('base64')
}
const result = await build({
  configFile: false,
  base: './',
  publicDir: false,
  define: { __EMBEDDED__: JSON.stringify(embedded) },
  build: {
    write: false,
    modulePreload: false,
    assetsInlineLimit: 100000,
    license: true,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const output = result.output
const js = output.find((item) => item.type === 'chunk' && item.isEntry).code
const get = (ext) => output.find((item) => item.fileName.endsWith(ext)).source
const html = get('index.html')
  .replace(/<link rel="(?:manifest|apple-touch-icon)".*?>/g, '')
  .replace(/<meta property="og:image".*?>/, '')
  .replace('./mark.svg', embedded['/mark.svg'])
  .replace(/<link rel="stylesheet".*?>/, () => '<style>' + get('.css') + '</style>')
  .replace(
    /<script type="module".*?<\/script>/,
    () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      get('license.md').replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
await mkdir('output', { recursive: true })
await writeFile('output/Foldscape.html', html)
console.log('单文件版', Buffer.byteLength(html), '字节')
