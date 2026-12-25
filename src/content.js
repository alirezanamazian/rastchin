import { detect } from './direction.js'
import { headingText, render } from './render.js'
import { loadSettings, translator } from './settings.js'

const isFile = location.protocol === 'file:'
const MARKDOWN = /\.(md|markdown|mkd|mdx|mdc)$/i
const ICONS = {
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  wide: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  raw: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
}

function h(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props)
  el.append(...children)
  return el
}

const icon = (name) => {
  const box = h('span', { className: 'rastchin-icon' })
  box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`
  return box
}
const iconButton = (name, label, onclick, shortcut) =>
  h('button', { type: 'button', title: shortcut ? `${label} (${shortcut})` : label, ariaLabel: label, onclick }, icon(name))

const plain = (text) => text.normalize().toLowerCase() // macOS can store آ as two characters
const decode = (url) => {
  try {
    return decodeURIComponent(url)
  } catch {
    return url
  }
}
const folderOf = (url) => url.replace(/[^/]*$/, '')
const nameOf = (url) => decode(url.replace(/\/$/, '').split('/').pop())

// Pages cannot read file:// themselves, so the background worker does it. Both ways accept only valid UTF-8.
async function ask(message) {
  const answer = await chrome.runtime.sendMessage(message)
  if (answer.error) throw new Error(answer.error)
  return answer
}
async function read(url) {
  if (isFile) return (await ask({ read: url })).text
  const response = await fetch(url, { cache: 'no-cache' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return new TextDecoder('utf-8', { fatal: true }).decode(await response.arrayBuffer())
}
async function list(folder) {
  const { entries } = await ask({ list: folder })
  return entries
    .filter((e) => !e.name.startsWith('.') && (e.isDir ? e.name !== 'node_modules' : MARKDOWN.test(e.name)))
    .sort((a, b) => b.isDir - a.isDir || a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((e) => ({ ...e, url: folder + encodeURIComponent(e.name) + (e.isDir ? '/' : '') }))
}

/** What this page shows: { here, source }, or null when the page is not ours. */
async function findDocument(settings) {
  const here = location.href.replace(/[?#].*$/, '')
  // A URL ending in .md can also be a normal web page (GitHub does this), so check what was served.
  if (/^text\/(plain|markdown|x-markdown)$/.test(document.contentType)) {
    const shown = document.body.innerText
    return { here, source: document.characterSet === 'UTF-8' ? shown : await read(isFile ? here : location.href).catch(() => shown) }
  }
  // Chrome's own folder page. Folders without Markdown keep it, because it also lists the other files.
  if (!isFile || !settings.folders || !here.endsWith('/') || !document.getElementById('parentDirLinkBox')) return null
  const files = (await list(here)).filter((e) => !e.isDir)
  if (!files.length) return null
  const readme = files.find((e) => /^readme\.[^.]+$/i.test(e.name)) ?? files.find((e) => /^readme\./i.test(e.name))
  const source = readme ? await read(readme.url).catch(() => null) : null
  return { here: source === null ? here : readme.url, source }
}

const SEARCH_LIMIT = 200 // folders

/** The top folder of the tree in this browser tab. Chrome throws here when the user blocks site data. */
function savedTop(top) {
  try {
    if (top) sessionStorage.rastchinTop = top
    return sessionStorage.rastchinTop
  } catch {}
}

function show({ here, source }, settings) {
  const t = translator(settings.language)
  const root = document.documentElement
  const systemDark = matchMedia('(prefers-color-scheme: dark)')
  const narrow = matchMedia('(max-width: 900px)')
  const theme = () => (settings.theme === 'auto' ? (systemDark.matches ? 'dark' : 'light') : settings.theme)
  const change = (patch) => chrome.storage.local.set(patch) // every open page follows through onChanged

  const contents = h('nav', { className: 'rastchin-list', ariaLabel: t('contents') })
  const files = h('nav', { className: 'rastchin-list', ariaLabel: t('files') })
  const contentsBox = h('section', {}, h('h2', { textContent: t('contents') }), contents)
  const status = h('p', { className: 'rastchin-status', role: 'status' })
  const filter = h('input', { type: 'search', placeholder: t('filter'), ariaLabel: t('filter'), title: '/' })
  const main = h('main')
  let headings = []
  let raw = false

  // Sidebar: a column beside the page, or a drawer over it on a narrow window.
  function applySettings() {
    root.dataset.theme = theme()
    root.classList.toggle('rastchin-side', settings.sidebar)
    root.classList.toggle('rastchin-wide', !settings.centered)
    wideButton.ariaPressed = !settings.centered
    sideButton.ariaExpanded = narrow.matches ? root.classList.contains('rastchin-drawer') : settings.sidebar
  }
  const setDrawer = (open) => {
    const was = root.classList.contains('rastchin-drawer')
    root.classList.toggle('rastchin-drawer', open)
    applySettings()
    for (const el of document.querySelectorAll('body > :is(header, main, .rastchin-top)')) el.inert = open
    if (open) filter.focus()
    else if (was) sideButton.focus()
  }
  const toggleSidebar = () =>
    narrow.matches ? setDrawer(!root.classList.contains('rastchin-drawer')) : change({ sidebar: !settings.sidebar })

  // Folder tree. Its top folder is kept for this browser tab, so that opening a deeper file does not lose the place.
  async function fillFolder(box, folder) {
    const entries = await list(folder)
    box.replaceChildren(
      ...entries.map((e) => {
        const name = h('bdi', { textContent: e.name })
        if (!e.isDir) return h('a', { href: e.url, ariaCurrent: decode(e.url) === decode(here) ? 'page' : null }, icon('file'), name)
        const inner = h('div')
        const details = h('details', {}, h('summary', {}, icon('folder'), name), inner)
        let loading
        details.load = () =>
          (loading ??= fillFolder(inner, e.url).catch(() => inner.replaceChildren(h('p', { textContent: t('noFolder') }))))
        details.ontoggle = () => details.open && details.load()
        details.open = decode(here).startsWith(decode(e.url))
        return details
      }),
    )
  }
  function showTree(top) {
    savedTop(top)
    const tree = h('div')
    const heading = h('div', { className: 'rastchin-folder', title: decode(top.slice(7)) }, h('bdi', { textContent: nameOf(top) || '/' }))
    const goUp = () => {
      showTree(new URL('..', top).href)
      ;(files.querySelector('button') ?? filter).focus() // the pressed button is gone
    }
    if (top !== 'file:///') heading.prepend(iconButton('up', t('up'), goUp))
    files.replaceChildren(heading, tree)
    fillFolder(tree, top).then(() => filter.oninput(), () => tree.replaceChildren(h('p', { textContent: t('noFolder') })))
  }

  // The filter also looks inside folders that were not opened yet.
  async function loadFolders() {
    const inside = (box) => [...box.querySelectorAll(':scope > div > details')]
    let level = inside(files)
    let count = 0
    while (level.length && count < SEARCH_LIMIT) {
      const batch = level.slice(0, SEARCH_LIMIT - count)
      count += batch.length
      await Promise.all(batch.map((d) => d.load()))
      level = [...level.slice(batch.length), ...batch.flatMap(inside)]
    }
    return level.length === 0
  }
  function applyFilter() {
    const query = plain(filter.value.trim())
    const matches = (el) => plain(el.textContent).includes(query)
    const inMatchingFolder = (el) => {
      const folder = el.parentElement.closest('details')
      return !!folder && (matches(folder.firstChild) || inMatchingFolder(folder))
    }
    const links = [...document.querySelectorAll('.rastchin-list a')]
    for (const a of links) a.hidden = !matches(a) && !inMatchingFolder(a)
    for (const d of files.querySelectorAll('details')) {
      const inside = !!query && [...d.querySelectorAll('a, summary')].some((el) => el !== d.firstChild && matches(el))
      d.hidden = !inside && !matches(d.firstChild) && !inMatchingFolder(d)
      d.wasOpen ??= d.open
      d.open = query ? inside : d.wasOpen
      if (!query) delete d.wasOpen
    }
    status.textContent = query && !files.querySelector('details:not([hidden])') && links.every((a) => a.hidden) ? t('nothing') : ''
  }
  filter.oninput = async () => {
    applyFilter()
    if (!filter.value.trim() || !isFile) return
    const complete = await loadFolders()
    applyFilter()
    if (!complete && filter.value.trim()) status.textContent = t('partial')
  }
  filter.onkeydown = (e) => {
    if (e.key !== 'Enter' || !filter.value.trim()) return
    const links = [...document.querySelectorAll('.rastchin-list a')]
    links.find((a) => a.checkVisibility())?.click()
  }

  async function drawDiagrams() {
    const nodes = [...main.querySelectorAll('.mermaid')]
    if (!nodes.length) return
    const { default: mermaid } = await import(chrome.runtime.getURL('mermaid.js'))
    const style = getComputedStyle(root)
    const [panel, line, text, muted, background] = ['--panel', '--line', '--text', '--muted', '--bg'].map((name) => style.getPropertyValue(name))
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      themeVariables: {
        darkMode: theme() === 'dark', background, fontFamily: getComputedStyle(document.body).fontFamily, dropShadow: 'none',
        primaryColor: panel, secondaryColor: panel, tertiaryColor: background, mainBkg: panel, edgeLabelBackground: background,
        primaryTextColor: text, primaryBorderColor: muted, nodeBorder: muted, lineColor: muted, clusterBorder: line,
      },
    })
    await mermaid.run({ nodes, suppressErrors: true })
  }

  async function copy(pre, text) {
    if (navigator.clipboard) return navigator.clipboard.writeText(text).then(() => true)
    getSelection().selectAllChildren(pre) // plain http pages have no clipboard object
    return document.execCommand('copy')
  }
  function addCopyButtons() {
    for (const pre of main.querySelectorAll('pre')) {
      const text = pre.textContent
      const button = h('button', { type: 'button', className: 'rastchin-copy', textContent: t('copy') })
      button.onclick = async () => {
        button.textContent = t((await copy(pre, text).catch(() => false)) ? 'copied' : 'failed')
        setTimeout(() => (button.textContent = t('copy')), 1500)
      }
      const box = h('div', { className: 'rastchin-code' })
      pre.replaceWith(box)
      pre.tabIndex = 0 // a wide block scrolls with the arrow keys
      box.append(pre, button)
    }
  }

  const viewer = h('dialog', { className: 'rastchin-viewer', onclick: () => viewer.close() })
  function makeImagesZoomable() {
    for (const img of main.querySelectorAll('img')) {
      if (img.closest('a')) continue
      Object.assign(img, { role: 'button', tabIndex: 0, ariaLabel: `${t('image')} ${img.alt}`.trim() })
      img.classList.add('rastchin-image')
      img.onclick = () => {
        viewer.replaceChildren(h('img', { src: img.currentSrc, alt: img.alt }))
        viewer.showModal()
      }
      img.onkeydown = (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        img.click()
      }
    }
  }

  /** Marks the heading being read in the contents list. */
  function markPlace() {
    topButton.hidden = scrollY < 600
    const atEnd = innerHeight + scrollY >= root.scrollHeight - 2
    const passed = headings.filter((heading) => heading.getBoundingClientRect().top < 120).length
    const index = atEnd && scrollY > 0 ? headings.length - 1 : Math.max(passed - 1, 0)
    for (const [i, a] of [...contents.children].entries()) {
      if ((a.ariaCurrent === 'location') === (i === index)) continue
      a.ariaCurrent = i === index ? 'location' : null
      if (i === index) contents.scrollTop = Math.min(Math.max(contents.scrollTop, a.offsetTop + a.offsetHeight - contents.clientHeight), a.offsetTop)
    }
  }

  function draw() {
    if (source === null) {
      document.title = nameOf(here)
      root.dir = settings.language === 'fa' ? 'rtl' : 'ltr'
      contentsBox.hidden = true
      main.replaceChildren(h('article', {}, h('h1', { textContent: nameOf(here) }), h('p', { textContent: t('pick') })))
      return
    }
    const article = render(source, settings.plugins)
    root.dir = article.dir
    // A heading without words or an image description has nothing to show in the contents list.
    headings = [...article.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((el) => headingText(el) || el.querySelector('img[alt]:not([alt=""])'))
    document.title = (headings[0] && headingText(headings[0])) || nameOf(here)
    contentsBox.hidden = !headings.length || raw
    contents.replaceChildren(
      ...headings.map((heading) => {
        const a = h('a', { href: `#${encodeURIComponent(heading.id)}`, onclick: () => setDrawer(false) })
        for (const node of heading.childNodes) a.append(node.cloneNode(true))
        for (const mark of a.querySelectorAll('.footnote-ref')) mark.remove()
        for (const inner of a.querySelectorAll('a, img')) inner.replaceWith(...(inner.alt ? [inner.alt] : inner.childNodes))
        for (const el of a.querySelectorAll('[id]')) el.removeAttribute('id')
        a.style.setProperty('--level', heading.tagName[1] - 1)
        return a
      }),
    )
    for (const alert of article.querySelectorAll('.alert[data-kind]')) alert.dataset.title = t(alert.dataset.kind)
    applyFilter()
    if (raw) {
      const share = root.dir === 'rtl' ? 0.15 : 0.51
      let fence = '' // code lines read as they do in a code block
      const lines = source.split('\n').map((line) => {
        const mark = line.match(/^[\s>]*(`{3,}|~{3,})/)?.[1]
        const dir = fence || mark ? detect(line, 0.5) ?? 'ltr' : detect(line, share) ?? root.dir
        if (mark && !fence) fence = mark
        else if (mark?.startsWith(fence)) fence = ''
        return h('div', { dir }, line || h('br'))
      })
      main.replaceChildren(h('article', { className: 'rastchin-raw' }, ...lines))
    } else {
      main.replaceChildren(article)
      addCopyButtons()
      makeImagesZoomable()
      drawDiagrams().catch((error) => console.error('Rastchin: diagram failed', error))
    }
    markPlace()
  }

  const actions = {
    KeyB: toggleSidebar,
    KeyC: () => change({ centered: !settings.centered }),
    KeyR: () => change({ refresh: !settings.refresh }),
    KeyT: () => change({ theme: theme() === 'dark' ? 'light' : 'dark' }),
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !viewer.open) return setDrawer(false)
    if (e.metaKey || e.ctrlKey) return
    if (e.key === '/' && !e.altKey && document.activeElement !== filter) {
      if (narrow.matches) setDrawer(true)
      else if (!settings.sidebar) change({ sidebar: true })
      e.preventDefault()
      setTimeout(() => filter.focus(), 50)
    } else if (e.altKey && e.shiftKey && actions[e.code]) {
      e.preventDefault()
      actions[e.code]()
    }
  })

  const sideButton = iconButton('sidebar', t('sidebar'), toggleSidebar, 'Alt+Shift+B')
  const wideButton = iconButton('wide', t('wide'), actions.KeyC, 'Alt+Shift+C')
  const rawButton = iconButton('raw', t('raw'), () => {
    raw = !raw
    rawButton.ariaPressed = raw
    draw()
  })
  rawButton.ariaPressed = false
  const topButton = iconButton('up', t('top'), () => scrollTo({ top: 0 }))
  topButton.className = 'rastchin-top'
  topButton.hidden = true
  addEventListener('scroll', markPlace, { passive: true })

  chrome.storage.onChanged.addListener((changes) => {
    const before = theme()
    for (const [key, { newValue }] of Object.entries(changes)) settings[key] = newValue
    // Turned off, reset, or another language: start again from the page Chrome made.
    if (changes.enable || changes.language || changes.folders || Object.values(changes).some((c) => c.newValue === undefined))
      return location.reload()
    applySettings()
    if (changes.plugins || (theme() !== before && main.querySelector('.mermaid'))) draw()
  })
  // Printing also changes the color scheme and the width for a moment.
  const printing = matchMedia('print')
  systemDark.onchange = () => {
    if (printing.matches) return
    applySettings()
    if (main.querySelector('.mermaid')) draw()
  }
  narrow.onchange = () => printing.matches || setDrawer(false)

  const folder = folderOf(here)
  const file = source === null ? '' : nameOf(here)
  root.classList.add('rastchin')
  document.body.replaceChildren(
    h(
      'aside',
      { id: 'rastchin-sidebar' },
      h('div', { className: 'rastchin-filter' }, icon('search'), filter),
      status,
      ...(isFile ? [h('section', {}, h('h2', { textContent: t('files') }), files)] : []),
      contentsBox,
    ),
    h('div', { className: 'rastchin-shade', onclick: () => setDrawer(false) }),
    h(
      'header',
      {},
      sideButton,
      h('div', { className: 'rastchin-path', title: decode(here.replace('file://', '')) },
        h('a', { href: folder }, h('bdi', { textContent: nameOf(folder) || '/' })),
        ...(file ? [h('span', { textContent: '/', ariaHidden: 'true' }), h('bdi', { className: 'rastchin-name', textContent: file })] : []),
      ),
      h('div', { className: 'rastchin-tools', role: 'toolbar', ariaLabel: t('tools') },
        ...(source === null ? [] : [rawButton]), wideButton, iconButton('theme', t('theme'), actions.KeyT, 'Alt+Shift+T'),
      ),
    ),
    main,
    topButton,
    viewer,
  )
  sideButton.setAttribute('aria-controls', 'rastchin-sidebar')
  applySettings()
  draw()
  if (isFile) {
    const saved = savedTop()
    showTree(saved && here.startsWith(saved) ? saved : folder)
  }
  // Reload and Back return to the place that was being read, not to the heading.
  const fresh = performance.getEntriesByType('navigation')[0]?.type === 'navigate'
  if (location.hash && fresh) document.getElementById(decode(location.hash.slice(1)))?.scrollIntoView()

  // Redraw when the file is saved. Web pages are left alone, so no server gets polled.
  if (isFile && source !== null)
    setInterval(async () => {
      if (document.hidden || !settings.refresh) return
      const next = await read(here).catch(() => source)
      if (next === source) return
      source = next
      const top = scrollY
      draw()
      scrollTo(0, top)
    }, 1000)
}

async function start() {
  const settings = await loadSettings()
  const found = settings.enable && (await findDocument(settings))
  if (found) show(found, settings)
  else if (isFile || document.contentType !== 'text/html')
    chrome.storage.onChanged.addListener((changes) => (changes.enable || changes.folders) && location.reload())
}
start()
