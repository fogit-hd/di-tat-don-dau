#!/usr/bin/env node
// Party-game playtest bots: N automatic players join a room from its join link and play.
//   node scripts/party-bots.mjs <join-link> [--count 49] [--api http://127.0.0.1:4607] [--quiet]
// The game is read from the link path (/<slug>/join/<CODE>). Each game has a strategy below.
// Bots use only the public player API, like a phone; the server decides every point and result.
// Every event is printed with a timestamp and written to logs/party-bots-<slug>-<code>-<time>.log.
import { io } from 'socket.io-client'
import { randomUUID } from 'node:crypto'
import { mkdirSync, createWriteStream } from 'node:fs'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback }
const target = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!target) { console.error('Cần link join. Ví dụ: node scripts/party-bots.mjs http://127.0.0.1:4517/dao-dung-sai/join/S1A2B3C'); process.exit(1) }
const link = new URL(target)
const match = link.pathname.match(/^\/([a-z][a-z0-9-]*)\/(?:join|play|host)\/([A-Z][0-9A-F]{6})$/i)
if (!match) { console.error(`Link không đúng dạng /<game>/join/<MÃ>: ${target}`); process.exit(1) }
const SLUG = match[1], CODE = match[2].toUpperCase()
const COUNT = Math.max(1, Math.min(49, Number(flag('count', 49))))
const QUIET = args.includes('--quiet')

const pad = n => String(n).padStart(2, '0')
const clock = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}` }
const logDir = fileURLToPath(new URL('../logs/', import.meta.url)); mkdirSync(logDir, { recursive: true })
const stamp = (d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`)(new Date())
const LOG_FILE = `${logDir}party-bots-${SLUG}-${CODE}-${stamp}.log`, logFile = createWriteStream(LOG_FILE, { flags: 'a' })
function log(level, who, msg) {
  const line = `[${clock()}] ${level.padEnd(4)} ${who ? `${who.padEnd(20)} ` : ''}${msg}`
  logFile.write(line + '\n')
  if (level === 'ERR') console.error(line); else if (level === 'WARN') console.warn(line); else if (!QUIET || level === 'INFO') console.log(line)
}

const delay = ms => new Promise(r => setTimeout(r, ms))
const between = (a, b) => a + Math.random() * (b - a)
const pickOne = list => list[Math.floor(Math.random() * list.length)]
const stats = { joined: 0, connected: 0, actions: 0, rejected: 0, errors: 0 }

/** Same rule as the web app: runtime config.js on the frontend, else the page origin (dev proxy). */
async function apiBase() {
  if (flag('api')) return flag('api').replace(/\/$/, '')
  try {
    const text = await (await fetch(new URL('/config.js', link.origin))).text()
    const url = text.match(/apiUrl:\s*"([^"]+)"/)?.[1]
    if (url) return url.replace(/\/$/, '')
  } catch {}
  return link.origin
}

const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương']
const TEN = ['An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hân', 'Hiếu', 'Huy', 'Khang', 'Khoa', 'Lan', 'Linh', 'Long', 'Mai', 'Minh', 'My', 'Nam', 'Ngân', 'Ngọc', 'Nhi', 'Phúc', 'Quân', 'Quỳnh', 'Sơn', 'Tâm', 'Thảo', 'Thư', 'Trang', 'Trí', 'Tú', 'Tuấn', 'Uyên', 'Vy', 'Yến']
const used = new Set()
function personName() { for (;;) { const n = `${pickOne(HO)} ${pickOne(TEN)}`; if (!used.has(n)) { used.add(n); return n } } }

// ---- Strategies: (bot, view, send) => void, called on every private view update. ----
const correctText = new Map() // prompt -> correct option text, from the shared bank
const wrongTexts = new Map() // prompt -> wrong option texts, raw material for bluffs
async function loadBank() {
  try {
    // The bank's TypeScript files import each other without extensions; let Node find the .ts file.
    const { registerHooks } = await import('node:module')
    registerHooks({ resolve(spec, ctx, next) { try { return next(spec, ctx) } catch (e) { if (spec.startsWith('.') && !/\.\w+$/.test(spec)) return next(spec + '.ts', ctx); throw e } } })
    const bank = await import(new URL('../backend/src/shared/questions/bank.ts', import.meta.url))
    for (const q of bank.QUESTIONS) {
      correctText.set(q.prompt, q.options.find(o => o.id === q.correctOptionId)?.text)
      wrongTexts.set(q.prompt, q.options.filter(o => o.id !== q.correctOptionId).map(o => o.text))
    }
  } catch (e) { log('WARN', '', `Không đọc được đáp án (${e.message}); bot đoán ngẫu nhiên.`) }
}
const teamTables = new Map() // mật thư: team+round -> what the team has said aloud
const strategies = {
  'dao-dung-sai'(bot, view, send) {
    const g = view.game
    if (g.phase === 'reveal' && g.lastResult && bot.loggedRound !== g.round) {
      bot.loggedRound = g.round
      const r = g.lastResult
      log('BOT', bot.name, `vòng ${g.round}: ${r.correct ? 'ĐÚNG' : 'SAI'} +${r.gained}${r.fell ? ' · rơi xuống biển' : ''}${r.revived ? ' · được vớt lên' : ''} · ${g.state === 'island' ? 'trên đảo' : `dưới biển phao ${g.revive.progress}/2`} · ${g.score}đ hạng ${g.rank}`)
    }
    if (g.phase === 'finished' && !bot.done) { bot.done = true; log('BOT', bot.name, `kết thúc: hạng ${g.finalRank}, ${g.score} điểm`) }
    if (g.phase !== 'question' || g.paused || bot.planned === g.round) return
    bot.planned = g.round
    const right = correctText.get(g.statement.prompt)
    const truth = right === undefined ? Math.random() < .5 : right === g.statement.shownAnswer
    const knows = Math.random() < bot.skill
    const choice = knows ? truth : Math.random() < .5
    const left = (g.deadline ?? Date.now() + 12000) - (Date.now() + bot.offset)
    const wait = Math.max(300, Math.min(left - 900, between(1200, 7000) * bot.speed))
    if (Math.random() < .08) return log('BOT', bot.name, `vòng ${g.round}: bỏ lỡ, không chọn`)
    setTimeout(async () => {
      await send({ type: 'answer', round: g.round, choice }, `vòng ${g.round}: chọn ${choice ? 'ĐÚNG' : 'SAI'}`)
      // A few people change their mind.
      if (Math.random() < .12) setTimeout(() => void send({ type: 'answer', round: g.round, choice: !choice }, `vòng ${g.round}: đổi ý sang ${!choice ? 'ĐÚNG' : 'SAI'}`), between(800, 2500))
    }, wait)
  },
  'that-hay-bia'(bot, view, send) {
    const g = view.game
    const left = () => (g.deadline ?? Date.now() + 20000) - (Date.now() + bot.offset)
    if (g.phase === 'reveal' && g.lastResult && bot.loggedRound !== g.round) {
      bot.loggedRound = g.round
      const r = g.lastResult
      log('BOT', bot.name, `vòng ${g.round}: ${r.correctVote ? 'tìm ra sự thật' : 'bị lừa'}${r.knewIt ? ' · biết đáp án' : ''} · lừa được ${r.fooledCount} · +${r.gained} · ${g.score}đ hạng ${g.rank}`)
    }
    if (g.phase === 'finished' && !bot.done) { bot.done = true; log('BOT', bot.name, `kết thúc: hạng ${g.finalRank}, ${g.score} điểm`) }
    if (g.paused) return
    if (g.phase === 'write' && bot.wrote !== g.round) {
      bot.wrote = g.round
      if (Math.random() < .08) return log('BOT', bot.name, `vòng ${g.round}: không bịa`)
      const truth = correctText.get(g.prompt), wrong = wrongTexts.get(g.prompt) ?? []
      const fakes = [...wrong, `Năm ${1900 + Math.floor(Math.random() * 120)}`, 'Hội nghị Bretton Woods', 'Do Liên Hợp Quốc đề xuất', 'Khoảng 30% GDP', 'Ngành dệt may']
      // Strong players sometimes simply know the answer; everyone else invents something.
      const text = truth && Math.random() < bot.skill * .1 ? truth : pickOne(fakes).slice(0, 60)
      const wait = Math.max(300, Math.min(left() - 1500, between(3000, 25000) * bot.speed))
      setTimeout(async () => {
        await send({ type: 'bluff', round: g.round, text }, `vòng ${g.round}: bịa "${text}"`)
        if (Math.random() < .1) setTimeout(() => void send({ type: 'bluff', round: g.round, text: pickOne(fakes).slice(0, 60) }, `vòng ${g.round}: sửa đáp án`), between(1000, 4000))
      }, wait)
    }
    if (g.phase === 'vote' && bot.voted !== g.round && g.cards?.length) {
      bot.voted = g.round
      if (Math.random() < .06) return log('BOT', bot.name, `vòng ${g.round}: không bầu`)
      const truth = correctText.get(g.prompt), cards = g.cards.filter(c => !c.hidden)
      const real = cards.find(c => c.text === truth)
      const card = real && Math.random() < bot.skill * .8 ? real : pickOne(cards)
      const wait = Math.max(300, Math.min(left() - 900, between(1500, 12000) * bot.speed))
      setTimeout(() => void send({ type: 'vote', round: g.round, cardId: card.id }, `vòng ${g.round}: bầu ${card.label} "${card.text}"`), wait)
    }
  },
  'chiem-dat'(bot, view, send) {
    const g = view.game
    const left = () => (g.deadline ?? Date.now() + 15000) - (Date.now() + bot.offset)
    if (g.phase === 'resolve' && g.lastResult && bot.loggedRound !== g.round) {
      bot.loggedRound = g.round
      const r = g.lastResult
      log('BOT', bot.name, `vòng ${g.round}: ${r.correct ? 'ĐÚNG, có cờ' : 'sai, không cờ'}${r.flagHelped ? ' · cờ giúp làng' : ''} · +${r.gained} · ${g.score}đ · làng ${g.team?.name}`)
    }
    if (g.phase === 'finished' && !bot.done) { bot.done = true; log('BOT', bot.name, `kết thúc: hạng ${g.rank}, ${g.score} điểm · làng ${g.team?.name} hạng ${g.teamRank}`) }
    if (g.paused || !g.active) return
    if (g.phase === 'question' && bot.answered !== g.round && g.question) {
      bot.answered = g.round
      if (Math.random() < .06) return log('BOT', bot.name, `vòng ${g.round}: không trả lời`)
      const right = g.question.options.find(o => o.text === correctText.get(g.question.prompt))
      const pick = right && Math.random() < bot.skill ? right : pickOne(g.question.options)
      const wait = Math.max(300, Math.min(left() - 900, between(1500, 9000) * bot.speed))
      setTimeout(() => void send({ type: 'answer', round: g.round, optionId: pick.id }, `vòng ${g.round}: chọn "${pick.text.slice(0, 40)}"`), wait)
    }
    if (g.phase === 'plant' && g.hasFlag && bot.planted !== g.round && g.targets?.length) {
      bot.planted = g.round
      const cells = new Map(g.cells.map(c => [c.id, c]))
      // Teammates herd onto the cell their village is already massing on; otherwise favour valuable or enemy cells.
      const massed = [...(g.teamPressure ?? [])].sort((a, b) => b.flags - a.flags)[0]
      const weight = id => { const c = cells.get(id); return (c?.value ?? 1) * (c?.owner === g.team?.id ? .4 : c?.owner ? 1.4 : 1) }
      const weighted = g.targets.flatMap(id => Array(Math.max(1, Math.round(weight(id) * 3))).fill(id))
      const cellId = massed && g.targets.includes(massed.cellId) && Math.random() < .6 ? massed.cellId : pickOne(weighted)
      const wait = Math.max(300, Math.min(left() - 900, between(1500, 10000) * bot.speed))
      setTimeout(() => void send({ type: 'plant', round: g.round, cellId }, `vòng ${g.round}: cắm cờ ô ${cells.get(cellId)?.name ?? cellId}`), wait)
    }
  },
  'phien-cho'(bot, view, send) {
    const g = view.game
    const left = () => (g.deadline ?? Date.now() + 15000) - (Date.now() + bot.offset)
    if (g.phase === 'settle' && g.lastResult && bot.loggedRound !== g.round) {
      bot.loggedRound = g.round
      const r = g.lastResult
      log('BOT', bot.name, `phiên ${g.round}: ${r.bought ? `mua sạp ${r.amount} xu` : 'không mua'} · ${r.correct ? 'ĐÚNG' : 'sai'} · ${r.delta >= 0 ? '+' : ''}${r.delta} · ví ${g.wallet} xu`)
    }
    if (g.phase === 'finished' && !bot.done) { bot.done = true; log('BOT', bot.name, `kết thúc: hạng ${g.finalRank}, ${g.wallet} xu`) }
    if (g.paused || !g.active) return
    if (g.phase === 'bid' && bot.bid !== g.round && g.lot) {
      bot.bid = g.round
      // Confidence is the bot's skill with noise; bid only when the expected return beats the stake (Kelly-style fraction).
      const p = Math.min(.95, Math.max(.05, bot.skill + between(-.2, .15)))
      const m = g.lot.multiplier, edge = (p * m - 1) / (m - 1)
      const fraction = edge <= 0 ? 0 : Math.min(1, edge * between(.4, 1.2))
      const amount = Math.min(g.maxBid ?? g.wallet, Math.floor(g.wallet * fraction / 10) * 10)
      const wait = Math.max(300, Math.min(left() - 900, between(1500, 10000) * bot.speed))
      setTimeout(() => void send({ type: 'bid', round: g.round, amount }, `phiên ${g.round}: trả giá ${amount} xu (${g.lot.topicLabel}, ×${m})`), wait)
    }
    if (g.phase === 'question' && bot.answered !== g.round && g.question) {
      bot.answered = g.round
      if (Math.random() < .05) return log('BOT', bot.name, `phiên ${g.round}: không trả lời`)
      const right = g.question.options.find(o => o.text === correctText.get(g.question.prompt))
      const pick = right && Math.random() < bot.skill ? right : pickOne(g.question.options)
      const wait = Math.max(300, Math.min(left() - 900, between(1500, 9000) * bot.speed))
      setTimeout(() => void send({ type: 'answer', round: g.round, optionId: pick.id }, `phiên ${g.round}: chọn "${pick.text.slice(0, 40)}"`), wait)
    }
  },
  'trong-dong'(bot, view, send) {
    const g = view.game, serverNow = () => Date.now() + bot.offset
    // Each bot has a steady device lag (speaker/touch) that the server should tune away, plus skill-based jitter.
    bot.lag ??= Math.round(between(-120, 220)); bot.drum ??= 0
    const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())
    if ((g.phase === 'listen' || g.phase === 'play') && g.pattern && g.active && bot.take !== `${g.phase}:${g.pattern.startAt}`) {
      bot.take = `${g.phase}:${g.pattern.startAt}`
      const { startAt, slotMs, leadSlots, slots, notes } = g.pattern, end = startAt + (leadSlots + slots + 2) * slotMs
      const sigma = 25 + (1 - bot.skill) * 150
      const taps = notes.filter(() => Math.random() < .55 + bot.skill * .45).map(n => [Math.round(startAt + (leadSlots + n.slot) * slotMs + bot.lag + gauss() * sigma),
        Math.random() < (1 - bot.skill) * .25 ? (n.pad === 't' ? 'c' : 't') : n.pad])
      if (Math.random() < .3) taps.push([Math.round(startAt + between(0, (leadSlots + slots) * slotMs)), 't'])
      const kind = g.phase === 'listen' ? 'tune' : 'play', section = g.section
      setTimeout(() => void send({ type: 'taps', kind, section, start: startAt, taps }, `đoạn ${section}: ${kind === 'tune' ? 'gõ thử' : 'gõ thật'} ${taps.length} lần`), Math.max(0, end - serverNow()) + between(50, 600))
    }
    if (g.phase === 'tally' && g.result && bot.logged !== g.section) {
      bot.logged = g.section
      log('BOT', bot.name, `đoạn ${g.section}: +${g.result.points}${g.result.boosted ? ' (×1,5)' : ''} · chuẩn ${g.result.perfect}/${g.result.notes} · chuỗi ${g.result.maxCombo} · lệch ${bot.lag}ms → bù ${g.offset}ms${g.resonance?.bonus ? ' · TRỐNG VANG' : ''}`)
    }
    if (g.phase === 'question' && g.question && g.active && bot.answered !== g.section) {
      bot.answered = g.section
      if (Math.random() < .05) return
      const right = g.question.options.find(o => o.text === correctText.get(g.question.prompt))
      const pick = right && Math.random() < bot.skill ? right : pickOne(g.question.options)
      const left = (g.deadline ?? serverNow() + 12000) - serverNow()
      setTimeout(() => void send({ type: 'answer', section: g.section, optionId: pick.id }, `câu ${g.section}: chọn "${pick.text.slice(0, 40)}"`), Math.max(300, Math.min(left - 700, between(1500, 8000) * bot.speed)))
    }
    if (g.phase === 'finished' && !bot.done) { bot.done = true; log('BOT', bot.name, `kết thúc: hạng ${g.rank}/${g.playerCount}, ${g.score} điểm, ${g.perfect} phách chuẩn, chuỗi dài nhất ${g.best}`) }
  },
  'mat-thu'(bot, view, send) {
    const g = view.game
    const left = () => (g.deadline ?? Date.now() + 40000) - (Date.now() + bot.offset)
    if (g.phase === 'reveal' && g.result && bot.loggedRound !== g.round) {
      bot.loggedRound = g.round
      if (g.isKeyholder) log('BOT', bot.name, `mật thư ${g.round} (${g.cipher}) · đội ${g.team.name}: ${g.result.correct ? `MỞ ĐƯỢC +${g.result.points}${g.result.golden ? ' · RƯƠNG VÀNG' : ''}` : 'khoá chặt'} · tổng ${g.team.score + (g.result.points || 0)}`)
    }
    if (g.phase === 'finished' && !bot.done) { bot.done = true; if (g.team) log('BOT', bot.name, `kết thúc: đội ${g.team.name} hạng ${g.team.rank}, ${g.team.score} điểm, ${g.team.golden} rương vàng`) }
    if (g.paused || !g.active || g.phase !== 'solve' || !g.team) return
    // Team talk: each bot reads its piece aloud after a human-like delay into a shared table.
    const key = `${g.team.id}:${g.round}`, table = teamTables.get(key) ?? { fragments: new Map(), prompt: null, colorMap: null, skill: [] }
    teamTables.set(key, table)
    if (bot.spoke !== key) {
      bot.spoke = key; table.skill.push(bot.skill)
      setTimeout(() => {
        if (g.prompt) table.prompt = g.prompt
        if (g.colorMap) table.colorMap = Object.fromEntries(g.colorMap.map(m => [m.symbol, m.color]))
        for (const f of g.fragments ?? []) table.fragments.set(f.symbol, g.cipher === 'reversed' ? f.text.split(/\s+/).reverse().join(' ') : f.text)
      }, between(1500, 7000) * bot.speed)
    }
    if (!g.isKeyholder || g.submitted || bot.unlocking === key) return
    bot.unlocking = key
    const round = g.round
    const decide = () => {
      const now = bot.view?.game
      if (!now || now.round !== round || now.phase !== 'solve' || now.submitted) return
      const remaining = (now.deadline ?? 0) - (Date.now() + bot.offset)
      const ready = table.prompt && table.fragments.size === 4 && (now.cipher !== 'swapped' || table.colorMap)
      if (now.backupOptions) {
        const truth = correctText.get(table.prompt) ?? null
        const pick = now.backupOptions.find(o => o.text === truth && Math.random() < .9) ?? pickOne(now.backupOptions)
        return void send({ type: 'unlock', round, key: pick.key }, `mật thư ${round}: mở bằng mảnh dự phòng`)
      }
      if (!ready) {
        if (!now.backup && remaining < 15000) return void send({ type: 'backup', round }, `mật thư ${round}: xin mảnh dự phòng`).then(() => setTimeout(decide, 1500))
        return void setTimeout(decide, 1000)
      }
      const teamSkill = table.skill.reduce((a, b) => a + b, 0) / table.skill.length
      const truth = correctText.get(table.prompt)
      const symbol = [...table.fragments].find(([, text]) => text === truth && Math.random() < Math.min(.95, teamSkill + .1))?.[0] ?? pickOne([...table.fragments.keys()])
      const keyToPress = now.cipher === 'swapped' ? table.colorMap[symbol] : symbol
      setTimeout(() => void send({ type: 'unlock', round, key: keyToPress }, `mật thư ${round}: mở rương bằng ${keyToPress}`), between(800, 3000) * bot.speed)
    }
    setTimeout(decide, 1000)
  },
}
const strategy = strategies[SLUG]
if (!strategy) { console.error(`Chưa có bot cho game "${SLUG}". Có: ${Object.keys(strategies).join(', ')}`); process.exit(1) }

let stopping = false
async function main() {
  const api = await apiBase(), base = `${api}/api/${SLUG}`
  log('INFO', '', `Game ${SLUG} · phòng ${CODE} · API ${api} · ${COUNT} bot`); log('INFO', '', `File log: ${LOG_FILE}`)
  await loadBank()
  const request = async (path, body, token) => {
    const res = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { 'x-party-token': token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status })
    return data
  }
  const entry = await request(`/rooms/${CODE}/entry`)
  if (!entry.available) { log('ERR', '', `Không vào được phòng: ${entry.message}`); return logFile.end(() => process.exit(1)) }
  const slots = Math.min(COUNT, entry.capacity - entry.count)
  log('INFO', '', `Phòng "${entry.title}" đang có ${entry.count}/${entry.capacity} người, thêm ${slots} bot`)
  const bots = []
  for (let i = 0; i < slots && !stopping; i++) {
    const bot = { n: i + 1, name: personName(), skill: between(.45, .9), speed: between(.6, 1.4), offset: 0 }
    try {
      const r = await request(`/rooms/${CODE}/join`, { name: bot.name, joinId: randomUUID() })
      Object.assign(bot, { token: r.token, id: r.playerId }); stats.joined++; bots.push(bot)
      log('BOT', bot.name, `vào phòng (#${bot.n}) · biết ${(bot.skill * 100).toFixed(0)}% · tốc độ x${bot.speed.toFixed(2)}`)
      connect(bot, api, request)
    } catch (e) { stats.errors++; log('ERR', `Bot ${bot.n}`, `không vào được: ${e.message}`) }
    await delay(100)
  }
  log('INFO', '', `${bots.length}/${slots} bot đã vào. Chờ chủ phòng bắt đầu…`)
  let phase = 'lobby'
  const summary = () => log('INFO', '', `TỔNG ${phase} · kết nối ${stats.connected}/${bots.length} · thao tác ${stats.actions} · bị từ chối ${stats.rejected} · lỗi ${stats.errors}`)
  const timer = setInterval(summary, 15000)
  const stop = () => {
    if (stopping) return; stopping = true; clearInterval(timer); summary()
    for (const b of bots) b.socket?.disconnect()
    log('INFO', '', `Đã dừng bot. Log đầy đủ: ${LOG_FILE}`); logFile.end(() => process.exit(0))
  }
  process.on('SIGINT', stop)
  while (!stopping) {
    const seen = bots.map(b => b.view?.game?.phase).filter(Boolean)
    const now = seen[0] || 'lobby'
    if (now !== phase) { log('INFO', '', `Phòng chuyển: ${phase} -> ${now}`); phase = now }
    if (seen.length && seen.every(p => p === 'finished')) { await delay(1500); log('INFO', '', 'Ván đã kết thúc.'); return stop() }
    await delay(500)
  }
}

function connect(bot, api, request) {
  const socket = io(`${api}/${SLUG}`, { path: `/${SLUG}-socket`, auth: { code: CODE, token: bot.token }, transports: ['websocket', 'polling'] })
  bot.socket = socket
  socket.on('connect', () => { stats.connected++; log('BOT', bot.name, 'socket kết nối') })
  socket.on('disconnect', reason => { stats.connected--; if (!stopping) log('WARN', bot.name, `socket ngắt: ${reason}`) })
  socket.on('connect_error', e => { stats.errors++; log('ERR', bot.name, `lỗi kết nối realtime: ${e.message}`) })
  const send = async (action, label) => {
    if (stopping) return
    try { await request(`/rooms/${CODE}/action`, action, bot.token); stats.actions++; log('BOT', bot.name, label) }
    catch (e) { if (e.status && e.status < 500) { stats.rejected++; log('WARN', bot.name, `${label} bị từ chối (${e.status}): ${e.message}`) } else { stats.errors++; log('ERR', bot.name, `${label} lỗi: ${e.message}`) } }
  }
  socket.on('party:player', view => {
    bot.offset = view.serverTime - Date.now()
    bot.view = view
    try { strategy(bot, view, send) } catch (e) { stats.errors++; log('ERR', bot.name, `bot lỗi: ${e.stack || e}`) }
  })
}

process.on('unhandledRejection', e => log('ERR', '', `unhandled: ${e?.stack || e}`))
main().catch(e => { log('ERR', '', e.stack || e.message); logFile.end(() => process.exit(1)) })
