import { describe, expect, it } from 'vitest'
import engine, { actionSchema, createEngine, type ChiemDatState, type TeamId } from './engine'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'

const questions: QuestionDef[] = Array.from({ length: 10 }, (_, i) => ({
  id: `q${i}`, prompt: `Câu ${i}`, options: [{ id: 'a', text: 'Đúng' }, { id: 'b', text: 'Sai' }],
  correctOptionId: 'a', explanation: 'Giải thích', topic: '', section: '', difficulty: 1, type: '', typeTitle: '',
}))
const host = { kind: 'host' } as const
function fixture(count = 4, bank = questions) {
  const engine = createEngine({ questions: bank, random: () => 0.25 }), state = engine.create(0)
  for (let i = 0; i < count; i++) engine.join(state, { id: `p${i}`, name: `Bạn ${i}` }, 0)
  return { engine, state }
}
type Fixture = ReturnType<typeof fixture>
function start(f: Fixture) { f.engine.act(f.state, host, { type: 'start' }, 0); advance(f) }
function advance(f: Fixture) { f.engine.tick(f.state, f.state.deadline!) }
function answer(f: Fixture, id = 'p0', optionId = 'a') {
  f.engine.act(f.state, { kind: 'player', id }, { type: 'answer', round: f.state.round, optionId }, f.state.deadline! - 100)
}
function plant(f: Fixture, id: string, cellId: string) {
  f.engine.act(f.state, { kind: 'player', id }, { type: 'plant', round: f.state.round, cellId }, f.state.deadline! - 100)
}
function view(f: Fixture, id = 'p0') { return f.engine.playerView(f.state, id, 0) }
function cell(s: ChiemDatState, id: string) { return s.cells.find(c => c.id === id)! }
function status(fn: () => void, code = 409) { expect(fn).toThrow(expect.objectContaining({ status: code })) }
function prepared(count = 8, owners: Record<string, TeamId> = {}) {
  const f = fixture(count); start(f)
  for (const [id, owner] of Object.entries(owners)) cell(f.state, id).owner = owner
  // Leave one answer pending so fixtures can inspect and change plants.
  for (let i = 0; i < count - 1; i++) answer(f, `p${i}`)
  advance(f)
  return f
}

describe('Chiếm Đất engine', () => {
  it('has the requested identity and strict action schemas', () => {
    expect(engine).toMatchObject({ slug: 'chiem-dat', codePrefix: 'C', minPlayers: 4, maxPlayers: 50 })
    expect(actionSchema.safeParse({ type: 'start', score: 1 }).success).toBe(false)
    expect(actionSchema.safeParse({ type: 'plant', round: 0, cellId: '0,0' }).success).toBe(false)
  })
  it('requires four players, eight distinct eligible questions and host authority', () => {
    const f = fixture(3); status(() => f.engine.act(f.state, host, { type: 'start' }, 0))
    status(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'start' }, 0), 403)
    const g = fixture(4, questions.slice(0, 7)); status(() => g.engine.act(g.state, host, { type: 'start' }, 0))
  })
  it('builds 37 cells, six markets, a temple and symmetric home neighbourhoods', () => {
    const f = fixture(8); start(f)
    expect(f.state.cells).toHaveLength(37)
    expect(f.state.cells.filter(c => c.value === 2)).toHaveLength(6)
    expect(cell(f.state, '0,0')).toMatchObject({ kind: 'temple', value: 3 })
    const homes = f.state.cells.filter(c => c.kind === 'home')
    expect(homes.map(c => c.id)).toEqual(expect.arrayContaining(['-3,0', '0,-3', '3,0', '0,3']))
    const totals = homes.map(h => f.state.cells.filter(c => Math.max(Math.abs(c.q-h.q), Math.abs(c.r-h.r), Math.abs(c.q+c.r-h.q-h.r)) <= 2).reduce((n,c) => n+c.value,0))
    expect(new Set(totals).size).toBe(1)
  })
  it('uses two opposite homes and assigns teams in join order for four to seven', () => {
    for (const n of [4, 7]) {
      const f = fixture(n); start(f)
      expect(f.state.teams).toEqual(['lua', 'song'])
      expect(f.state.players.map(p => p.team)).toEqual(Array.from({length:n},(_,i)=>i%2?'song':'lua'))
      expect(cell(f.state, '-3,0').owner).toBe('lua'); expect(cell(f.state, '3,0').owner).toBe('song')
    }
  })
  it('uses four teams at eight players in the specified order', () => {
    const f = fixture(8); start(f)
    expect(f.state.players.map(p=>p.team)).toEqual(['lua','sen','tre','song','lua','sen','tre','song'])
  })
  it('assigns late joiners to the smallest team and defers activity until next question', () => {
    const f = fixture(9); start(f); f.engine.join(f.state, {id:'late',name:'Trễ'},4000)
    expect(view(f,'late')).toMatchObject({ team: {id:'sen'}, active:false, hasFlag:false })
    status(()=>answer(f,'late')); advance(f); advance(f); advance(f)
    expect(view(f,'late').active).toBe(true)
  })
  it('allows countdown joiners to answer and makes duplicate joins idempotent', () => {
    const f = fixture(); f.engine.act(f.state,host,{type:'start'},0)
    f.engine.join(f.state,{id:'late',name:'Trễ'},1000); f.engine.join(f.state,{id:'late',name:'Trễ'},1000)
    expect(f.state.players).toHaveLength(5); advance(f); answer(f,'late'); expect(view(f,'late').myAnswer).toBe('a')
  })
  it('allows one answer only and rejects invalid options and stale rounds', () => {
    const f=fixture(); start(f); answer(f)
    status(()=>answer(f,'p0','b')); status(()=>answer(f,'p1','missing'),422)
    status(()=>f.engine.act(f.state,{kind:'player',id:'p1'},{type:'answer',round:2,optionId:'a'},4000))
    status(()=>f.engine.act(f.state,host,{type:'answer',round:1,optionId:'a'},4000),403)
    status(()=>f.engine.playerView(f.state,'unknown',0),403)
  })
  it('awards flags and correct points only after question closes', () => {
    const f=fixture(); start(f); answer(f); answer(f,'p1','b')
    expect(view(f).hasFlag).toBe(false); expect(view(f).score).toBe(0); advance(f)
    expect(view(f)).toMatchObject({hasFlag:true,score:100}); expect(view(f,'p1').hasFlag).toBe(false)
    status(()=>plant(f,'p1','2,0'))
  })
  it('permits border fortification, adjacent neutral and enemy cells but no homes', () => {
    const f=prepared(8, {'-2,0':'lua','-1,0':'sen'})
    const targets=view(f).targets!
    expect(targets).toEqual(expect.arrayContaining(['-2,0','-2,1','-1,0']))
    for(const c of f.state.cells.filter(c=>c.kind==='home')) expect(targets).not.toContain(c.id)
    status(()=>plant(f,'p0','3,0')); status(()=>plant(f,'p0','0,3')); status(()=>plant(f,'p0','missing'))
  })
  it('excludes interior owned cells and freezes targets at plant opening', () => {
    const f=fixture(8); start(f)
    for(const id of ['0,0','1,0','1,-1','0,-1','-1,0','-1,1','0,1']) cell(f.state,id).owner='lua'
    answer(f); advance(f); expect(view(f).targets).not.toContain('0,0'); status(() => plant(f, 'p0', '0,0'))
    const before=[...view(f).targets!]; cell(f.state,'2,0').owner='lua'
    expect(view(f).targets).toEqual(before)
  })
  it('lets a flag holder change their plant before the last flag is planted', () => {
    const f=prepared(); plant(f,'p0','-2,0'); plant(f,'p0','-2,-1')
    expect(view(f).myPlant).toBe('-2,-1')
    expect(view(f).teamPressure).toEqual([{cellId:'-2,-1',flags:1}])
  })
  it('claims neutral land and gives each contributing flag 50 points', () => {
    const f=prepared(); plant(f,'p0','-2,0'); advance(f)
    expect(cell(f.state,'-2,0').owner).toBe('lua')
    expect(view(f)).toMatchObject({lastResult:{correct:true,flagHelped:true,gained:150},score:150})
    expect(f.engine.hostView(f.state,0).events).toContainEqual({cellId:'-2,0',from:null,to:'lua',kind:'claim'})
  })
  it('keeps a neutral cell neutral when strongest teams tie', () => {
    const f=prepared(8, {'-1,0':'lua','1,0':'sen'})
    plant(f,'p0','0,0'); plant(f,'p1','0,0'); advance(f)
    expect(cell(f.state,'0,0').owner).toBeNull(); expect(view(f).lastResult?.flagHelped).toBe(false)
  })
  it('requires attack strength greater than defence to capture', () => {
    const f=prepared(8, {'-2,0':'sen'})
    plant(f,'p0','-2,0'); advance(f); expect(cell(f.state,'-2,0').owner).toBe('sen')
    const g=prepared(8, {'-2,0':'sen'}); plant(g,'p0','-2,0'); plant(g,'p4','-2,0'); advance(g)
    expect(cell(g.state,'-2,0').owner).toBe('lua')
    expect(g.engine.hostView(g.state,0).events).toContainEqual({cellId:'-2,0',from:'sen',to:'lua',kind:'capture'})
  })
  it('awards fortified hold points only when attacked', () => {
    const f=prepared(8, {'-2,0':'sen','-2,1':'sen'})
    plant(f,'p1','-2,0'); plant(f,'p0','-2,0'); plant(f,'p5','-2,1'); advance(f)
    expect(view(f,'p1').lastResult).toMatchObject({flagHelped:true,gained:150})
    expect(view(f,'p5').lastResult?.flagHelped).toBe(false)
    expect(f.engine.hostView(f.state,0).events).toContainEqual({cellId:'-2,0',team:'sen',kind:'hold'})
  })
  it('keeps the owner when top attackers tie above defence', () => {
    const f=prepared(12, {'0,0':'song','-1,0':'lua','0,-1':'sen'})
    for(const id of ['p0','p4']) plant(f,id,'0,0')
    for(const id of ['p1','p5']) plant(f,id,'0,0')
    advance(f); expect(cell(f.state,'0,0').owner).toBe('song')
  })
  it('resolves attacks simultaneously using the snapshot', () => {
    const f=prepared(12, {'-2,0':'sen','-1,0':'lua'})
    plant(f,'p0','-2,0'); plant(f,'p4','-2,0'); plant(f,'p1','-1,0'); plant(f,'p5','-1,0'); advance(f)
    expect(cell(f.state,'-2,0').owner).toBe('lua'); expect(cell(f.state,'-1,0').owner).toBe('sen')
  })
  it('adds a reserve for smaller successful teams and breaks destination ties by cell id', () => {
    const f=prepared(9, {'0,-2':'lua','1,-3':'lua'})
    plant(f,'p1','0,-2'); plant(f,'p5','1,-3'); advance(f)
    expect(cell(f.state,'0,-2').owner).toBe('sen'); expect(cell(f.state,'1,-3').owner).toBe('lua')
  })
  it('does not use a reserve when nobody planted or answered correctly', () => {
    const f=prepared(9); const before=f.state.cells.map(c=>c.owner); advance(f)
    expect(f.state.cells.map(c=>c.owner)).toEqual(before)
  })
  it('closes question and plant early when all eligible players submit', () => {
    const f=fixture(); start(f)
    for(let i=0;i<4;i++) answer(f,`p${i}`)
    expect(f.state.phase).toBe('plant')
    for(let i=0;i<4;i++) plant(f,`p${i}`,i%2?'2,0':'-2,0')
    expect(f.state.phase).toBe('resolve')
  })
  it('skips the empty plant phase when no flags exist', () => {
    const f=fixture(); start(f); for(let i=0;i<4;i++) answer(f,`p${i}`,'b')
    expect(f.state.phase).toBe('resolve')
  })
  it('finishes after the full resolve display when a team owns 23 cells', () => {
    const f=fixture(8); start(f)
    for(const c of f.state.cells.filter(c=>c.kind!=='home').slice(0,22)) c.owner='lua'
    answer(f); advance(f); advance(f); expect(f.state.phase).toBe('resolve'); advance(f)
    expect(f.state.phase).toBe('finished')
  })
  it('scores home connected regions but excludes disconnected regions from the bonus', () => {
    const f=fixture(); start(f); cell(f.state,'-2,0').owner='lua'; cell(f.state,'0,0').owner='lua'
    f.engine.act(f.state,host,{type:'end'},4000)
    const team=f.engine.hostView(f.state,0).teamRanking!.find(t=>t.id==='lua')!
    expect(team).toMatchObject({cellCount:3,score:8})
  })
  it('awards the winner bonus once and rejects joining or ending after finish', () => {
    const f=fixture(); start(f); f.engine.act(f.state,host,{type:'end'},4000)
    expect(view(f).score).toBe(200); expect(view(f,'p2').score).toBe(200)
    expect(f.engine.tick(f.state,999999)).toBe(false); expect(view(f).score).toBe(200)
    status(()=>f.engine.act(f.state,host,{type:'end'},5000)); status(()=>f.engine.join(f.state,{id:'late',name:'Trễ'},5000))
  })
  it.each(['countdown','question','plant','resolve'] as const)('pauses and resumes %s with exact remaining time', phase => {
    const f=fixture(); f.engine.act(f.state,host,{type:'start'},0)
    if(phase!=='countdown') {advance(f); answer(f)}
    while(f.state.phase!==phase) advance(f)
    const at=f.state.deadline!-1000; f.engine.act(f.state,host,{type:'pause'},at)
    expect(f.engine.tick(f.state,999999)).toBe(false)
    expect(f.engine.hostView(f.state,0)).toMatchObject({deadline:null,paused:true,remainingMs:1000})
    status(()=>answer(f)); f.engine.act(f.state,host,{type:'resume'},999999); expect(f.state.deadline).toBe(1000999)
  })
  it('hides correctness and correct-dependent scores during question and interrupted finish', () => {
    const f=fixture(); start(f); answer(f)
    for(const v of [view(f),f.engine.hostView(f.state,0)]) {
      expect(v).not.toHaveProperty('correctOptionId'); expect(v).not.toHaveProperty('explanation'); expect(v).not.toHaveProperty('lastResult')
      expect(v.question?.options).toEqual(questions[0].options)
    }
    f.engine.act(f.state,host,{type:'end'},4000); expect(view(f)).not.toHaveProperty('correctOptionId')
  })
  it('keeps every team plan off the public host screen until planting closes', () => {
    const f=prepared(); plant(f,'p0','-2,0'); plant(f,'p1','0,-2')
    const host=f.engine.hostView(f.state,0)
    expect(host).not.toHaveProperty('pressure'); expect(host).not.toHaveProperty('strengths')
    expect(host.plantedCount).toBe(2)
    expect(view(f).teamPressure).toEqual([{cellId:'-2,0',flags:1}]); expect(view(f)).not.toHaveProperty('pressure')
  })
  it('filters templates, invalid correct options, short options and duplicate ids', () => {
    const bad=[{...questions[0],id:'x',prompt:'{{x}}'}, {...questions[0],id:'y',options:[{id:'a',text:'{{x}}'},{id:'b',text:'b'}]}, {...questions[0],id:'z',correctOptionId:'missing'}, {...questions[0],id:'w',options:[]}]
    const f=fixture(4,[...bad,...questions.slice(0,8),questions[0]]); start(f)
    expect(new Set(f.state.rounds.map(q=>q.id)).size).toBe(8); expect(f.state.rounds.every(q=>q.id.startsWith('q'))).toBe(true)
  })
  it('runs eight rounds on absolute deadlines and catches up without duplicate awards', () => {
    const f=fixture(); f.engine.act(f.state,host,{type:'start'},0)
    expect(f.engine.tick(f.state,2999)).toBe(false); advance(f); expect(f.state.deadline).toBe(18000)
    answer(f); advance(f); expect(f.state.deadline).toBe(33000); advance(f); expect(f.state.deadline).toBe(41000)
    f.engine.tick(f.state,999999); expect(f.state).toMatchObject({phase:'finished',round:8,deadline:null})
    const scores=f.state.players.map(p=>p.score); f.engine.tick(f.state,9999999); expect(f.state.players.map(p=>p.score)).toEqual(scores)
  })
  it('can select eight unique questions from the real bank', () => {
    const f=fixture(4,QUESTIONS); start(f); expect(f.state.rounds).toHaveLength(8); expect(new Set(f.state.rounds.map(q=>q.id)).size).toBe(8)
  })
  it('ranks equal team scores by cell count, then total correct answers', () => {
    const f = fixture(8); start(f)
    cell(f.state, '0,0').owner = 'lua'
    cell(f.state, '1,-3').owner = 'sen'; cell(f.state, '3,-3').owner = 'sen'
    f.engine.act(f.state, host, {type:'end'}, 4000)
    const ranked = f.engine.hostView(f.state, 0).teamRanking!
    expect(ranked.slice(0,2).map(t => ({id:t.id, score:t.score, cells:t.cellCount}))).toEqual([
      {id:'sen', score:5, cells:3}, {id:'lua', score:5, cells:2},
    ])
    const g = fixture(); start(g); answer(g, 'p1'); advance(g); advance(g)
    g.engine.act(g.state, host, {type:'end'}, g.state.deadline! - 1)
    expect(g.engine.hostView(g.state, 0).teamRanking![0].id).toBe('song')
    expect(view(g, 'p1').score).toBe(300)
  })
  it('ranks equal individual scores by correct answers, then join order', () => {
    const f = fixture(); start(f)
    f.state.players[0].score = 150; f.state.players[0].correct = 0
    f.state.players[2].score = 150; f.state.players[2].correct = 1
    f.engine.act(f.state, host, {type:'end'}, 4000)
    expect(f.engine.hostView(f.state,0).playerRanking!.map(p => p.id)).toEqual(['p2','p0','p1','p3'])
  })
  it('does not give a reserve to a smaller team without a correct answer', () => {
    const f = fixture(9); start(f); answer(f, 'p0'); answer(f, 'p1', 'b'); advance(f)
    expect(f.state.reserves).toEqual([])
  })
  it('clears flags, plants, results and answers at the next question', () => {
    const f = prepared(); plant(f, 'p0', '-2,0'); advance(f); advance(f)
    expect(view(f)).toMatchObject({phase:'question',round:2,hasFlag:false,active:true})
    expect(view(f)).not.toHaveProperty('myPlant'); expect(view(f)).not.toHaveProperty('myAnswer')
    expect(view(f)).not.toHaveProperty('lastResult'); expect(view(f)).not.toHaveProperty('events')
  })
  it('rejects player host controls, stale plants and room overflow', () => {
    const f = prepared()
    status(() => f.engine.act(f.state,{kind:'player',id:'p0'},{type:'end'},f.state.deadline!-1),403)
    status(() => f.engine.act(f.state,{kind:'player',id:'p0'},{type:'plant',round:2,cellId:'-2,0'},f.state.deadline!-1))
    const g = fixture(50)
    status(() => g.engine.join(g.state,{id:'overflow',name:'Đông'},0))
  })
})
