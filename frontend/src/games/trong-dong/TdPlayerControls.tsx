import type { Pad, Pattern, TdPlayerView } from './contracts'
import { formatPoints, HIT_LABEL, noteTime, PAD_LABEL, percent, type Hit } from './rhythm'
import { PadGlyph, SoulMeter } from './StageArt'

export type Feedback = { hit: Hit; combo: number; n: number }

/** Falling notes: each column reaches the hit line on its beat. Shape and column both mark the pad. */
export function Lane({ pattern, now, twoPads, lead = 6 }: { pattern: Pattern; now: number; twoPads: boolean; lead?: number }) {
  const travel = lead * pattern.slotMs
  return <div className={`td-lane ${twoPads ? 'td-lane-two' : ''}`} aria-hidden="true"><div className="td-hitline"/>
    {pattern.notes.map((n, i) => {
      const dt = noteTime(pattern, n.slot) - now
      if (dt > travel || dt < -pattern.slotMs) return null
      return <span key={i} className={`td-note td-note-${n.pad}`} style={{ top: `${82 - dt / travel * 82}%`, left: twoPads ? (n.pad === 't' ? '27%' : '73%') : '50%', opacity: dt < 0 ? 1 + dt / pattern.slotMs : 1 }}/>
    })}</div>
}

export function DrumPads({ twoPads, disabled, onPad }: { twoPads: boolean; disabled: boolean; onPad: (pad: Pad) => void }) {
  const pads: Pad[] = twoPads ? ['t', 'c'] : ['t']
  return <div className={`td-pads ${twoPads ? 'td-pads-two' : ''}`}>{pads.map(pad => <button key={pad} type="button" className={`td-pad td-pad-${pad}`} disabled={disabled}
    onPointerDown={e => { e.preventDefault(); if (!disabled) onPad(pad) }} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); onPad(pad) } }}>
    <PadGlyph pad={pad} size={30}/><span>{PAD_LABEL[pad]}</span><small>{pad === 't' ? 'mặt trống' : 'tang trống'}</small></button>)}</div>
}

export function TakeFeedback({ feedback }: { feedback: Feedback | null }) {
  if (!feedback) return <p className="td-hit td-hit-empty" aria-hidden="true">&nbsp;</p>
  return <p key={feedback.n} className={`td-hit td-hit-${feedback.hit}`} role="status">{HIT_LABEL[feedback.hit]}{feedback.combo >= 2 && <span> · chuỗi {feedback.combo}</span>}</p>
}

export function ResultCard({ game }: { game: TdPlayerView }) {
  const r = game.result
  if (!r) return <section className="td-result"><h2>Bạn chưa gửi lượt gõ đoạn này</h2><p>Đoạn sau gõ theo tiếng trống nhé.</p></section>
  return <section className="td-result"><p className="td-kicker">Đoạn {game.section}</p><strong className="td-points">+{formatPoints(r.points + r.bonus)}</strong>
    <ul className="td-stats"><li><b>{r.perfect}</b>Chuẩn</li><li><b>{r.good}</b>Được</li><li><b>{r.miss}</b>Trượt</li><li><b>{r.maxCombo}</b>Chuỗi</li></ul>
    {r.boosted && <p className="td-boost-note">Trống thần ×1,5 đã cộng vào đoạn này.</p>}
    {r.stray > 0 && <p>Gõ lạc {r.stray} lần (−{Math.min(200, r.stray * 20)} điểm).</p>}
    {game.resonance && <div className="td-soul-mini"><SoulMeter ratio={game.resonance.ratio} target={game.resonance.target} size={170}/><p>{game.resonance.bonus ? 'Trống vang! Cả phòng +50' : `Cả phòng chưa đạt ${percent(game.resonance.target)}`}</p></div>}
  </section>
}

export function QuestionPad({ game, disabled, onAnswer }: { game: TdPlayerView; disabled: boolean; onAnswer: (id: string) => void }) {
  if (!game.question) return null
  return <section className="td-phone-question"><p className="td-kicker">Câu hỏi nhanh · đúng thì đoạn sau ×1,5</p><h1>{game.question.prompt}</h1>
    <div className="td-answers">{game.question.options.map((o, i) => <button key={o.id} type="button" className={game.myAnswer === o.id ? 'td-chosen' : ''} aria-pressed={game.myAnswer === o.id} disabled={disabled || Boolean(game.myAnswer)} onClick={() => onAnswer(o.id)}><b>{String.fromCharCode(65 + i)}</b>{o.text}</button>)}</div>
    {game.myAnswer && <p className="td-sent" role="status">Đã chọn. Chờ đáp án…</p>}</section>
}

export function AnswerCard({ game }: { game: TdPlayerView }) {
  const right = game.myAnswer === game.correctOptionId, answer = game.question?.options.find(o => o.id === game.correctOptionId)?.text
  return <section className={`td-answer-card ${right ? 'td-right' : 'td-wrong'}`} aria-live="polite"><h2>{right ? `Đúng! +${game.answerPoints ?? 0}` : game.myAnswer ? 'Chưa đúng' : 'Bạn chưa trả lời'}</h2>
    {right && <p className="td-boost-note">Trống thần: đoạn sau ×1,5</p>}<p>Đáp án: <strong>{answer}</strong></p>{game.explanation && <p>{game.explanation}</p>}</section>
}

