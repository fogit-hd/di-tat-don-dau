import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
import type { HostTeam, MtHostView } from './contracts'
import { CHEST_LABEL, CIPHER_HINT, CIPHER_LABEL, chestState, nameList } from './cipher'
import { Campfire, Chest, type ChestState } from './StageArt'

function TeamChest({ team, phase }: { team: HostTeam; phase: string }) {
  const state = chestState(team, phase) as ChestState, r = team.result
  return <li className={`mt-team-chest mt-state-${state}`}><Chest state={state} size={72}/><strong title={team.name}>{team.name}</strong>
    <span className="mt-chest-status">{CHEST_LABEL[state]}{phase === 'reveal' && r?.correct ? ` · +${r.points}` : ''}{phase === 'reveal' && r?.correct && r.seconds !== undefined ? ` · ${r.seconds.toFixed(1)}s` : ''}</span></li>
}

function Leaderboard({ game }: { game: MtHostView }) {
  const teams = [...game.teams].sort((a, b) => a.rank - b.rank)
  return <aside className="mt-board"><h2>Bảng đội</h2><ol>{teams.slice(0, 10).map(t => <li key={t.id} className={t.rank <= 3 ? `mt-top mt-top-${t.rank}` : ''}><b>{t.rank}</b><span title={t.name}>{t.name}<small>{t.opened} rương{t.golden ? ` · ${t.golden} vàng` : ''}</small></span><strong>{t.score}</strong></li>)}</ol>
    {teams.length > 10 && <p className="mt-more">và {teams.length - 10} đội khác</p>}
    {game.waitingCount > 0 && <p className="mt-more">{game.waitingCount} người mới đang chờ xếp đội</p>}</aside>
}

export function MtHostScene({ game, players, seconds, code = '', busy = false, connected = true, onPause, onEnd, feedback }: {
  game: MtHostView; players: PartyPlayer[]; seconds: number; code?: string; busy?: boolean; connected?: boolean; onPause: () => void; onEnd: () => void; feedback?: ReactNode
}) {
  void players
  const cipher = game.cipher ?? 'plain', sent = game.teams.filter(t => t.submitted).length
  const status = game.phase === 'solve' ? `Đã gửi khoá ${sent}/${game.teams.length} đội` : game.phase === 'brief' ? 'Xem vai trên điện thoại' : game.phase === 'reveal' ? 'Mở rương!' : 'Trại hè sắp bắt đầu'
  return <main className={`mt mt-host mt-phase-${game.phase} mt-cipher-${cipher}`}>
    <header className="mt-host-header"><strong>Mật Thư</strong><span>Phòng {code}</span>{game.round > 0 && <span>Mật thư {game.round}/{game.totalRounds} · {CIPHER_LABEL[cipher]}</span>}<b className="mt-clock" role="timer">{game.paused ? 'Đã dừng' : `${seconds}s`}</b></header>
    <div className="mt-feedback">{feedback}</div>
    <div className="mt-host-body"><section className="mt-stage">
      {game.phase === 'countdown' && <section className="mt-center"><Campfire size={150}/><h1>Nhóm lửa trại!</h1><strong className="mt-big">{seconds || 1}</strong><p>Tìm đồng đội: tên đội hiện trên điện thoại của bạn.</p></section>}
      {game.phase === 'brief' && <section className="mt-center mt-brief"><p className="mt-kicker">Mật thư {game.round}/{game.totalRounds}</p><h1>{CIPHER_LABEL[cipher]}</h1><p>{CIPHER_HINT[cipher]}</p><Campfire size={110}/></section>}
      {(game.phase === 'solve' || game.phase === 'reveal') && <>
        {game.phase === 'solve' ? <p className="mt-banner"><b>{CIPHER_LABEL[cipher]}</b> · {CIPHER_HINT[cipher]} Người giữ khoá được xin mảnh dự phòng khi còn 20 giây.</p>
          : <section className="mt-question"><h1>{game.question?.prompt}</h1><div className="mt-host-options">{game.question?.options.map((o, i) => <p key={o.id} className={o.id === game.correctOptionId ? 'mt-correct' : ''}><b>{String.fromCharCode(65 + i)}</b> {o.text}{o.id === game.correctOptionId && <strong> · Đáp án đúng</strong>}</p>)}</div>{game.explanation && <p className="mt-explanation">{game.explanation}</p>}</section>}
        <ul className={`mt-chests ${game.teams.length > 8 ? 'mt-chests-many' : game.teams.length <= 4 ? 'mt-chests-few' : ''}`}>{game.teams.map(t => <TeamChest key={t.id} team={t} phase={game.phase}/>)}</ul>
      </>}
    </section><Leaderboard game={game}/></div>
    {game.paused && <div className="mt-pause" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Đồng hồ đã được giữ lại.</p></div>}
    <footer className="mt-host-footer"><strong>{status}</strong><div><button disabled={busy || !connected} onClick={onPause}>{game.paused ? 'Tiếp tục' : 'Tạm dừng'}</button><button disabled={busy || !connected} onClick={onEnd}>Kết thúc sớm</button></div></footer>
  </main>
}

export function MtHostFinished({ game, players, code, onNewRoom, newRoomDisabled = false, needsLogin = false, feedback }: {
  game: MtHostView; players: PartyPlayer[]; code: string; onNewRoom: () => void; newRoomDisabled?: boolean; needsLogin?: boolean; feedback?: ReactNode
}) {
  const names = new Map(players.map(p => [p.id, p.name])), teams = [...game.teams].sort((a, b) => a.rank - b.rank)
  return <main className="mt mt-host mt-finished"><header><p>Phòng {code} · Sau {game.round} mật thư</p><h1>Đội giải mật thư giỏi nhất</h1>{feedback}</header>
    <div className="mt-podium">{[2, 1, 3].map(rank => { const t = teams.find(t => t.rank === rank); return t && <section key={t.id} className={`mt-place mt-place-${rank}`}><Chest state={rank === 1 ? 'golden' : 'open'} size={rank === 1 ? 120 : 90}/><h2>{t.name}</h2><strong>{t.score} điểm</strong><p>{t.opened}/{game.round} rương · {t.golden} rương vàng</p><p className="mt-members" title={nameList(t.memberIds, names)}>{nameList(t.memberIds, names)}</p><div className="mt-pedestal">Hạng {rank}</div></section> })}</div>
    <ol className="mt-ranking">{teams.slice(3, 11).map(t => <li key={t.id}><b>{t.rank}</b><span title={nameList(t.memberIds, names)}>{t.name}<small>{nameList(t.memberIds, names)}</small></span><strong>{t.score}<small>{t.opened} rương</small></strong></li>)}</ol>
    <div className="mt-finish-actions"><button onClick={onNewRoom} disabled={newRoomDisabled}>Chơi ván mới</button>{needsLogin && <Link to="/mat-thu">Đăng nhập để tạo phòng mới</Link>}<Link to="/games">Chọn trò chơi</Link></div>
  </main>
}
