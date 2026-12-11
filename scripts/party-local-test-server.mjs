// LOCAL TEST ONLY. Runs the real combined backend on 127.0.0.1 with Google sign-in replaced by a
// stub (any host session is accepted, no database), so party games can be played end to end on a
// developer machine. It never binds a public interface and is not used by any deployment.
//
//   npx tsx scripts/party-local-test-server.mjs [--port 4607] [--game dao-dung-sai] [--auto-start 49] [--rounds-ms]
//
// --game + --auto-start N: also creates a room, prints the host/join links and the host token,
// and starts the game when N players have joined (for bot runs without a browser host).
import { registerHooks, createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const stub = new URL('./party-local-auth-stub.mjs', import.meta.url).href
registerHooks({ resolve(spec, ctx, next) {
  const result = next(spec, ctx)
  return /\/backend\/src\/shared\/auth(\.ts)?$/.test(result.url) ? { url: stub, shortCircuit: true } : result
} })

const args = process.argv.slice(2)
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback }
const PORT = Number(flag('port', 4607)), GAME = flag('game', ''), AUTO = Number(flag('auto-start', 0))
process.env.FACTORY_GAME_ENABLED ??= 'false'
process.env.CORS_ORIGINS ??= '*'

const backend = fileURLToPath(new URL('../backend/', import.meta.url))
process.chdir(backend)
createRequire(backend + 'package.json') // resolve backend deps from the backend workspace
const { createBackend } = await import(pathToFileURL(backend + 'src/server.ts').href)
const { memoryQuizStore } = await import(pathToFileURL(backend + 'src/games/duck-race/quiz/store.ts').href)
const app = createBackend({ factory: false, quizStore: memoryQuizStore() })
await app.start(PORT, '127.0.0.1')
console.log(`[local] backend on http://127.0.0.1:${PORT} (auth stubbed, loopback only)`)

if (GAME) {
  const api = `http://127.0.0.1:${PORT}/api/${GAME}`
  const post = async (path, body, token) => {
    const r = await fetch(api + path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-host-session': 'local', ...(token ? { 'x-party-token': token } : {}) }, body: JSON.stringify(body) })
    const d = await r.json(); if (!r.ok) throw new Error(d.error || r.status); return d
  }
  const { code, hostToken } = await post('/rooms', {})
  console.log(`[local] room ${code}`)
  console.log(`[local] join link: http://127.0.0.1:4517/${GAME}/join/${code}`)
  console.log(`[local] host token: ${hostToken}`)
  if (AUTO > 0) {
    for (;;) {
      const e = await (await fetch(`${api}/rooms/${code}/entry`)).json()
      if (e.count >= AUTO) break
      await new Promise(r => setTimeout(r, 1000))
    }
    await post(`/rooms/${code}/action`, { type: 'start' }, hostToken)
    console.log(`[local] started with ${AUTO} players`)
    for (;;) {
      const r = await (await fetch(`${api}/rooms/${code}`, { headers: { 'x-party-token': hostToken } })).json()
      if (r.game?.phase === 'finished') {
        const names = new Map(r.roster.players.map(p => [p.id, p.name]))
        console.log('[local] finished. Top 5:', (r.game.ranking || []).slice(0, 5).map(x => `${x.rank}. ${names.get(x.id)} ${x.score}`).join(' | '))
        break
      }
      await new Promise(r => setTimeout(r, 2000))
    }
  }
}
