#!/usr/bin/env node
// Quiz Duck Race playtest bots: N automatic players join a room from its join link and play.
// Usage:
//   node scripts/duck-bots.mjs <join-link-or-code> [--count 40] [--api https://api.example] [--prefix "Vịt máy"]
// Examples:
//   node scripts/duck-bots.mjs http://localhost:4525/duck-race/join/D1A2B3C
//   node scripts/duck-bots.mjs https://<frontend-host>/duck-race/join/D1A2B3C --count 40
// The host starts the race from the browser. Bots only use the public player API, the same
// as a phone: points, choices and rankings stay decided by the server. Ctrl+C stops them.
// Every event (join, look, socket, phase, question, answer, choice, target, star, error) is printed
// with a timestamp and also written to logs/duck-bots-<room>-<time>.log. --quiet keeps only the summary.
// On Windows, double-click duck-bots.cmd in the repo root: it asks for the link and runs 49 bots.
import { io } from 'socket.io-client'
import { randomUUID } from 'node:crypto'
import { mkdirSync, createWriteStream } from 'node:fs'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback }
const target = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!target) { console.error('Cần link join hoặc mã phòng. Ví dụ: node scripts/duck-bots.mjs http://localhost:4525/duck-race/join/D1A2B3C'); process.exit(1) }
const COUNT = Math.max(1, Math.min(49, Number(flag('count', 40))))
// With --prefix the bots get numbered names; without it they use ordinary Vietnamese names.
const PREFIX = flag('prefix', '')
const link = /^https?:/.test(target) ? new URL(target) : new URL(`http://localhost:4525/duck-race/join/${target}`)
const CODE = (link.pathname.match(/\/duck-race\/(?:join|play|host)\/([A-Za-z0-9]{7})/)?.[1] || target).toUpperCase()
if (!/^D[0-9A-F]{6}$/.test(CODE)) { console.error(`Mã phòng không hợp lệ: ${CODE}`); process.exit(1) }

// Log: console + file. Detail lines are skipped on screen with --quiet but always kept in the file.
const QUIET = args.includes('--quiet')
const pad = n => String(n).padStart(2, '0')
const now = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}` }
const logDir = fileURLToPath(new URL('../logs/', import.meta.url))
mkdirSync(logDir, { recursive: true })
const stamp = (d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`)(new Date())
const LOG_FILE = `${logDir}duck-bots-${CODE}-${stamp}.log`
const logFile = createWriteStream(LOG_FILE, { flags: 'a' })
/** level: INFO (always shown), BOT (per-bot detail), WARN, ERR. */
function log(level, who, msg) {
  const line = `[${now()}] ${level.padEnd(4)} ${who ? `${who.padEnd(22)} ` : ''}${msg}`
  logFile.write(line + '\n')
  if (level === 'ERR') console.error(line); else if (level === 'WARN') console.warn(line); else if (!QUIET || level === 'INFO') console.log(line)
}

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
const COLORS = ['yellow', 'aqua', 'blue', 'green', 'orange', 'purple', 'red', 'tan']
const stats = { joined: 0, connected: 0, looks: 0, questions: 0, answers: 0, correct: 0, choices: 0, targets: 0, stars: 0, errors: 0 }

// Answer keys come from the server's own question bank so each bot can be "good" or "weak" like a
// student. The server still checks every answer and decides the points.
const KEY = new Map()
try {
  const bank = await import(new URL('../backend/src/games/duck-race/experience/questions.ts', import.meta.url))
  for (const q of bank.DUCK_QUESTIONS) KEY.set(q.id, q.correctOptionId)
} catch (e) { log('WARN', '', `Không đọc được đáp án (${e.message}); bot sẽ trả lời ngẫu nhiên.`) }

const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý']
const TEN = ['An', 'Bình', 'Châu', 'Dũng', 'Duy', 'Giang', 'Hà', 'Hải', 'Hân', 'Hiếu', 'Hòa', 'Huy', 'Khang', 'Khánh', 'Khoa', 'Lan', 'Linh', 'Long', 'Mai', 'Minh', 'My', 'Nam', 'Ngân', 'Ngọc', 'Nhi', 'Phát', 'Phong', 'Phúc', 'Quân', 'Quang', 'Quỳnh', 'Sơn', 'Tâm', 'Thảo', 'Thịnh', 'Thư', 'Trang', 'Trí', 'Trinh', 'Tú', 'Tuấn', 'Uyên', 'Vy', 'Yến']
const LOT = ['Gia', 'Minh', 'Ngọc', 'Thanh', 'Bảo', 'Anh', 'Thu', 'Đức', 'Khánh', 'Hoài']
const usedNames = new Set()
function personName() {
  for (;;) {
    const name = Math.random() < .55 ? `${pickOne(HO)} ${pickOne(TEN)}` : `${pickOne(HO)} ${pickOne(LOT)} ${pickOne(TEN)}`
    const short = Math.random() < .35 ? name.split(' ').slice(-2).join(' ') : name
    if (!usedNames.has(short)) { usedNames.add(short); return short }
  }
}
/** Each bot plays one kind of student: how well it knows the course, how fast it reads, how it picks. */
function persona() {
  const kind = pickOne(['giỏi', 'khá', 'khá', 'trung bình', 'trung bình', 'yếu'])
  const skill = { 'giỏi': between(.82, .95), 'khá': between(.66, .8), 'trung bình': between(.5, .65), 'yếu': between(.3, .48) }[kind]
  return { kind, skill, speed: between(.7, 1.6), star: between(.05, .3), help: between(.1, .45), ask: between(.05, .3), daydream: between(0, .08) }
}
function look() {
  const outfit = pickOne(OUTFIT)
  return outfit ? { type: 'customize', color: pickOne(COLORS), outfit, glasses: '', scarf: '' } : { type: 'customize', color: pickOne(COLORS), glasses: pickOne(HEAD), scarf: pickOne(BODY) }
}
let roomPhase = 'lobby', paused = false, stopping = false

async function main() {
  const { api, socket: socketBase } = await endpoints()
  log('INFO', '', `Phòng ${CODE} · API ${api} · socket ${socketBase} · ${COUNT} bot · đáp án ${KEY.size} câu`)
  log('INFO', '', `File log: ${LOG_FILE}`)
  const request = async (path, body, token) => {
    const res = await fetch(`${api}/api/duck-race${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { 'x-duck-token': token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) log('BOT', '', `HTTP ${res.status} ${path} ${JSON.stringify(data).slice(0, 200)}`)
    if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status })
    return data
  }
  const entry = await request(`/rooms/${CODE}/entry`)
  if (!entry.available) { log('ERR', '', `Không vào được phòng: ${entry.message}`); logFile.end(() => process.exit(1)); return }
  log('INFO', '', `Phòng đang có ${entry.count}/${entry.capacity} người`)
  const slots = Math.min(COUNT, entry.capacity - entry.count)
  if (slots < COUNT) log('WARN', '', `Phòng còn ${slots} chỗ, chỉ thêm ${slots} bot.`)
  const bots = []
  for (let i = 0; i < slots && !stopping; i++) {
    const bot = await join(request, i + 1).catch(e => { stats.errors++; log('ERR', `Bot ${i + 1}`, `không vào được: ${e.message}`); return null })
    if (bot) { bots.push(bot); connect(bot, socketBase, request) }
    await delay(120)
  }
  log('INFO', '', `${bots.length}/${slots} bot đã vào phòng. Chờ chủ phòng bấm "Bắt đầu đường đua"…`)
  const summary = () => log('INFO', '', `TỔNG ${roomPhase}${paused ? ' (tạm dừng)' : ''} · kết nối ${stats.connected}/${bots.length} · đổi diện mạo ${stats.looks} · mở câu ${stats.questions} · trả lời ${stats.answers} (đúng ${stats.correct}) · chọn cách ${stats.choices} · chọn người ${stats.targets} · ngôi sao ${stats.stars} · lỗi ${stats.errors}`)
  const timer = setInterval(summary, 15000)
  const stop = () => {
    if (stopping) return; stopping = true; clearInterval(timer); summary()
    for (const b of bots) { clearInterval(b.tick); b.socket?.disconnect() }
    log('INFO', '', `Đã dừng bot. Log đầy đủ: ${LOG_FILE}`)
    logFile.end(() => process.exit(0))
  }
  process.on('SIGINT', stop)
  while (!stopping && roomPhase !== 'finished') await delay(1000)
  if (roomPhase === 'finished') { log('INFO', '', 'Trận đã kết thúc.'); stop() }
}

async function join(request, n) {
  let name = PREFIX ? `${PREFIX} ${String(n).padStart(2, '0')}` : personName()
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const first = look()
      const r = await request(`/rooms/${CODE}/join`, { name, color: first.color, model: 'duckee', joinId: randomUUID() })
      stats.joined++
      const bot = { n, name, token: r.token, busy: false, last: '', starUsed: false, p: persona() }
      log('BOT', name, `vào phòng (#${n}) · học lực ${bot.p.kind} ${(bot.p.skill * 100).toFixed(0)}% · tốc độ x${bot.p.speed.toFixed(2)}`)
      await customize(bot, request, first)
      // Like people browsing the wardrobe: some try another look or two while waiting in the lobby.
      const tries = Math.random() < .45 ? 1 + Math.floor(Math.random() * 2) : 0
      for (let t = 0; t < tries; t++) setTimeout(() => { if (roomPhase === 'lobby' && !stopping) void customize(bot, request, look()) }, between(4000, 40000))
      return bot
    } catch (e) { log('WARN', name, `join lỗi: ${e.message}`); if (e.status === 409 && /Tên/.test(e.message)) name = PREFIX ? `${PREFIX} ${n}-${Math.floor(Math.random() * 90 + 10)}` : personName(); else throw e }
  }
  throw new Error('trùng tên')
}

async function customize(bot, request, body) {
  const what = [body.color, body.outfit, body.glasses, body.scarf].filter(Boolean).join(' + ')
  try { await request(`/rooms/${CODE}/action`, body, bot.token); stats.looks++; log('BOT', bot.name, `đổi diện mạo: ${what}`) }
  catch (e) { if (roomPhase === 'lobby') { stats.errors++; log('ERR', bot.name, `đổi diện mạo lỗi (${e.message})`) } else log('BOT', bot.name, `bỏ đổi diện mạo (${e.message})`) }
}

function connect(bot, base, request) {
  const socket = io(`${base}/duck-race`, { path: '/duck-socket', auth: { code: CODE, token: bot.token }, transports: ['websocket', 'polling'] })
  bot.socket = socket
  socket.on('connect', () => { stats.connected++; log('BOT', bot.name, `socket kết nối (${socket.io.engine.transport.name})`) })
  socket.on('disconnect', reason => { stats.connected--; if (!stopping) log('WARN', bot.name, `socket ngắt: ${reason}`) })
  socket.on('connect_error', e => { stats.errors++; log('ERR', bot.name, `lỗi kết nối realtime (${e.message})`) })
  // Shared packets carry the room phase in both full and delta form.
  socket.on('race:shared', packet => {
    if (packet?.phase && packet.phase !== roomPhase) { log('INFO', '', `Phòng chuyển: ${roomPhase} -> ${packet.phase}`); roomPhase = packet.phase }
    const p = !!packet?.experience?.paused
    if (packet?.experience && p !== paused) { paused = p; log('INFO', '', paused ? 'Chủ phòng tạm dừng' : 'Tiếp tục chơi') }
  })
  socket.on('race:private', packet => {
    const prev = bot.view?.experience?.quiz?.phase
    bot.view = packet?.data
    const quiz = bot.view?.experience?.quiz
    if (quiz && quiz.phase !== prev) log('BOT', bot.name, `lượt: ${prev || '-'} -> ${quiz.phase} · câu ${quiz.number ?? '-'}${quiz.bonus ? ' (thưởng)' : ''}${quiz.reward ? ` · thưởng ${quiz.reward}` : ''}`)
    // The server's own messages for this player (points gained/lost, help, knock-outs), newest first.
    bot.seen ??= new Set()
    for (const entry of [...(bot.view?.logs || [])].reverse()) if (entry?.id && !bot.seen.has(entry.id)) { bot.seen.add(entry.id); log('BOT', bot.name, `server: ${entry.text}`) }
    void act(bot, request)
  })
  // A slow safety net: re-check this bot's own turn in case a timer phase ended silently.
  bot.tick = setInterval(() => void act(bot, request), 3000)
}

function describe(body, good, wait) {
  const t = `(sau ${(wait / 1000).toFixed(1)}s)`
  switch (body.type) {
    case 'question': return `mở câu hỏi ${t}`
    case 'answer': return `trả lời ${body.questionId} -> ${body.choice} ${good ? 'ĐÚNG' : 'SAI'} ${t}`
    case 'choice': return `chọn cách: ${{ self: 'Tự lực', help: 'Giúp bạn', request: 'Nhờ giúp' }[body.choice] || body.choice} ${t}`
    case 'target': return `chọn người: ${body.targetId} ${t}`
    default: return `${body.type} ${t}`
  }
}

async function act(bot, request) {
  const view = bot.view, quiz = view?.experience?.quiz
  if (stopping || bot.busy || !quiz || roomPhase !== 'racing' || paused) return
  const key = `${quiz.phase}:${view.question?.id ?? ''}:${quiz.number}`
  if (key === bot.last) return
  const p = bot.p
  const send = async (body, wait, count, good) => {
    bot.busy = true; bot.last = key
    try {
      await delay(wait)
      if (!stopping && roomPhase === 'racing' && !paused) {
        await request(`/rooms/${CODE}/action`, body, bot.token); stats[count]++; if (good) stats.correct++
        log('BOT', bot.name, describe(body, good, wait))
      }
    }
    catch (e) { stats.errors++; bot.last = ''; if (body.type === 'target') bot.preferSelf = true; log(e.status && e.status < 500 ? 'WARN' : 'ERR', bot.name, e.status ? `${body.type} bị server từ chối (${e.status}): ${e.message}` : `${body.type} lỗi mạng: ${e.message}`) }
    finally { bot.busy = false }
  }
  switch (quiz.phase) {
    case 'ready': {
      if (!bot.starTried && !view.starUsed && !view.starArmed && Math.random() < p.star) { bot.busy = true; bot.starTried = true; await delay(between(400, 1500)); await request(`/rooms/${CODE}/action`, { type: 'star' }, bot.token).then(() => { stats.stars++; log('BOT', bot.name, 'bật ngôi sao') }).catch(e => log('WARN', bot.name, `ngôi sao bị từ chối: ${e.message}`)); bot.busy = false }
      // Now and then someone looks away from the phone before opening the next question.
      const pause = Math.random() < p.daydream ? between(5000, 12000) : between(600, 3000) * p.speed
      return send({ type: 'question' }, pause, 'questions')
    }
    case 'question': {
      const q = view.question; if (!q) return
      // Reading time grows with the text; never later than the deadline.
      const text = q.prompt.length + q.options.reduce((n, o) => n + (o.text?.length || 0), 0)
      const read = (1500 + text * between(18, 32)) * p.speed
      const left = (q.deadline || Date.now() + 20000) - Date.now() - 1200
      const right = KEY.get(q.id.split(':')[0])
      const good = right && Math.random() < p.skill
      const choice = good ? right : pickOne(right ? q.options.filter(o => o.id !== right) : q.options).id
      return send({ type: 'answer', questionId: q.id, choice }, Math.max(700, Math.min(read, left)), 'answers', good)
    }
    case 'choice': {
      // The star can also be armed while choosing (it applies to the next question).
      if (!bot.starTried && !view.starUsed && !view.starArmed && Math.random() < p.star) { bot.busy = true; bot.starTried = true; await delay(between(300, 1200)); await request(`/rooms/${CODE}/action`, { type: 'star' }, bot.token).then(() => { stats.stars++; log('BOT', bot.name, 'bật ngôi sao') }).catch(e => log('WARN', bot.name, `ngôi sao bị từ chối: ${e.message}`)); bot.busy = false }
      const open =['self', 'help', 'request'].filter(k => view.experience.choices?.[k]?.available)
      if (!open.length) return
      const r = Math.random(), want = r < p.help ? 'help' : r < p.help + p.ask ? 'request' : 'self'
      return send({ type: 'choice', choice: open.includes(want) ? want : pickOne(open) }, between(800, 3000) * p.speed, 'choices')
    }
    case 'target': {
      const free = (view.experience.candidates || []).filter(c => !c.blocked)
      // The ranking moved since the candidates were sent: switch to Tự lực instead of retrying a stale pick.
      if (!free.length || bot.preferSelf) { bot.preferSelf = false; return send({ type: 'choice', choice: 'self' }, 500, 'choices') }
      return send({ type: 'target', targetId: pickOne(free).id }, between(700, 2000), 'targets')
    }
  }
}

process.on('unhandledRejection', e => log('ERR', '', `unhandled: ${e?.stack || e}`))
main().catch(e => { log('ERR', '', e.stack || e.message); logFile.end(() => process.exit(1)) })
