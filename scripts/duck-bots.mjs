#!/usr/bin/env node
// Quiz Duck Race playtest bots: N automatic players join a room from its join link and play.
// Usage:
//   node scripts/duck-bots.mjs <join-link-or-code> [--count 40] [--api https://api.example] [--prefix "Vịt máy"]
// Examples:
//   node scripts/duck-bots.mjs http://localhost:4525/duck-race/join/D1A2B3C
//   node scripts/duck-bots.mjs https://<frontend-host>/duck-race/join/D1A2B3C --count 40
// The host starts the race from the browser. Bots only use the public player API, the same
// as a phone: points, choices and rankings stay decided by the server. Ctrl+C stops them.
import { io } from 'socket.io-client'
import { randomUUID } from 'node:crypto'

const args = process.argv.slice(2)
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback }
const target = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!target) { console.error('Cần link join hoặc mã phòng. Ví dụ: node scripts/duck-bots.mjs http://localhost:4525/duck-race/join/D1A2B3C'); process.exit(1) }
const COUNT = Math.max(1, Math.min(49, Number(flag('count', 40))))
const PREFIX = flag('prefix', 'Vịt máy')
const link = /^https?:/.test(target) ? new URL(target) : new URL(`http://localhost:4525/duck-race/join/${target}`)
const CODE = (link.pathname.match(/\/duck-race\/(?:join|play|host)\/([A-Za-z0-9]{7})/)?.[1] || target).toUpperCase()
if (!/^D[0-9A-F]{6}$/.test(CODE)) { console.error(`Mã phòng không hợp lệ: ${CODE}`); process.exit(1) }

/** Same rule as the web app: runtime config.js on the frontend, else the page's own origin (proxy). */
async function endpoints() {
  const explicit = flag('api')
  if (explicit) return { api: explicit.replace(/\/$/, ''), socket: explicit.replace(/\/$/, '') }
  try {
    const text = await (await fetch(new URL('/config.js', link.origin))).text()
    const duck = text.match(/__DUCK_CONFIG__\s*=\s*\{([\s\S]*?)\}/)?.[1] || '', app = text.match(/__APP_CONFIG__\s*=\s*\{([\s\S]*?)\}/)?.[1] || ''
    const pick = (block, key) => block.match(new RegExp(`${key}:\\s*"([^"]*)"`))?.[1]?.replace(/\/$/, '')
    const api = pick(duck, 'apiUrl') || pick(app, 'apiUrl') || link.origin
    return { api, socket: pick(duck, 'socketUrl') || pick(app, 'socketUrl') || api }
  } catch { return { api: link.origin, socket: link.origin } }
}

const delay = ms => new Promise(r => setTimeout(r, ms))
const between = (a, b) => a + Math.random() * (b - a)
const pickOne = list => list[Math.floor(Math.random() * list.length)]
const HEAD = ['', 'brass', 'dark', 'beanie', 'helmet', 'leaf'], BODY = ['', 'red', 'teal', 'bow', 'tie', 'satchel'], OUTFIT = ['', '', '', 'suit', 'worker']
const stats = { joined: 0, connected: 0, questions: 0, answers: 0, choices: 0, targets: 0, stars: 0, errors: 0 }
let roomPhase = 'lobby', paused = false, stopping = false

async function main() {
  const { api, socket: socketBase } = await endpoints()
  console.log(`Phòng ${CODE} · API ${api} · ${COUNT} bot`)
  const request = async (path, body, token) => {
    const res = await fetch(`${api}/api/duck-race${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { 'x-duck-token': token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status })
    return data
  }
  const entry = await request(`/rooms/${CODE}/entry`)
  if (!entry.available) { console.error(`Không vào được phòng: ${entry.message}`); process.exit(1) }
  const slots = Math.min(COUNT, entry.capacity - entry.count)
  if (slots < COUNT) console.warn(`Phòng còn ${slots} chỗ, chỉ thêm ${slots} bot.`)
  const bots = []
  for (let i = 0; i < slots && !stopping; i++) {
    const bot = await join(request, i + 1).catch(e => { stats.errors++; console.warn(`Bot ${i + 1} không vào được: ${e.message}`); return null })
    if (bot) { bots.push(bot); connect(bot, socketBase, request) }
    await delay(120)
  }
  console.log(`${bots.length} bot đã vào phòng. Chờ chủ phòng bấm "Bắt đầu đường đua"…`)
  const timer = setInterval(() => console.log(`[${new Date().toLocaleTimeString('vi-VN')}] ${roomPhase}${paused ? ' (tạm dừng)' : ''} · kết nối ${stats.connected}/${bots.length} · mở câu ${stats.questions} · trả lời ${stats.answers} · chọn cách ${stats.choices} · chọn người ${stats.targets} · ngôi sao ${stats.stars} · lỗi ${stats.errors}`), 15000)
  const stop = () => { if (stopping) return; stopping = true; clearInterval(timer); for (const b of bots) b.socket?.disconnect(); console.log('Đã dừng bot.'); setTimeout(() => process.exit(0), 300) }
  process.on('SIGINT', stop)
  while (!stopping && roomPhase !== 'finished') await delay(1000)
  if (roomPhase === 'finished') { console.log('Trận đã kết thúc.'); stop() }
}

async function join(request, n) {
  let name = `${PREFIX} ${String(n).padStart(2, '0')}`
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await request(`/rooms/${CODE}/join`, { name, color: 'green', model: 'duckee', joinId: randomUUID() })
      stats.joined++
      const bot = { n, name, token: r.token, busy: false, last: '', starUsed: false }
      const outfit = pickOne(OUTFIT)
      await request(`/rooms/${CODE}/action`, outfit ? { type: 'customize', outfit, glasses: '', scarf: '' } : { type: 'customize', glasses: pickOne(HEAD), scarf: pickOne(BODY) }, bot.token).catch(() => {})
      return bot
    } catch (e) { if (e.status === 409 && /Tên/.test(e.message)) name = `${PREFIX} ${n}-${Math.floor(Math.random() * 90 + 10)}`; else throw e }
  }
  throw new Error('trùng tên')
}

function connect(bot, base, request) {
  const socket = io(`${base}/duck-race`, { path: '/duck-socket', auth: { code: CODE, token: bot.token }, transports: ['websocket', 'polling'] })
  bot.socket = socket
  socket.on('connect', () => stats.connected++)
  socket.on('disconnect', () => stats.connected--)
  socket.on('connect_error', e => { if (!bot.warned) { bot.warned = true; console.warn(`${bot.name}: lỗi kết nối realtime (${e.message})`) } })
  // Shared packets carry the room phase in both full and delta form.
  socket.on('race:shared', packet => { if (packet?.phase) roomPhase = packet.phase; paused = !!packet?.experience?.paused })
  socket.on('race:private', packet => { bot.view = packet?.data; void act(bot, request) })
  // A slow safety net: re-check this bot's own turn in case a timer phase ended silently.
  bot.tick = setInterval(() => void act(bot, request), 3000)
}

async function act(bot, request) {
  const view = bot.view, quiz = view?.experience?.quiz
  if (stopping || bot.busy || !quiz || roomPhase !== 'racing' || paused) return
  const key = `${quiz.phase}:${view.question?.id ?? ''}:${quiz.number}`
  if (key === bot.last) return
  const send = async (body, wait, count) => {
    bot.busy = true; bot.last = key
    try { await delay(wait); if (!stopping && roomPhase === 'racing' && !paused) { await request(`/rooms/${CODE}/action`, body, bot.token); stats[count]++ } }
    catch (e) { stats.errors++; bot.last = ''; if (body.type === 'target') bot.preferSelf = true; if (!/đã|chưa|không/i.test(e.message)) console.warn(`${bot.name}: ${e.message}`) }
    finally { bot.busy = false }
  }
  switch (quiz.phase) {
    case 'ready':
      if (!view.starUsed && !view.starArmed && Math.random() < .15) { bot.busy = true; await request(`/rooms/${CODE}/action`, { type: 'star' }, bot.token).then(() => stats.stars++).catch(() => {}); bot.busy = false }
      return send({ type: 'question' }, between(800, 4000), 'questions')
    case 'question': {
      const q = view.question; if (!q) return
      return send({ type: 'answer', questionId: q.id, choice: pickOne(q.options).id }, between(2000, 8000), 'answers')
    }
    case 'choice': {
      const open = ['self', 'help', 'request'].filter(k => view.experience.choices?.[k]?.available)
      if (!open.length) return
      return send({ type: 'choice', choice: pickOne(open) }, between(700, 2500), 'choices')
    }
    case 'target': {
      const free = (view.experience.candidates || []).filter(c => !c.blocked)
      // The ranking moved since the candidates were sent: switch to Tự lực instead of retrying a stale pick.
      if (!free.length || bot.preferSelf) { bot.preferSelf = false; return send({ type: 'choice', choice: 'self' }, 500, 'choices') }
      return send({ type: 'target', targetId: pickOne(free).id }, between(700, 2000), 'targets')
    }
  }
}

main().catch(e => { console.error(e.message); process.exit(1) })
