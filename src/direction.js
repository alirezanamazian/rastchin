// Automatic text direction.
//
// dir="auto" is not enough: it looks only at the first letter, so a Persian sentence that starts
// with "Claude Code" becomes left-to-right. Here each block counts its RTL and LTR words instead.

const WORD = /\p{L}[\p{L}\p{M}\u200c\u200d]*/gu
const RTL =
  /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}\p{Script=Mandaic}\p{Script=Samaritan}]/u
const URL_TEXT = /\b(?:https?:\/\/|www\.)\S+/g

// Always left-to-right, and never counted when the direction of a block is decided.
const LTR_ONLY = 'pre, code, kbd, samp, .katex, .katex-display, .mermaid'
const CONTAINERS = 'ul, ol, dl, blockquote, table, details, section, .alert'
const LINES = 'h1, h2, h3, h4, h5, h6, p, div, li, th, td, dt, dd, summary, figcaption'
const BLOCK_CHILD = `${CONTAINERS}, p, div, pre, hr, h1, h2, h3, h4, h5, h6`

// Runs of Latin words, and the ones that need isolating: /exit, --flag value, .env, C++, src/, §4.
// A symbol at the edge of a word otherwise jumps to its other side inside an RTL sentence.
const TOKEN = String.raw`[-+/\\~.@#$_§]*[A-Za-z0-9](?:[\w./\\@#$+=:~%*-]*[\w/\\+#*])?`
const LATIN_RUN = new RegExp(String.raw`(?<![\p{L}\p{N}/\\~.@#$_§+-])${TOKEN}(?: ${TOKEN})*(?![\p{L}\p{N}])`, 'gu')
const SYMBOL_EDGE = /(?:^| )[^A-Za-z0-9 ]|[^\w ](?: |$)/
// Dates and phone numbers: 2024-01-15, ۱۴۰۳-۰۵-۱۲, 021-88776655. A range such as ۱۰-۲۰ follows the sentence.
const NUMBER = /(?<![\p{L}\p{N}-])(?:\p{Nd}+(?:-\p{Nd}+){2,}|[0۰٠]\p{Nd}{2,3}-\p{Nd}{4,})(?![\p{L}\p{N}-])/gu

/** 'rtl', 'ltr', or null when the text has no letters. `share` is how much RTL makes it RTL. */
export function detect(text, share) {
  const words = text.replace(URL_TEXT, ' ').match(WORD)
  if (!words) return null
  return words.filter((w) => RTL.test(w)).length / words.length >= share ? 'rtl' : 'ltr'
}

function prose(nodes) {
  let text = ''
  for (const node of nodes) {
    if (node.nodeType === Node.TEXT_NODE) text += node.data
    else if (node.nodeType === Node.ELEMENT_NODE && !node.matches(LTR_ONLY))
      text += ` ${prose(node.childNodes)} `
  }
  return text
}

const inherited = (el) => el.closest('[dir]').dir

/** The inline content of a line, split where a nested block interrupts it, without checkboxes and outer spaces. */
function inlineRuns(el) {
  const runs = [[]]
  for (const node of el.childNodes) {
    if (node.matches?.(BLOCK_CHILD)) runs.push([])
    else if (!node.matches?.('input') && (runs.at(-1).length || node.textContent.trim())) runs.at(-1).push(node)
  }
  return runs.filter((run) => run.length)
}

function isolateSymbols(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const texts = []
  while (walker.nextNode()) texts.push(walker.currentNode)
  for (const text of texts) {
    if (text.parentElement.closest(LTR_ONLY) || inherited(text.parentElement) !== 'rtl') continue
    const latin = [...text.data.matchAll(LATIN_RUN)].filter((m) => SYMBOL_EDGE.test(m[0]))
    const inLatin = (m) => latin.some((l) => m.index < l.index + l[0].length && l.index < m.index + m[0].length)
    const numbers = [...text.data.matchAll(NUMBER)].filter((m) => !inLatin(m))
    // From the end, so that the earlier positions stay valid.
    for (const m of [...latin, ...numbers].sort((a, b) => b.index - a.index)) {
      const token = text.splitText(m.index)
      token.splitText(m[0].length)
      const bdi = document.createElement('bdi')
      bdi.dir = 'ltr'
      token.replaceWith(bdi)
      bdi.append(token)
    }
  }
}

/** Sets directions inside `root` and returns the direction of the whole document. */
export function applyDirection(root) {
  const base = detect(prose(root.childNodes), 0.4) ?? 'ltr'
  root.dir = base
  // In an RTL document a few Persian words among many English names still make an RTL sentence.
  const share = base === 'rtl' ? 0.15 : 0.51

  for (const el of root.querySelectorAll(LTR_ONLY)) {
    if (el.parentElement.closest(LTR_ONLY)) continue
    // A fenced block with no language can hold plain Persian text.
    const plain = !el.matches('pre') || el.dataset.lang === ''
    el.dir = (plain && !el.matches('.katex, .mermaid') && detect(el.textContent, 0.5)) || 'ltr'
  }

  for (const el of root.querySelectorAll(`${CONTAINERS}, ${LINES}`)) {
    if (el.hasAttribute('dir') || el.closest(LTR_ONLY)) continue
    const whole = el.matches(CONTAINERS) || (el.matches('p, div') && el.parentElement === root && !el.querySelector(BLOCK_CHILD))
    for (const run of whole ? [el.childNodes] : inlineRuns(el)) {
      const dir = detect(prose(run), share)
      if (!dir || dir === inherited(el)) continue
      if (whole) {
        el.dir = dir
        continue
      }
      // Keep the bullet and the alignment on the side of the list, table or page; turn only the text.
      const bdi = document.createElement('bdi')
      bdi.dir = dir
      run[0].before(bdi)
      bdi.append(...run)
    }
  }

  for (const a of root.querySelectorAll('a'))
    if (!a.hasAttribute('dir') && detect(a.textContent, 0.01) !== 'rtl' && /\w/.test(a.textContent)) a.dir = 'ltr'

  isolateSymbols(root)
  return base
}
