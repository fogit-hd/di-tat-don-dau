import { describe, expect, it } from 'vitest'
import engine, { actionSchema, BACKUP_AFTER_REMAINING_MS, BRIEF_MS, cipherFor, createEngine, GOLDEN_BONUS, reverseWords, shares, SOLVE_MS, teamSizes } from './engine'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'

const questions: QuestionDef[] = Array.from({ length: 10 }, (_, i) => ({
  id: `q${i}`, topic: 'cmcn1', section: '', difficulty: 1, type: 'mc', typeTitle: '',
  prompt: `Câu hỏi ${i}`, options: [{ id: 'a', text: 'Công nghiệp nhẹ trước' }, { id: 'b', text: 'Sai một' }, { id: 'c', text: 'Sai hai' }, { id: 'd', text: 'Sai ba' }],
  correctOptionId: 'a', explanation: 'Giải thích',
}))
const host = { kind: 'host' } as const
function fixture(n = 4, bank = questions) {
  const e = createEngine({ questions: bank, random: () => 0.42 }), state = e.create(0)
  for (let i = 0; i < n; i++) e.join(state, { id: `p${i}`, name: `Bạn ${i}` }, 0)
  return { e, state }
}
type F = ReturnType<typeof fixture>
const advance = (f: F) => f.e.tick(f.state, f.state.deadline!)
function toSolve(f: F) { f.e.act(f.state, host, { type: 'start' }, 0); advance(f); advance(f); expect(f.state.phase).toBe('solve') }
const pv = (f: F, id: string) => f.e.playerView(f.state, id, f.state.deadline! - SOLVE_MS + 1000) as any
const hv = (f: F) => f.e.hostView(f.state, 0) as any
const team = (f: F, i = 0) => f.state.teams[i]
const keyholder = (f: F, i = 0) => team(f, i).puzzle!.keyholderId
function correct(f: F, i = 0) { const p = team(f, i).puzzle!, sym = p.symbolOf['a']; return cipherFor(f.state.round) === 'swapped' ? p.colorOf[sym] : sym }
function unlock(f: F, i = 0, key: string = correct(f, i), now = f.state.deadline! - SOLVE_MS + 4000) { f.e.act(f.state, { kind: 'player', id: keyholder(f, i) }, { type: 'unlock', round: f.state.round, key }, now) }
function status(fn: () => void, code = 409) { expect(fn).toThrow(expect.objectContaining({ status: code })) }

describe('Mật Thư helpers', () => {
  it.each([[3, [3]], [4, [4]], [5, [5]], [6, [3, 3]], [7, [4, 3]], [8, [4, 4]], [9, [5, 4]], [10, [4, 3, 3]], [13, [5, 4, 4]], [50, Array(13).fill(0)]])('splits %s players into teams of 3–5', (n, expected) => {
    const sizes = teamSizes(n)
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(n)
    for (const s of sizes) { expect(s).toBeGreaterThanOrEqual(3); expect(s).toBeLessThanOrEqual(5) }
    if ((expected as number[]).every(x => x > 0)) expect(sizes).toEqual(expected)
    else expect(sizes).toHaveLength((expected as number[]).length)
  })
  it('reverses word order, shares options and escalates ciphers', () => {
    expect(reverseWords('công nghiệp hóa  hiện đại')).toBe('đại hiện hóa nghiệp công')
    expect(shares(2)).toEqual([2, 2]); expect(shares(3)).toEqual([2, 1, 1]); expect(shares(4)).toEqual([1, 1, 1, 1])
    expect([1, 3, 4, 6, 7, 8].map(cipherFor)).toEqual(['plain', 'plain', 'reversed', 'reversed', 'swapped', 'swapped'])
  })
})

describe('Mật Thư engine', () => {
  it('defines identity and strict schemas', () => {
    expect(engine).toMatchObject({ slug: 'mat-thu', codePrefix: 'M', title: 'Mật Thư', minPlayers: 3, maxPlayers: 50 })
    for (const a of [{ type: 'start', x: 1 }, { type: 'unlock', round: 1, key: 'sun', correct: true }, { type: 'backup', round: 1, all: true }]) expect(actionSchema.safeParse(a).success).toBe(false)
  })
  it('needs three players and eight four-option questions', () => {
    status(() => { const f = fixture(2); f.e.act(f.state, host, { type: 'start' }, 0) })
    status(() => { const f = fixture(3, questions.slice(0, 7)); f.e.act(f.state, host, { type: 'start' }, 0) })
    const three = questions.map(q => ({ ...q, options: q.options.slice(0, 3) }))
    status(() => { const f = fixture(3, three); f.e.act(f.state, host, { type: 'start' }, 0) })
  })
  it('forms teams on start and runs eight rounds with exact deadlines', () => {
    const f = fixture(10); f.e.act(f.state, host, { type: 'start' }, 0)
    expect(f.state.teams.map(t => t.memberIds.length)).toEqual([4, 3, 3])
    expect(new Set(f.state.teams.flatMap(t => t.memberIds)).size).toBe(10)
    advance(f); expect(f.state).toMatchObject({ phase: 'brief', round: 1, deadline: 3000 + BRIEF_MS })
    advance(f); expect(f.state).toMatchObject({ phase: 'solve', deadline: 6000 + SOLVE_MS })
    f.e.tick(f.state, 10_000_000); expect(f.state).toMatchObject({ phase: 'finished', round: 8, deadline: null })
  })
  it('splits the secret: reader sees only the prompt, holders only their fragments, keyholder only keys', () => {
    const f = fixture(4); toSolve(f)
    const p = team(f).puzzle!, reader = pv(f, p.readerId), holders = team(f).memberIds.filter(id => id !== p.readerId)
    expect(reader).toMatchObject({ role: 'reader', prompt: f.state.current!.prompt }); expect(reader.fragments).toBeUndefined(); expect(reader.keys).toBeUndefined()
    const all = holders.flatMap(id => pv(f, id).fragments)
    expect(all).toHaveLength(4); expect(new Set(all.map((x: any) => x.symbol)).size).toBe(4)
    for (const id of holders) { const v = pv(f, id); expect(v.prompt).toBeUndefined(); expect(v.correctOptionId).toBeUndefined(); expect(JSON.stringify(v)).not.toContain('correctKey') }
    expect(holders.map(id => pv(f, id).fragments.length).sort()).toEqual([1, 1, 2])
    const kh = pv(f, keyholder(f)); expect(kh.isKeyholder).toBe(true); expect(kh.keys).toHaveLength(4); expect(kh.backupAvailable).toBe(false)
    expect(pv(f, p.readerId).roles).toHaveLength(4); expect(pv(f, p.readerId).roles[0].name).toMatch(/^Bạn /); expect(pv(f, p.readerId).team.memberNames).toHaveLength(4)
  })
  it('hides fragments during brief and on the public host screen', () => {
    const f = fixture(4); f.e.act(f.state, host, { type: 'start' }, 0); advance(f)
    const v = f.e.playerView(f.state, 'p0', 3000) as any
    expect(v.role).toBeDefined(); expect(v.prompt).toBeUndefined(); expect(v.fragments).toBeUndefined()
    advance(f); const h = JSON.stringify(hv(f))
    expect(h).not.toContain('Câu hỏi'); expect(h).not.toContain('Công nghiệp'); expect(h).not.toContain('correct')
  })
  it('scores a fast correct unlock with the golden bonus and reveals early when all teams submit', () => {
    const f = fixture(8); toSolve(f)
    unlock(f, 0); expect(f.state.phase).toBe('solve'); expect(hv(f).teams[0]).toMatchObject({ submitted: true }); expect(hv(f).teams[0].result).toBeUndefined()
    unlock(f, 1, correct(f, 1), f.state.deadline! - SOLVE_MS + 8000)
    expect(f.state.phase).toBe('reveal')
    const [a, b] = hv(f).teams
    expect(a.result).toMatchObject({ correct: true, golden: true, points: 100 + Math.floor(50 * 36000 / SOLVE_MS) + GOLDEN_BONUS, seconds: 4 })
    expect(b.result).toMatchObject({ correct: true, golden: false, points: 100 + Math.floor(50 * 32000 / SOLVE_MS) })
    expect(team(f, 0)).toMatchObject({ opened: 1, golden: 1 })
  })
  it('gives zero for a wrong key, locks the team and refuses non-keyholders', () => {
    const f = fixture(4); toSolve(f)
    const wrong = team(f).puzzle!.keys.find(k => k !== correct(f))!
    const other = team(f).memberIds.find(id => id !== keyholder(f))!
    status(() => f.e.act(f.state, { kind: 'player', id: other }, { type: 'unlock', round: 1, key: wrong }, 7000), 403)
    status(() => f.e.act(f.state, { kind: 'player', id: keyholder(f) }, { type: 'unlock', round: 1, key: 'nope' }, 7000), 422)
    status(() => f.e.act(f.state, { kind: 'player', id: keyholder(f) }, { type: 'unlock', round: 2, key: wrong }, 7000))
    unlock(f, 0, wrong); expect(f.state.phase).toBe('reveal')
    expect(hv(f).teams[0].result).toMatchObject({ correct: false, points: 0 }); expect(team(f).score).toBe(0)
    expect(pv(f, keyholder(f))).toMatchObject({ result: { correct: false, key: wrong }, correctKey: correct(f), correctOptionId: 'a' })
  })
  it('opens the backup at 20 seconds left, shows all options to the keyholder and halves the score', () => {
    const f = fixture(4); toSolve(f)
    const early = f.state.deadline! - BACKUP_AFTER_REMAINING_MS - 1
    status(() => f.e.act(f.state, { kind: 'player', id: keyholder(f) }, { type: 'backup', round: 1 }, early))
    const late = f.state.deadline! - BACKUP_AFTER_REMAINING_MS
    expect((f.e.playerView(f.state, keyholder(f), late) as any).backupAvailable).toBe(true)
    f.e.act(f.state, { kind: 'player', id: keyholder(f) }, { type: 'backup', round: 1 }, late)
    const v = f.e.playerView(f.state, keyholder(f), late) as any
    expect(v.backupOptions).toHaveLength(4); expect(v.backupOptions.find((o: any) => o.key === correct(f)).text).toBe('Công nghiệp nhẹ trước')
    expect(hv(f).teams[0].backup).toBe(true)
    unlock(f, 0, correct(f), late)
    expect(team(f).score).toBe(Math.floor((100 + Math.floor(50 * BACKUP_AFTER_REMAINING_MS / SOLVE_MS) + GOLDEN_BONUS) / 2))
  })
  it('reverses fragment words in rounds 4–6 and swaps keys to colours with a reader map in rounds 7–8', () => {
    const f = fixture(4); f.e.act(f.state, host, { type: 'start' }, 0)
    while (f.state.round < 4 || f.state.phase !== 'solve') advance(f)
    const holderWithA = team(f).puzzle!.holders.find(h => h.optionIds.includes('a'))!.id
    expect(pv(f, holderWithA).fragments.map((x: any) => x.text)).toContain('trước nhẹ nghiệp Công')
    while (f.state.round < 7 || f.state.phase !== 'solve') advance(f)
    const p = team(f).puzzle!
    expect(p.keys.sort()).toEqual(['green', 'purple', 'red', 'yellow'])
    expect(pv(f, p.readerId).colorMap).toHaveLength(4); expect(pv(f, keyholder(f)).colorMap).toBeUndefined()
    unlock(f, 0, correct(f)); expect(team(f).opened).toBe(1)
  })
  it('rotates reader and keyholder each round', () => {
    const f = fixture(4); f.e.act(f.state, host, { type: 'start' }, 0)
    const readers = new Set<string>(), keyholders = new Set<string>()
    for (let r = 1; r <= 4; r++) { while (f.state.round < r || f.state.phase !== 'solve') advance(f); readers.add(team(f).puzzle!.readerId); keyholders.add(keyholder(f)) }
    expect(readers.size).toBe(4); expect(keyholders.size).toBe(4)
  })
  it('seats late joiners at the next brief: smallest open team first, new team at three waiting', () => {
    const f = fixture(10); toSolve(f)
    f.e.join(f.state, { id: 'late1', name: 'Muộn' }, 7000)
    expect(pv(f, 'late1')).toMatchObject({ active: false }); expect(hv(f).waitingCount).toBe(1)
    while (f.state.round < 2) advance(f)
    expect(f.state.teams.find(t => t.memberIds.includes('late1'))!.memberIds.length).toBe(4)
    const g = fixture(15); toSolve(g)
    expect(g.state.teams.every(t => t.memberIds.length >= 3)).toBe(true)
    for (const t of g.state.teams) while (t.memberIds.length < 5) t.memberIds.push(`fill-${t.id}-${t.memberIds.length}`)
    for (const id of ['x1', 'x2', 'x3']) g.e.join(g.state, { id, name: id }, 7000)
    while (g.state.round < 2) advance(g)
    const added = g.state.teams.find(t => t.memberIds.includes('x1'))!
    expect(added.memberIds).toEqual(['x1', 'x2', 'x3']); expect(added.puzzle).toBeDefined()
  })
  it('pauses and resumes the solve clock, then ranks by score, chests and time', () => {
    const f = fixture(8); toSolve(f)
    const d = f.state.deadline!; f.e.act(f.state, host, { type: 'pause' }, 10000)
    expect(f.e.tick(f.state, d + 99999)).toBe(false)
    f.e.act(f.state, host, { type: 'resume' }, 15000); expect(f.state.deadline).toBe(d + 5000)
    unlock(f, 1, correct(f, 1), 20000); advance(f)
    f.e.act(f.state, host, { type: 'end' }, f.state.deadline! - 1)
    expect(hv(f).ranking[0].id).toBe(team(f, 1).id)
    status(() => f.e.join(f.state, { id: 'z', name: 'z' }, 0))
  })
  it('selects eight distinct real questions', () => {
    const f = fixture(3, QUESTIONS); f.e.act(f.state, host, { type: 'start' }, 0)
    expect(new Set(f.state.rounds.map(q => q.id)).size).toBe(8)
  })
})
