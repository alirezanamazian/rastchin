import { build } from 'esbuild'
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'

await rm('dist', { recursive: true, force: true })
await mkdir('dist')

const manifest = JSON.parse(await readFile('src/manifest.json', 'utf8'))
manifest.content_scripts[0].matches = ['md', 'markdown', 'mkd', 'mdx', 'mdc', 'MD', 'Md', 'MARKDOWN', 'Markdown'].flatMap((ext) =>
  ['*://*/*', 'file:///*'].flatMap((origin) => [`${origin}.${ext}`, `${origin}.${ext}?*`]),
)
manifest.content_scripts[0].matches.push('file:///*/') // folders
await writeFile('dist/manifest.json', JSON.stringify(manifest, null, 2))
for (const file of ['background.js', 'popup.html', 'popup.css', 'icons']) await cp(`src/${file}`, `dist/${file}`, { recursive: true })

const options = { bundle: true, minify: true, legalComments: 'none', target: 'chrome123', metafile: true }
const main = await build({ ...options, entryPoints: ['src/content.js', 'src/popup.js'], format: 'iife', outdir: 'dist' })
const diagrams = await build({ ...options, stdin: { contents: 'export { default } from "mermaid"', resolveDir: '.' }, format: 'esm', outfile: 'dist/mermaid.js' })

// Only the woff2 fonts are needed; a content script stylesheet has to name them by extension URL.
const katex = (await readFile('node_modules/katex/dist/katex.min.css', 'utf8'))
  .replace(/,url\([^)]*\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g, '')
  .replaceAll('url(fonts/', 'url(chrome-extension://__MSG_@@extension_id__/fonts/')
// Nested under our root class, so that a normal web page keeps its own look.
const fontFace = /@font-face\{[^}]*\}/g
const scoped = `${katex.match(fontFace).join('')}.rastchin{${katex.replace(fontFace, '')}}\n`
await writeFile('dist/style.css', scoped + (await readFile('src/style.css', 'utf8')))
await cp('node_modules/katex/dist/fonts', 'dist/fonts', { recursive: true, filter: (f) => !/\.(woff|ttf)$/.test(f) })

// The bundled libraries ask for their licence text to travel with them.
const packages = new Set(['node_modules/katex'])
for (const input of [main, diagrams].flatMap((result) => Object.keys(result.metafile.inputs)))
  if (input.includes('node_modules/')) packages.add(input.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)[0])
const notices = await Promise.all([...packages].sort().map(async (folder) => {
  const { name, version, license } = JSON.parse(await readFile(`${folder}/package.json`, 'utf8'))
  const files = (await readdir(folder)).filter((file) => /^(licen[cs]e|copying)|notice/i.test(file))
  const texts = await Promise.all(files.map((file) => readFile(`${folder}/${file}`, 'utf8')))
  return `${name} ${version} (${license})\n\n${texts.join('\n')}`
}))
notices.push(await readFile('licenses/katex-fonts.txt', 'utf8')) // the katex package has no copy of it
await writeFile('dist/THIRD-PARTY-LICENSES.txt', notices.join(`\n${'-'.repeat(80)}\n`))
