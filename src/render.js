import MarkdownIt from 'markdown-it'
import abbr from 'markdown-it-abbr'
import deflist from 'markdown-it-deflist'
import { full as emoji } from 'markdown-it-emoji'
import ins from 'markdown-it-ins'
import mark from 'markdown-it-mark'
import sub from 'markdown-it-sub'
import sup from 'markdown-it-sup'
import footnote from 'markdown-it-footnote'
import taskLists from 'markdown-it-task-lists'
import texmath from 'markdown-it-texmath'
import katex from 'katex'
import hljs from 'highlight.js/lib/common'
import DOMPurify from 'dompurify'
import { applyDirection } from './direction.js'

const MARKDOWN_IT_PLUGINS = {
  Emoji: [emoji, { shortcuts: {} }], // only :name:, so "(step 8)" does not turn into a face
  Sup: [sup],
  Sub: [sub],
  Ins: [ins],
  Mark: [mark],
  Abbr: [abbr],
  Deflist: [deflist],
  Footnote: [footnote],
  TaskLists: [taskLists],
  Katex: [texmath, { engine: katex, delimiters: 'dollars', katexOptions: { throwOnError: false } }],
}

// Like the plugin's own rule, but $HOME/bin:$PATH and prices in any digits ($۵-$۱۰) stay text, and a formula never contains a bare $.
texmath.rules.dollars.inline.find((rule) => rule.name === 'math_inline').rex =
  /(?<!\p{Nd})\$(?!\s)(?![A-Za-z_]{2,}[^$]*\$[A-Za-z_])((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\p{Nd})/guy

function createParser(plugins) {
  const md = new MarkdownIt({ html: true, linkify: true })
  md.inline.State = class extends md.inline.State {
    // C++11 and a==b keep their symbols: ++ and == do not mark text between two Latin letters or digits.
    scanDelims(start, canSplitWord) {
      const found = super.scanDelims(start, canSplitWord)
      const inWord = '+='.includes(this.src[start]) && /[A-Za-z0-9]/.test(this.src[start - 1] ?? '') && /[A-Za-z0-9]/.test(this.src[start + found.length] ?? '')
      return inWord ? { ...found, can_open: false, can_close: false } : found
    }
  }
  for (const name of plugins) if (MARKDOWN_IT_PLUGINS[name]) md.use(...MARKDOWN_IT_PLUGINS[name])
  md.renderer.rules.fence = (tokens, i) => {
    const lang = tokens[i].info.trim().split(/\s+/)[0].toLowerCase()
    const code = tokens[i].content
    if (lang === 'mermaid' && plugins.includes('Mermaid')) return `<div class="mermaid">${md.utils.escapeHtml(code)}</div>`
    const html = hljs.getLanguage(lang)
      ? hljs.highlight(code, { language: lang }).value
      : md.utils.escapeHtml(code)
    const plain = ['', 'text', 'txt', 'plain', 'plaintext'].includes(lang)
    return `<pre data-lang="${plain ? '' : md.utils.escapeHtml(lang)}"><code>${html}</code></pre>`
  }
  return md
}

const FRONT_MATTER = /^\uFEFF?---\r?\n(?!\s|---)([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/
const ALERT = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i

function markAlerts(root) {
  for (const quote of root.querySelectorAll('blockquote')) {
    const text = quote.querySelector(':scope > p:first-child')?.firstChild
    const match = text?.nodeType === Node.TEXT_NODE && text.data.match(ALERT)
    if (!match) continue
    text.data = text.data.slice(match[0].length)
    quote.className = 'alert'
    quote.dataset.kind = match[1].toLowerCase()
  }
}

/** The words of a heading, without footnote marks and the hidden copy of a formula. */
export function headingText(heading) {
  const copy = heading.cloneNode(true)
  for (const el of copy.querySelectorAll('.katex-mathml, .footnote-ref')) el.remove()
  return copy.textContent.trim()
}

function addHeadingIds(root) {
  const used = new Set([...root.querySelectorAll('[id]')].map((el) => el.id))
  for (const h of root.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    if (h.id) continue
    const slug = headingText(h).toLowerCase().replace(/[^\p{L}\p{M}\p{N}\u200c _-]/gu, '').replace(/ /g, '-') || 'section'
    h.id = slug
    for (let n = 1; used.has(h.id); n++) h.id = `${slug}-${n}`
    used.add(h.id)
  }
}

/** Replaces a [[toc]] paragraph with links to the headings. */
function fillToc(root) {
  for (const p of root.querySelectorAll('p')) {
    if (!/^\[(\[toc\]|toc)\]$/i.test(p.textContent.trim())) continue
    const list = document.createElement('ul')
    list.className = 'toc'
    for (const heading of root.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      const item = list.appendChild(document.createElement('li'))
      item.style.setProperty('--level', heading.tagName[1] - 1)
      const link = item.appendChild(document.createElement('a'))
      link.href = `#${encodeURIComponent(heading.id)}`
      link.textContent = headingText(heading)
    }
    p.replaceWith(list)
  }
}

/** Markdown text to a sanitized <article> with the direction of every block already set. */
export function render(source, plugins) {
  const md = createParser(plugins)
  const front = source.match(FRONT_MATTER)
  const body = front ? source.slice(front[0].length) : source
  const article = document.createElement('article')
  // Take a string, not RETURN_DOM_FRAGMENT: in a content script Chrome keeps the page's onerror handler
  // alive on the returned nodes even after DOMPurify removed the attribute.
  article.innerHTML = DOMPurify.sanitize(
    (front ? md.render(`\`\`\`yaml\n${front[1]}\n\`\`\`\n`) : '') + md.render(body),
    { ADD_TAGS: ['semantics', 'annotation'], FORBID_TAGS: ['style', 'form'], FORBID_ATTR: ['popover'] },
  )
  if (plugins.includes('Alert')) markAlerts(article)
  addHeadingIds(article)
  if (plugins.includes('TOC')) fillToc(article)
  // Wide tables scroll inside their own box instead of widening the page.
  for (const table of article.querySelectorAll('table')) {
    const box = document.createElement('div')
    box.className = 'table-box'
    table.replaceWith(box)
    box.append(table)
  }
  applyDirection(article)
  return article
}
