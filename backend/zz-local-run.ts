// TEMPORARY local playtest harness (not part of the app; delete after use).
// Starts the Duck Race API on :4608, creates one quiz-v4 room without Google sign-in,
// joins 48 bot players over HTTP and lets them play. Start the match with: POST /zz/start
import { createServer } from 'node:http'
import { writeFileSync } from 'node:fs'
import express from 'express'
import { createDuckGame } from './src/games/duck-race/server'
import * as experience from './src/games/duck-race/experience/engine'
import { MAIN_QUESTIONS, BONUS_QUESTIONS } from './src/games/duck-race/experience/questions'

const PORT = 4608, BOTS = Number(process.env.BOTS || 48), API = `http://127.0.0.1:${PORT}/api/duck-race`
const app = express(), http = createServer(app), duck = createDuckGame(http)
const room = experience.createExperience(); duck.rooms.set(room.code, room)
app.post('/zz/start', async (_req, res) => { res.json(await post(`/rooms/${room.code}/action`, { type: 'start' }, room.hostToken)) })
app.use(duck.app)
const answers = new Map([...MAIN_QUESTIONS, ...BONUS_QUESTIONS].map(q => [q.id, q.correctOptionId]))
const NAMES = ['An','Bình','Chi','Dũng','Hà','Khoa','Lan','Minh','Ngọc','Huy','Linh','Phúc','Quân','Sơn','Thảo','Uyên','Vy','Yến']
const COLORS = ['green','purple','yellow','aqua','blue','red','tan','orange']
async function post(path: string, body: unknown, token?: string) {
  const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { 'x-duck-token': token } : {}) }, body: JSON.stringify(body) })
  return r.json()
}
async function get(path: string, token: string) { return (await fetch(API + path, { headers: { 'x-duck-token': token } })).json() }
type Bot = { token: string; acc: number; busy: boolean }
const bots: Bot[] = []
async function play(b: Bot) {
  if (b.busy) return; b.busy = true
  try {
    const s = await get(`/rooms/${room.code}`, b.token); const q = s.experience?.quiz
    if (s.phase !== 'racing' || !q) return
    const act = (body: Record<string, unknown>) => post(`/rooms/${room.code}/action`, body, b.token)
    if (q.phase === 'ready') await act({ type: 'question' })
    else if (q.phase === 'question' && s.question && Math.random() < .35) {
      const correct = answers.get(s.question.id.split(':')[0])!, opts = s.question.options.map((o: { id: string }) => o.id)
      await act({ type: 'answer', questionId: s.question.id, choice: Math.random() < b.acc ? correct : opts.find((o: string) => o !== correct) })
    } else if (q.phase === 'choice') {
      const c = s.experience.choices, mine = s.experience.myContributions ?? 0
      const pick = mine < 2 && c?.help?.available ? 'help' : c?.request?.available && Math.random() < .5 ? 'request' : 'self'
      await act({ type: 'choice', choice: pick })
    } else if (q.phase === 'target') {
      const t = (s.experience.candidates || []).find((x: { blocked?: string }) => !x.blocked)
      await act(t ? { type: 'target', targetId: t.id } : { type: 'choice', choice: 'self' })
    }
  } catch { /* keep playing */ } finally { b.busy = false }
}
void duck.start().then(() => http.listen(PORT, '0.0.0.0', async () => {
  for (let i = 0; i < BOTS; i++) {
    const r = await post(`/rooms/${room.code}/join`, { name: `${NAMES[i % NAMES.length]} ${Math.floor(i / NAMES.length) + 1}`, color: COLORS[i % COLORS.length], model: 'duckee' })
    bots.push({ token: r.token, acc: .5 + Math.random() * .4, busy: false })
  }
  writeFileSync('zz-local-run.json', JSON.stringify({ code: room.code, hostToken: room.hostToken }))
  console.log(`READY code=${room.code} host=${room.hostToken} bots=${bots.length}`)
  setInterval(() => { for (const b of bots) void play(b) }, 700)
}))
