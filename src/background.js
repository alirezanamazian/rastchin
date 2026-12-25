// Chrome lists a folder as an HTML page with one addRow("name","url",isDir,...) call per entry.
const ROW = /addRow\(("(?:[^"\\]|\\.)*"),("(?:[^"\\]|\\.)*"),([01]),/g

async function answer({ read, list }, sender) {
  const url = read ?? list
  // A web page must never get at local files, even through this extension's own script.
  if (!sender.url?.startsWith('file:///') || !url.startsWith('file:///')) throw new Error('Only local files can be read')
  // Chrome never answers for a folder without read permission, hence the time limit.
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(3000) })
  // Strict, so that a UTF-16 or Windows-1256 file fails here and the page keeps the text Chrome decoded.
  if (read) return { text: new TextDecoder('utf-8', { fatal: true }).decode(await response.arrayBuffer()) }
  const text = await response.text()
  return { entries: [...text.matchAll(ROW)].map((m) => ({ name: JSON.parse(m[1]), isDir: m[3] === '1' })).filter((e) => e.name !== '..') }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  answer(message, sender).then(reply, (error) => reply({ error: error.message }))
  return true
})
