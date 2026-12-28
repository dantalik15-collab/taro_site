import { build } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

// Keep all media local to one file. Opening a file:// URL can't depend on a
// module server, cross-origin font requests or Howler fetching MP3s over XHR.
const { output } = await build({
  base: './',
  mode: 'offline',
  build: {
    write: false,
    assetsInlineLimit: 100000,
    modulePreload: false,
    chunkSizeWarningLimit: 1000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
function asset(ext) {
  const matches = output.filter((part) => part.fileName.endsWith(ext))
  if (matches.length !== 1) throw Error('Expected one bundle for ' + ext)
  return matches[0]
}
const mime = { mp3: 'audio/mpeg', webp: 'image/webp', svg: 'image/svg+xml' }
async function inline(source, pattern) {
  for (const [path, name, ext] of source.matchAll(pattern)) {
    const data = await readFile('public/' + name, 'base64')
    source = source.replaceAll(path, 'data:' + mime[ext] + ';base64,' + data)
  }
  return source
}
const html = await inline(asset('.html').source, /\.\/(star\.(svg))/g)
const js = await inline(asset('.js').code, /\.\/((?:sound|art)\/[\w-]+\.(mp3|webp))/g)
const css = await inline(asset('.css').source, /\.\.\/((?:art\/)?[\w-]+\.(webp|svg))/g)
const bundled = html
  .replace(
    /<script [^>]*src="[^"]+\.js"><\/script>/,
    () => '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script>',
  )
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
const licenses = await Promise.all(
  [
    'public/licenses/alegreya.txt',
    'public/licenses/cormorant.txt',
    'node_modules/howler/LICENSE.md',
    'node_modules/pixi.js/LICENSE',
  ].map((file) => readFile(file, 'utf8')),
)
const notes = licenses.join('\n').replaceAll('--', '—') + '\nGSAP https://gsap.com/standard-license'
await mkdir('offline', { recursive: true })
await writeFile('offline/Taro.html', bundled + '\n<!--\n' + notes + '\n-->\n')
