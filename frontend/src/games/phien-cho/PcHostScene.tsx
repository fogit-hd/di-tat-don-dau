import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
import type { PcHostView } from './contracts'
import { formatCoins, nameOf, signedCoins } from './market'
import { BidMeter, Coin, CoinRain, CoinStack, LotCard, Roof } from './StageArt'

const PHASE_LABEL: Record<string, string> = { countdown: 'Chuẩn bị', show: 'Bày sạp', bid: 'Trả giá kín', question: 'Trả lời', settle: 'Tất toán' }
const SHOWN = 8

function Richest({ game, names }: { game: PcHostView; names: Map<string, string> }) {
  const total = game.wallets.reduce((sum, w) => sum + w.wallet, 0), median = game.wallets[Math.floor(game.wallets.length / 2)]?.wallet ?? 0
  return <aside className="pc-richest"><h2>Nhà buôn giàu nhất</h2><ol>{game.wallets.slice(0, SHOWN).map((w, i) => <li key={w.id} className={i < 3 ? `pc-medal pc-medal-${i + 1}` : ''}><b>{i + 1}</b><span title={nameOf(names, w.id)}>{nameOf(names, w.id)}</span><strong>{formatCoins(w.wallet)}</strong></li>)}</ol>
    {game.wallets.length > SHOWN && <p className="pc-more">và {game.wallets.length - SHOWN} nhà buôn khác</p>}
    <dl className="pc-market-stats"><div><dt>Tổng xu trong chợ</dt><dd>{formatCoins(total)}</dd></div><div><dt>Ví trung vị</dt><dd>{formatCoins(median)}</dd></div></dl></aside>
}

function Options({ game }: { game: PcHostView }) {
  const reveal = game.phase === 'settle'
  return <section className="pc-question"><h1>{game.question?.prompt}</h1><div className="pc-host-options">{game.question?.options.map((o, i) => {
    const correct = reveal && o.id === game.correctOptionId
    return <p key={o.id} className={correct ? 'pc-correct' : ''}><b>{String.fromCharCode(65 + i)}</b> {o.text}{correct && <strong> · Đáp án đúng</strong>}</p>
  })}</div>{reveal && game.explanation && <p className="pc-explanation">{game.explanation}</p>}</section>
}

function Buyers({ game, names }: { game: PcHostView; names: Map<string, string> }) {
  const buyers = game.buyers ?? []
  if (!buyers.length) return <section className="pc-strip"><h2>Người mua sạp</h2><p>Không ai trả giá phiên này. Ai trả lời đúng vẫn được +50 xu.</p></section>
  return <section className="pc-strip"><h2>Người mua sạp · {buyers.length}/{game.slots} chỗ</h2><ol className="pc-chips">{buyers.slice(0, SHOWN).map(b => <li key={b.id}><span>{nameOf(names, b.id)}</span><b>{formatCoins(b.amount)}</b></li>)}</ol>
    {buyers.length > SHOWN && <p className="pc-more">và {buyers.length - SHOWN} người khác</p>}
    {game.cutoff != null && <p className="pc-cutoff">Giá thấp nhất mua được: <strong>{formatCoins(game.cutoff)}</strong></p>}</section>
}

function Results({ game, names }: { game: PcHostView; names: Map<string, string> }) {
  const results = game.results ?? [], bought = results.filter(r => r.bought).sort((a, b) => b.delta - a.delta)
  const lucky = results.filter(r => !r.bought && r.correct).length
  return <section className="pc-strip"><h2>Tất toán sạp</h2>{bought.length ? <ol className="pc-chips">{bought.slice(0, SHOWN).map(r => <li key={r.id} className={r.correct ? 'pc-win' : 'pc-lose'}><span><span aria-hidden="true">{r.correct ? '✓ ' : '✗ '}</span>{nameOf(names, r.id)}</span><b>{signedCoins(r.delta)}</b><span className="pc-sr-only">{r.correct ? 'đúng' : 'sai'}</span></li>)}</ol> : <p>Phiên này không ai mua sạp.</p>}
    {bought.length > SHOWN && <p className="pc-more">và {bought.length - SHOWN} người mua khác</p>}
    <p className="pc-lucky">{lucky} người không mua đã đúng (+50 xu)</p></section>
}

export function PcHostScene({ game, players, seconds, code = '', busy = false, connected = true, onPause, onEnd, feedback }: {
  game: PcHostView; players: PartyPlayer[]; seconds: number; code?: string; busy?: boolean; connected?: boolean; onPause: () => void; onEnd: () => void; feedback?: ReactNode
}) {
  const names = new Map(players.map(p => [p.id, p.name]))
  const status = game.phase === 'bid' ? `Đã trả giá ${game.bidCount}/${game.activeCount} · ${game.slots} chỗ` : game.phase === 'show' ? 'Xem sạp, chuẩn bị trả giá' : game.phase === 'question' ? 'Mọi người cùng trả lời' : game.phase === 'settle' ? 'Tất toán xong, sang phiên sau' : 'Chợ sắp họp'
  return <main className={`pc pc-host pc-phase-${game.phase}`}>
    <header className="pc-host-header"><strong>Phiên Chợ Tri Thức</strong><span>Phòng {code}</span><span>Phiên {Math.max(1, game.round)}/{game.totalRounds} · {PHASE_LABEL[game.phase] ?? ''}</span><b className="pc-clock" role="timer">{game.paused ? 'Đã dừng' : `${seconds}s`}</b></header>
    <div className="pc-feedback">{feedback}</div>
    <div className="pc-host-body"><section className="pc-stage"><Roof/>
      <div className="pc-stage-content">
        {game.phase === 'countdown' && <section className="pc-countdown"><h1>Chợ sắp họp!</h1><strong>{seconds || 1}</strong><p>Mỗi người 1.000 xu. Trả giá kín, tối đa 500 xu mỗi phiên.</p></section>}
        {(game.phase === 'show' || game.phase === 'bid') && game.lot && <div className="pc-lot-stage"><LotCard key={game.round} lot={game.lot} round={game.round} totalRounds={game.totalRounds}/>{game.phase === 'bid' && <BidMeter count={game.bidCount} total={game.activeCount}/>}{game.phase === 'bid' && <p className="pc-sealed">Giá được giữ kín tới khi hết giờ. {game.slots} người trả cao nhất mua được sạp.</p>}</div>}
        {(game.phase === 'question' || game.phase === 'settle') && <div className="pc-qa">{game.lot && <LotCard lot={game.lot} compact/>}<Options game={game}/>{game.phase === 'question' ? <Buyers game={game} names={names}/> : <Results game={game} names={names}/>}</div>}
      </div>
      <div className="pc-counter"><Coin size={30}/><strong>{status}</strong></div>
    </section><Richest game={game} names={names}/></div>
    {game.paused && <div className="pc-pause" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Đồng hồ đã được giữ lại.</p></div>}
    <footer className="pc-host-footer"><strong>{game.phase === 'bid' ? 'Trả giá trên điện thoại' : 'Phiên chợ kiến thức'}</strong><div><button disabled={busy || !connected} onClick={onPause}>{game.paused ? 'Tiếp tục' : 'Tạm dừng'}</button><button disabled={busy || !connected} onClick={onEnd}>Kết thúc sớm</button></div></footer>
  </main>
}

export function PcHostFinished({ game, players, code, onNewRoom, newRoomDisabled = false, needsLogin = false, feedback }: {
  game: PcHostView; players: PartyPlayer[]; code: string; onNewRoom: () => void; newRoomDisabled?: boolean; needsLogin?: boolean; feedback?: ReactNode
}) {
  const names = new Map(players.map(p => [p.id, p.name])), ranking = game.ranking ?? []
  return <main className="pc pc-host pc-finished"><CoinRain/><Roof/><header><p>Phòng {code} · Sau {game.round} phiên</p><h1>Nhà buôn giỏi nhất chợ</h1>{feedback}</header>
    <div className="pc-podium">{[2, 1, 3].map(rank => { const r = ranking.find(r => r.rank === rank); return r && <section key={r.id} className={`pc-place pc-place-${rank}`}><h2 title={nameOf(names, r.id)}>{nameOf(names, r.id)}</h2><strong><Coin/> {formatCoins(r.wallet)}</strong><p>Lãi đậm nhất: {signedCoins(r.bestProfit)}</p><CoinStack coins={rank === 1 ? 7 : rank === 2 ? 5 : 3}/><div className="pc-pedestal">Hạng {rank}</div></section> })}</div>
    <ol className="pc-ranking">{ranking.slice(3, 10).map(r => <li key={r.id}><b>{r.rank}</b><span title={nameOf(names, r.id)}>{nameOf(names, r.id)}</span><strong>{formatCoins(r.wallet)}<small>{r.correct} câu đúng</small></strong></li>)}</ol>
    <div className="pc-finish-actions"><button onClick={onNewRoom} disabled={newRoomDisabled}>Chơi ván mới</button>{needsLogin && <Link to="/phien-cho">Đăng nhập để tạo phòng mới</Link>}<Link to="/games">Chọn trò chơi</Link></div>
  </main>
}
