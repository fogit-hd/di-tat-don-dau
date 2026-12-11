// After `vite build`: put the landing's HTML into dist/index.html (served only for "/")
// and write dist/app.html, the plain shell nginx serves for every other route.
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile, writeFile, readdir, rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const tmp = resolve(root, 'node_modules/.landing-prerender')

await build({
  root, configFile: false, logLevel: 'warn', plugins: [react()],
  build: { ssr: 'src/shared/landing/prerender.tsx', outDir: tmp, emptyOutDir: true, copyPublicDir: false },
})
const entry = (await readdir(tmp)).find(name => /^prerender\.m?js$/.test(name))
if (!entry) throw new Error(`prerender bundle missing in ${tmp}`)
const { renderLanding } = await import(pathToFileURL(resolve(tmp, entry)).href)
await rm(tmp, { recursive: true, force: true })

const shell = await readFile(resolve(dist, 'index.html'), 'utf8')
const head = /<!--landing-head-->[\s\S]*?<!--\/landing-head-->/
const rootDiv = '<div id="root"></div>'
if (!head.test(shell) || !shell.includes(rootDiv)) throw new Error('index.html lost its landing markers')

await writeFile(resolve(dist, 'app.html'), shell.replace(head, '<title>NeoforceLab</title>'))
await writeFile(resolve(dist, 'index.html'), shell.replace(rootDiv, `<div id="root">${renderLanding()}</div>`))
console.log('prerendered landing into dist/index.html, wrote dist/app.html')
