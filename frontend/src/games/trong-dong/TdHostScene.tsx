import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
import type { TdHostView } from './contracts'
import { audioReady, scheduleTake, unlockAudio } from './audio'
import { countIn, formatPoints, noteTime, percent } from './rhythm'
import { BronzeDrum, NoteRing, PadGlyph, SoulMeter } from './StageArt'
import { useServerNow } from './useServerNow'

function Leaderboard({ game }: { game: TdHostView }) {
  return <aside className="td-board"><h2>Bảng tay trống</h2><ol>{game.leaderboard.map(r => <li key={r.id} className={r.rank <= 3 ? `td-top td-top-${r.rank}` : ''}><b>{r.rank}</b><span title={r.name}>{r.name}<small>{r.perfect} chuẩn · chuỗi {r.best}</small></span><strong>{formatPoints(r.score)}</strong></li>)}</ol>
    {game.playerCount > game.leaderboard.length && <p className="td-more">và {game.playerCount - game.leaderboard.length} tay trống khác</p>}</aside>
}

function Stage({ game, serverOffset }: { game: TdHostView; serverOffset: number }) {
  const p = game.pattern, now = useServerNow(Boolean(p), serverOffset)
  useEffect(() => (p ? scheduleTake(p, serverOffset) : undefined), [p, serverOffset])
  const count = p ? countIn(p, now) : null
  const lastHit = p ? p.notes.reduce((n, note, i) => noteTime(p, note.slot) <= now ? i + 1 : n, 0) : 0
  return <section className={`td-stage-take ${p?.scored ? 'td-scored' : 'td-practice'}`}>
    <div className="td-take-label"><p className="td-kicker">Đoạn {game.section}/{game.totalSections} · {game.bpm} nhịp/phút</p><h1>{p?.scored ? 'Gõ thật!' : 'Nghe nhịp · gõ thử theo'}</h1>
      <p>{p?.scored ? 'Mỗi phách trúng đều tính điểm. Giữ chuỗi để được cộng thêm.' : 'Lượt này không tính điểm: máy sẽ tự lên dây cho điện thoại của bạn.'}</p>
      <p className="td-legend"><PadGlyph pad="t"/> Tùng: mặt trống{game.twoPads && <><PadGlyph pad="c"/> Cắc: tang trống</>}</p></div>
    <div className="td-drum-wrap"><BronzeDrum beat={lastHit} label={`Mặt trống, ${p?.notes.length ?? 0} phách`}>{p && <NoteRing pattern={p} now={now}/>}</BronzeDrum>
      {count && <strong className="td-count" key={count} aria-live="assertive">{count}</strong>}</div>
  </section>
}

export function TdHostScene({ game, players, seconds, code = '', busy = false, connected = true, serverOffset = 0, onPause, onEnd, feedback }: {
  game: TdHostView; players: PartyPlayer[]; seconds: number; code?: string; busy?: boolean; connected?: boolean; serverOffset?: number; onPause: () => void; onEnd: () => void; feedback?: ReactNode
}) {
  void players
  const [, setSound] = useState(0), sound = audioReady()
  const status = game.phase === 'listen' ? 'Nghe nhịp và gõ thử' : game.phase === 'play' ? 'Đang gõ thật' : game.phase === 'grace' ? `Đang chấm: ${game.submitted}/${game.activeCount} gói gõ` : game.phase === 'tally' ? 'Kết quả đoạn trống'
    : game.phase === 'question' ? `Đã trả lời ${game.answered}/${game.activeCount}` : game.phase === 'answer' ? 'Đáp án' : 'Chuẩn bị nổi trống'
  const total = game.counts ? Object.values(game.counts).reduce((a, b) => a + b, 0) : 0
  return <main className={`td td-host td-phase-${game.phase}`}>
    <header className="td-host-header"><strong>Trống Đồng</strong><span>Phòng {code}</span>{game.section > 0 && <span>Đoạn {game.section}/{game.totalSections}</span>}<b className="td-clock" role="timer">{game.paused ? 'Đã dừng' : `${seconds}s`}</b></header>
    <div className="td-feedback">{feedback}</div>
    <div className="td-host-body"><section className="td-stage">
      {game.phase === 'countdown' && <section className="td-center"><BronzeDrum size={260}/><h1>Nổi trống!</h1><strong className="td-big">{seconds || 1}</strong><p>Nghe tiếng trống từ loa và gõ trên điện thoại.</p></section>}
      {(game.phase === 'listen' || game.phase === 'play') && !game.paused && <Stage game={game} serverOffset={serverOffset}/>}
      {game.phase === 'grace' && <section className="td-center"><BronzeDrum size={240}/><h1>Đang chấm điểm…</h1><p>{game.submitted}/{game.activeCount} tay trống đã gửi lượt gõ</p></section>}
      {game.phase === 'tally' && game.resonance && <section className="td-tally"><div className={`td-soul ${game.resonance.bonus ? 'td-soul-on' : ''}`}><p className="td-kicker">Hồn trống cả phòng</p><SoulMeter ratio={game.resonance.ratio} target={game.resonance.target}/><h2>{game.resonance.bonus ? 'Trống vang! Cả phòng +50' : `Chưa vang: cần ${percent(game.resonance.target)} để cả phòng +50`}</h2><p>{game.resonance.bonus ? 'Đoạn sau mục tiêu khó hơn' : 'Đoạn sau mục tiêu dễ hơn'}: {percent(game.soulTarget ?? game.resonance.target)}</p></div>
        <div className="td-section-top"><h2>Tay trống đoạn {game.section}</h2><ol>{game.top?.map((t, i) => <li key={t.id}><b>{i + 1}</b><span title={t.name}>{t.name}<small>{t.perfect} chuẩn · chuỗi {t.maxCombo}{t.boosted ? ' · Trống thần ×1,5' : ''}</small></span><strong>+{formatPoints(t.points)}</strong></li>)}</ol>{!game.top?.length && <p>Chưa ai gửi lượt gõ.</p>}</div></section>}
      {(game.phase === 'question' || game.phase === 'answer') && game.question && <section className="td-question"><p className="td-kicker">Câu hỏi nhanh · đúng thì đoạn sau ×1,5</p><h1>{game.question.prompt}</h1>
        <div className="td-options">{game.question.options.map((o, i) => { const n = game.counts?.[o.id] ?? 0, right = o.id === game.correctOptionId
          return <p key={o.id} className={right ? 'td-correct' : ''}><b>{String.fromCharCode(65 + i)}</b><span>{o.text}{right && <strong> · Đáp án đúng</strong>}</span>{game.phase === 'answer' && <em>{n} người · {total ? percent(n / total) : '0%'}</em>}</p> })}</div>
        {game.phase === 'answer' && game.explanation && <p className="td-explanation">{game.explanation}</p>}</section>}
    </section><Leaderboard game={game}/></div>
    {game.paused && <div className="td-pause" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Khi chơi tiếp, lượt gõ sẽ bắt đầu lại từ nhịp đếm.</p></div>}
    <footer className="td-host-footer"><strong>{status}</strong><div>{!sound && <button onClick={() => { unlockAudio(); window.setTimeout(() => setSound(n => n + 1), 150) }}>Bật tiếng trống</button>}<button disabled={busy || !connected} onClick={onPause}>{game.paused ? 'Tiếp tục' : 'Tạm dừng'}</button><button disabled={busy || !connected} onClick={onEnd}>Kết thúc sớm</button></div></footer>
  </main>
}

export function TdHostFinished({ game, code, onNewRoom, newRoomDisabled = false, needsLogin = false, feedback }: {
  game: TdHostView; players: PartyPlayer[]; code: string; onNewRoom: () => void; newRoomDisabled?: boolean; needsLogin?: boolean; feedback?: ReactNode
}) {
  const rows = game.leaderboard
  return <main className="td td-host td-finished"><header><p>Phòng {code} · Sau {game.section} đoạn trống</p><h1>Tay trống vàng</h1>{feedback}</header>
    <div className="td-podium">{[2, 1, 3].map(rank => { const r = rows.find(r => r.rank === rank); return r && <section key={r.id} className={`td-place td-place-${rank}`}><BronzeDrum size={rank === 1 ? 130 : 96} label={`Trống hạng ${rank}`}/><h2>{r.name}</h2><strong>{formatPoints(r.score)} điểm</strong><p>{r.perfect} phách chuẩn · chuỗi dài nhất {r.best}</p><div className="td-pedestal">Hạng {rank}</div></section> })}</div>
    <ol className="td-ranking">{rows.slice(3, 11).map(r => <li key={r.id}><b>{r.rank}</b><span title={r.name}>{r.name}<small>{r.perfect} chuẩn · chuỗi {r.best}</small></span><strong>{formatPoints(r.score)}</strong></li>)}</ol>
    <div className="td-finish-actions"><button onClick={onNewRoom} disabled={newRoomDisabled}>Chơi ván mới</button>{needsLogin && <Link to="/trong-dong">Đăng nhập để tạo phòng mới</Link>}<Link to="/games">Chọn trò chơi</Link></div>
  </main>
}
