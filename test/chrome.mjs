// Loads dist/ into the installed Chrome with a throwaway profile and checks real pages.
// Usage: node test/chrome.mjs [extra.md ...]   (extra files are only opened and photographed)
import { spawn } from 'node:child_process'
import { chmod, copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const temp = await mkdtemp(join(tmpdir(), 'rastchin-'))
const shots = process.env.SHOTS ?? temp
const chrome = spawn(
  CHROME,
  ['--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', `--user-data-dir=${temp}/profile`,
    '--no-first-run', '--no-default-browser-check', '--use-mock-keychain', '--window-size=1400,1000', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
)
let id = 0, buffer = ''
const pending = new Map()
chrome.stdio[4].setEncoding('utf8').on('data', (chunk) => {
  const parts = (buffer + chunk).split('\0')
  buffer = parts.pop()
  for (const part of parts) {
    const { id, result, error } = JSON.parse(part)
    if (!pending.has(id)) continue
    const [ok, fail] = pending.get(id)
    pending.delete(id)
    error ? fail(new Error(error.message)) : ok(result)
  }
})
const send = (method, params = {}, sessionId) =>
  new Promise((ok, fail) => {
    pending.set(++id, [ok, fail])
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0')
  })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function open(url) {
  const { targetId } = await send('Target.createTarget', { url })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const run = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId)
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const until = async (expression) => {
    for (let i = 0; i < 80; i++) {
      if (await run(expression).catch(() => false)) return
      await sleep(100)
    }
    throw new Error(`Timed out: ${expression} on ${url}`)
  }
  const shot = async (name, full = true) => {
    const { data } = await send('Page.captureScreenshot', { captureBeyondViewport: full }, sessionId)
    await writeFile(join(shots, name), Buffer.from(data, 'base64'))
  }
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, sessionId)
  const media = (media) => send('Emulation.setEmulatedMedia', { media }, sessionId)
  const scheme = (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] }, sessionId)
  return { run, until, shot, size, scheme, media }
}

const server = createServer((req, res) => {
  const html = req.url.startsWith('/page')
  res.setHeader('content-type', html ? 'text/html; charset=utf-8' : 'text/plain')
  res.end(html ? '<h1>صفحه</h1><i class="katex">k</i>' : `# سلام\n\n${req.url.includes('?') ? 'متن' : 'اشتباه'}`)
}).listen(0, '127.0.0.1')

try {
  const { id: extension } = await send('Extensions.loadUnpacked', { path: resolve('dist') })
  const settings = await open('chrome://extensions')
  await settings.until('!!chrome.developerPrivate')
  await settings.run(`chrome.developerPrivate.updateExtensionConfiguration({ extensionId: '${extension}', fileAccess: true })`)
  await sleep(1000)

  // Persian document
  const page = await open(pathToFileURL(resolve('test/fixtures/mixed.md')).href)
  await page.until(`!!document.querySelector('.mermaid svg')`)
  await page.run(`window.$t = (s, t) => [...document.querySelectorAll('article ' + s)].find((e) => e.textContent.includes(t));
    window.$d = (e) => getComputedStyle(e).direction;
    window.$x = (e, t) => { const w = document.createTreeWalker(e, 4); while (w.nextNode()) { const i = w.currentNode.data.indexOf(t);
      if (i >= 0) { const r = document.createRange(); r.setStart(w.currentNode, i); r.setEnd(w.currentNode, i + t.length); return r.getBoundingClientRect().x } } throw new Error('no ' + t) }; 0`)
  const check = async (name, expression, expected = true, on = page) => assert.deepEqual(await on.run(expression), expected, name)
  await check('page is RTL', `document.documentElement.dir`, 'rtl')
  await check('heading with mostly English names', `$d($t('h1', 'نصب'))`, 'rtl')
  await check('starts with English', `$d($t('p', 'GitHub Desktop'))`, 'rtl')
  await check('starts with code', `$d($t('p', 'صفحه‌هاست'))`, 'rtl')
  await check('English paragraph', `$d($t('p', 'entirely'))`, 'ltr')
  await check('list', `$d($t('ul', 'ابزار'))`, 'rtl')
  await check('English item keeps its bullet side', `[$d($t('li', 'Only English')), $d($t('li', 'Only English').firstElementChild)]`, ['rtl', 'ltr'])
  await check('code item', `$d($t('li', 'images/logo'))`, 'rtl')
  await check('numbered list', `$d($t('ol', 'یک'))`, 'rtl')
  await check('quote border', `[getComputedStyle($t('blockquote', 'نقل')).borderRightWidth, getComputedStyle($t('blockquote', 'نقل')).borderLeftWidth]`, ['3px', '0px'])
  await check('alert', `$t('.alert', 'نکته').textContent.includes('[!')`, false)
  await check('first table column is on the right', `$t('th', 'نام').getBoundingClientRect().x > $t('th', 'مقدار').getBoundingClientRect().x`)
  await check('code block', `$d($t('pre', 'const a'))`, 'ltr')
  await check('plain Persian block', `$d($t('pre', 'بلوک'))`, 'rtl')
  await check('math', `$d(document.querySelector('.katex'))`, 'ltr')
  await check('/quit', `(p => $x(p, '/quit') < $x(p, 'quit'))($t('p', 'صفحه‌هاست'))`)
  await check('/help', `(p => $x(p, '/help') < $x(p, 'help'))($t('p', 'صفحه‌هاست'))`)
  await check('--config', `(p => $x(p, '--') < $x(p, 'config'))($t('p', 'صفحه‌هاست'))`)
  await check('C++', `(p => $x(p, 'C') < $x(p, '++'))($t('p', 'صفحه‌هاست'))`)
  await check('sidebar entry', `$d([...document.querySelectorAll('.rastchin-list a')].find((a) => a.textContent.includes('نصب')))`, 'rtl')
  await check('no script ran', `[typeof window.hacked, document.querySelectorAll('article script, article [onerror]').length]`, ['undefined', 0])
  await check('KaTeX font', `document.fonts.ready.then(() => [...document.fonts].some((f) => f.family.includes('KaTeX') && f.status === 'loaded'))`)
  await check('Persian file is not garbled', `document.title`, 'نصب Visual Studio Code')
  await check('code keeps its column width', `(() => { const c = $t('pre', 'const'); const w = $x(c, 'const') + 5 * ($x(c, 'onst') - $x(c, 'const'));
    return Math.abs($x(c, 'a =') - w - ($x(c, 'onst') - $x(c, 'const'))) < 0.5 })()`)
  await check('nested list stays close', `getComputedStyle($t('li ul', 'زیرمورد')).marginTop !== getComputedStyle($t('ul', 'ابزار')).marginTop`)
  await check('no sideways scroll', `document.documentElement.scrollWidth <= innerWidth`)
  await check('sidebar on the right, text beside it', `document.querySelector('aside').getBoundingClientRect().left >= document.querySelector('article').getBoundingClientRect().right`)
  await page.scheme('light')
  await page.shot('mixed-light.png')
  await page.scheme('dark')
  await page.shot('mixed-dark.png')
  await page.media('print')
  await check('dark page prints on white', `getComputedStyle(document.body).backgroundColor`, 'rgb(255, 255, 255)')
  await page.media('')
  await page.size(390, 800)
  await sleep(200)
  await check('narrow: sidebar starts closed', `getComputedStyle(document.querySelector('aside')).display`, 'none')
  await check('narrow: no sideways scroll', `document.documentElement.scrollWidth <= innerWidth`)
  await page.shot('narrow.png', false)
  await page.run(`document.querySelector('header button').click()`)
  await check('narrow: drawer opens', `getComputedStyle(document.querySelector('aside')).display`, 'flex')
  await check('narrow: focus moves into the drawer', `[document.activeElement.type, document.querySelector('main').inert]`, ['search', true])
  await page.shot('narrow-drawer.png', false)
  await page.run(`dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`)
  await check('narrow: Escape closes it', `getComputedStyle(document.querySelector('aside')).display`, 'none')
  await check('narrow: focus returns', `[document.activeElement.ariaLabel, document.querySelector('main').inert]`, ['Sidebar', false])
  await page.size(1400, 900)
  await page.scheme('light')
  await page.run(`scrollTo(0, 1e6)`)
  await page.until(`document.querySelector('nav [aria-current=location]').textContent === 'FAQ'`) // place in the contents
  await check('Latin run keeps its order', `(p => $x(p, '--config') < $x(p, 'local'))($t('p', 'صفحه‌هاست'))`)

  // Plugins and popup
  const plugins = await open(pathToFileURL(resolve('test/fixtures/plugins.md')).href)
  await plugins.until(`!!document.querySelector('article')`)
  await check('plugins', `['sub', 'sup', 'ins', 'mark', 'abbr', 'dl', '.toc a'].filter((s) => !document.querySelector('article ' + s))`, [], plugins)
  await check('emoji only by name', `[document.querySelector('article').innerText.includes('🚀'), document.querySelector('article').innerText.includes('(مرحله 8)')]`, [true, true], plugins)
  await plugins.run(`document.querySelector('.rastchin-image').click()`)
  await check('image viewer', `document.querySelector('dialog').open`, true, plugins)
  await plugins.run(`document.querySelector('dialog').close()`)
  await plugins.run(`document.querySelector('[aria-label="Original text"]').click()`)
  await check('original text', `document.querySelector('.rastchin-raw').innerText.includes('==هایلایت==')`, true, plugins)
  await plugins.run(`document.querySelector('[aria-label="Original text"]').click()`)
  await check('no sideways scroll with plugins', `[document.documentElement.scrollWidth <= innerWidth, scrollX, document.querySelector('aside').getBoundingClientRect().right === document.documentElement.clientWidth]`, [true, 0, true], plugins)
  await plugins.shot('plugins.png', false)
  await page.run(`document.querySelector('[aria-label="Original text"]').click()`)
  await check('original text keeps its direction', `[...document.querySelectorAll('.rastchin-raw div')].filter((e) => /^GitHub Desktop|^This paragraph/.test(e.textContent)).map((e) => e.dir)`, ['rtl', 'ltr'])

  // Easy to break: anchors, symbols that look like markup, numbers, documents that try to cover the reader
  const edge = await open(pathToFileURL(resolve('test/fixtures/edge.md')).href)
  await edge.until(`!!document.querySelector('article h1')`)
  await check('heading text', `[document.title, document.querySelector('.toc a').textContent]`, Array(2).fill('فرمول E=mc2 در متن'), edge)
  await check('heading ids', `[...document.querySelectorAll('article :is(h1, h2)')].map((e) => e.id)`, ['فرمول-emc2-در-متن', 'بخش', 'بخش-1', 'بخش-1-1', 'section', 'install'], edge)
  await check('ids are unique', `document.querySelectorAll('[id=install]').length`, 1, edge)
  await check('symbols survive', `['C++11 و C++17', 'a==b && c==d', '$100', '$HOME/bin:$PATH'].filter((t) => !document.querySelector('article').innerText.includes(t))`, [], edge)
  await check('formula and highlight before a suffix', `[document.querySelectorAll('article p .katex').length, document.querySelector('article mark').textContent]`, [1, 'فایل'], edge)
  await check('numbers with hyphens', `[...document.querySelectorAll('article bdi[dir=ltr]')].map((e) => e.textContent).filter((t) => /^[\\d۰-۹-]+$/.test(t))`, ['2024-01-15', '۱۴۰۳-۰۵-۱۲', '021-88776655'], edge)
  await check('text after a code block in a list', `[...document.querySelectorAll('article li p')].find((e) => e.textContent.includes('Then open')).firstElementChild?.dir`, 'ltr', edge)
  await check('raw div', `[...document.querySelectorAll('article div')].find((e) => e.textContent.startsWith('This whole')).dir`, 'ltr', edge)
  await check('a document cannot cover the tools', `[[1395, 20], [10, 20], [1300, 25]].map(([x, y]) => !document.elementFromPoint(x, y)?.closest('main') && !document.querySelector('[popover]'))`, [true, true, true], edge)
  await check('image keeps its width', `(i => i.offsetWidth === i.parentElement.offsetWidth)(document.querySelector('.rastchin-image'))`, true, edge)
  await edge.run(`document.querySelector('[aria-label="Original text"]').click()`)
  await check('original text copies unchanged', `getSelection().selectAllChildren(document.querySelector('.rastchin-raw')), getSelection().toString().startsWith('---\\n---\\n\\n# فرمول')`, true, edge)
  await check('code in the original text', `[...document.querySelectorAll('.rastchin-raw div')].filter((e) => /const a|^ +}/.test(e.textContent)).map((e) => e.dir)`, ['ltr', 'ltr'], edge)

  const mix = join(temp, 'mix.md')
  await writeFile(mix, `# ![Logo](x.png)

# ![](y.png)

==Start== of a line and its ==end==

++all++

بین $۱۰/$۲۰ و $۵-$۱۰ است.

بین ۵$/۱۰$ و $x$ است.

<div class="alert alert-info">Own box</div>

<div id="wide" style="width:1200px">Wide</div>

## Last
`)
  const mixed = await open(pathToFileURL(mix).href)
  await mixed.until(`!!document.querySelector('article h2')`)
  await check('English highlight at the edge of a line', `[...document.querySelectorAll('article :is(mark, ins)')].map((e) => e.textContent)`, ['Start', 'end', 'all'], mixed)
  await check('prices in Persian digits', `[document.querySelectorAll('article .katex').length, document.querySelector('article').textContent.split('$').length]`, [1, 7], mixed)
  await check('own alert class', `[document.querySelector('article .alert').dataset.title ?? null, getComputedStyle(document.querySelector('article .alert'), '::before').content]`, [null, 'none'], mixed)
  await check('image headings in the contents', `[...document.querySelectorAll('nav[aria-label=Contents] a')].map((e) => e.textContent)`, ['Logo', 'Last'], mixed)
  await mixed.size(390, 800)
  await check('wide content scrolls inside the page', `(m => { m.scrollLeft = 1e4; return [m.scrollLeft > 0, document.querySelector('#wide').getBoundingClientRect().right <= innerWidth, document.documentElement.scrollWidth <= innerWidth, getComputedStyle(m).height === m.scrollHeight + 'px' || m.scrollHeight <= m.offsetHeight] })(document.querySelector('main'))`, [true, true, true, true], mixed)

  const popup = await open(`chrome-extension://${extension}/popup.html`)
  await popup.until(`document.querySelector('h1') && document.querySelector('[name=enable]').checked`)
  await check('file access is on', `document.getElementById('access').hidden`, true, popup)
  await popup.run(`document.querySelector('[value=Mark]').click()`)
  await plugins.until(`!document.querySelector('article mark')`)
  await popup.run(`document.querySelector('[name=enable]').click()`)
  await plugins.until(`!document.querySelector('article') && !!document.querySelector('pre')`)
  await popup.run(`document.querySelector('[name=enable]').click()`)
  await plugins.until(`!!document.querySelector('article')`)
  await popup.run(`(async () => { const s = document.querySelector('select'); s.value = 'fa'; s.dispatchEvent(new Event('change', { bubbles: true })) })()`)
  await popup.until(`document.documentElement.dir === 'rtl'`)
  await popup.size(320, 560)
  await popup.shot('popup-fa.png', false)
  await popup.run(`document.getElementById('reset').click()`)
  await popup.until(`document.documentElement.dir === 'ltr' && document.querySelector('[value=Mark]').checked`)
  await popup.size(320, 560)
  await popup.scheme('light')
  await popup.shot('popup-en.png', false)
  await popup.run(`document.querySelector('details').open = true`)
  await popup.scheme('dark')
  await popup.shot('popup-plugins.png', false)

  // Folders
  const folder = await open(pathToFileURL(resolve('test/fixtures')).href + '/')
  await folder.until(`document.querySelectorAll('nav[aria-label=Files] a').length >= 3`)
  await check('folder page', `[...document.querySelectorAll('nav[aria-label=Files] :is(summary, a)')].map((e) => e.textContent)`, ['زیرپوشه', 'edge.md', 'english.md', 'mixed.md', 'plugins.md'], folder)
  await folder.run(`document.querySelector('nav summary').click()`)
  await folder.until(`[...document.querySelectorAll('nav details a')].some((a) => a.textContent === 'inner.md')`)
  await folder.run(`document.querySelector('nav details a').click()`)
  await folder.until(`document.title === 'پوشهٔ داخلی' && document.querySelector('nav details[open] a[aria-current=page]')?.textContent === 'inner.md'`)
  await folder.shot('folder.png', false)
  // A fresh tab with every folder closed: the filter still has to find the file.
  const search = await open(pathToFileURL(resolve('test/fixtures')).href + '/')
  await search.until(`document.querySelectorAll('nav[aria-label=Files] a').length >= 3`)
  await check('no back-to-top on an unscrolled page', `document.querySelector('.rastchin-top').hidden`, true, search)
  await check('folder without a readme', `[document.querySelector('h1').textContent, document.querySelector('header').innerText.trim()]`, ['fixtures', 'fixtures'], search)
  const type = (text) => search.run(`(() => { const f = document.querySelector('[type=search]'); f.value = '${text}'; f.dispatchEvent(new Event('input')) })()`)
  const shown = `[...document.querySelectorAll('nav[aria-label=Files] :is(summary, a)')].filter((e) => e.checkVisibility()).map((e) => e.textContent)`
  await type('inner')
  await search.until(`document.querySelectorAll('nav details a').length > 0`)
  await sleep(200)
  await check('filter finds a file in a closed folder', shown, ['زیرپوشه', 'inner.md'], search)
  await search.shot('filter.png', false)
  await type('زیرپوشه')
  await search.run(`document.querySelector('nav summary').click()`)
  await check('folder found by name keeps its files', shown, ['زیرپوشه', 'inner.md'], search)
  await type('zzz')
  await sleep(200)
  await check('filter without a match', `document.querySelector('[role=status]').textContent`, 'Nothing matches.', search)
  await type('')
  await sleep(200)
  await check('filter cleared', shown, ['زیرپوشه', 'edge.md', 'english.md', 'mixed.md', 'plugins.md'], search)
  const other = await open(pathToFileURL(resolve('src/icons')).href + '/')
  await sleep(700)
  await check('folder without Markdown is untouched', `!!document.getElementById('parentDirLinkBox') && !document.querySelector('article')`, true, other)

  // A folder that cannot be read, names in decomposed form, two readme files
  const hard = join(temp, 'hard')
  await mkdir(join(hard, 'locked'), { recursive: true })
  await mkdir(join(hard, 'other'))
  await writeFile(join(hard, 'README.fa.md'), '# فارسی')
  await writeFile(join(hard, 'README.md'), '# Main')
  await writeFile(join(hard, 'other', 'آموزش.md'.normalize('NFD')), '# x')
  await chmod(join(hard, 'locked'), 0)
  const tree = await open(pathToFileURL(hard).href + '/')
  await tree.until(`document.querySelector('article h1')?.textContent === 'Main'`)
  await tree.run(`(() => { const f = document.querySelector('[type=search]'); f.value = 'آموزش'; f.dispatchEvent(new Event('input')) })()`)
  await tree.until(`[...document.querySelectorAll('nav details a')].some((a) => a.checkVisibility())`)
  await tree.run(`(() => { const f = document.querySelector('[type=search]'); f.value = ''; f.dispatchEvent(new Event('input')); document.querySelector('.rastchin-folder button').click() })()`)
  await check('focus stays on the parent folder button', `document.activeElement.ariaLabel`, 'Parent folder', tree)
  await chmod(join(hard, 'locked'), 0o700)

  // English document stays LTR
  const english = await open(pathToFileURL(resolve('test/fixtures/english.md')).href)
  await english.until(`!!document.querySelector('article')`)
  await check('LTR sidebar', `document.querySelector('aside').getBoundingClientRect().left`, 0, english)
  await english.scheme('light')
  await english.shot('english.png', false)
  await check('LTR page', `['article', 'article p', 'article p:nth-of-type(2)', 'article ul', 'article li:last-child bdi'].map((s) => getComputedStyle(document.querySelector(s)).direction)`, ['ltr', 'ltr', 'rtl', 'ltr', 'rtl'], english)

  // Live refresh, on a copy
  const live = join(temp, 'live.md')
  await copyFile('test/fixtures/english.md', live)
  const livePage = await open(pathToFileURL(live).href)
  await livePage.until(`!!document.querySelector('article')`)
  await writeFile(live, '# تغییر کرد')
  await livePage.until(`document.querySelector('article h1').textContent === 'تغییر کرد'`)
  const old = join(temp, 'old.md')
  await writeFile(old, Buffer.from('\ufeff# سلام دنیا', 'utf16le'))
  const oldPage = await open(pathToFileURL(old).href)
  await oldPage.until(`!!document.querySelector('article')`)
  await check('UTF-16 file', `document.querySelector('article').innerText.trim()`, 'سلام دنیا', oldPage)

  // Web pages
  const origin = `http://127.0.0.1:${server.address().port}`
  const web = await open(`${origin}/a.md?x=1`)
  await web.until(`!!document.querySelector('article')`)
  await check('no charset header', `document.querySelector('article').innerText`, 'سلام\n\nمتن', web)
  const html = await open(`${origin}/page/a.md`)
  await html.until(`document.readyState === 'complete'`)
  await sleep(500)
  await check('HTML page is untouched', `[document.body.innerHTML.trim(), getComputedStyle(document.querySelector('.katex')).fontFamily.includes('KaTeX')]`, ['<h1>صفحه</h1><i class="katex">k</i>', false], html)

  for (const [i, file] of process.argv.slice(2).entries()) {
    const extra = await open(pathToFileURL(resolve(file)).href)
    await extra.until(`!!document.querySelector('article')`)
    await extra.scheme(i % 2 ? 'dark' : 'light')
    await extra.shot(`extra-${i}.png`, false)
    const report = `[...document.querySelectorAll('article :is(h1,h2,h3,p,ul,ol,li,blockquote,table)')].filter((e) => /[آ-ی]/.test(e.textContent) && getComputedStyle(e).direction === 'ltr').map((e) => e.tagName + ': ' + e.textContent.slice(0, 60))`
    console.log(file, 'Persian blocks still LTR:', await extra.run(report))
  }
  console.log('All checks passed')
} finally {
  chrome.kill()
  server.close()
  await sleep(500)
  await rm(join(temp, 'profile'), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
}
