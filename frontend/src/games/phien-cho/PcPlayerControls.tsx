import { useState } from 'react'
import type { Option, PcPlayerView } from './contracts'
import { BID_CAP, clampBid, formatCoins, profitHint, quickBids, signedCoins } from './market'

export function PcAnswerButton({ option, index, selected, disabled, onChoose }: { option: Option; index: number; selected: boolean; disabled: boolean; onChoose: (id: string) => void }) {
  return <button className={`pc-answer ${selected ? 'pc-chosen' : ''}`} aria-pressed={selected} disabled={disabled} onClick={() => onChoose(option.id)}><b>{String.fromCharCode(65 + index)}</b><span>{option.text}</span>{selected && <><span aria-hidden="true">Đã chốt</span><span className="pc-sr-only">Đã chốt</span></>}</button>
}

/** Remount per round (key) so the draft resets; the server validates every bid. */
export function PcBidControls({ game, disabled, sending, onBid }: { game: PcPlayerView; disabled: boolean; sending: boolean; onBid: (amount: number) => void }) {
  const [amount, setAmount] = useState(() => clampBid(game.myBid ?? 0, game.maxBid))
  const [draft, setDraft] = useState(String(amount))
  const set = (value: number) => { const next = clampBid(value, game.maxBid); setAmount(next); setDraft(String(next)) }
  const hint = profitHint(amount, game.lot?.multiplier ?? 1)
  const locked = game.myBid !== undefined
  return <section className="pc-bid">
    <p className="pc-amount" aria-live="polite">{formatCoins(amount)}</p>
    <label className="pc-sr-only" htmlFor="pc-range">Chọn giá</label>
    <input id="pc-range" type="range" min={0} max={clampBid(game.maxBid, game.maxBid)} step={10} value={amount} disabled={disabled} onChange={e => set(Number(e.target.value))}/>
    <div className="pc-quick">{quickBids(game.maxBid).map(q => <button key={q.label} type="button" disabled={disabled} aria-pressed={amount === q.value} onClick={() => set(q.value)}>{q.label}</button>)}</div>
    <form className="pc-bid-row" onSubmit={e => { e.preventDefault(); const value = clampBid(Number(draft), game.maxBid); set(value); onBid(value) }}>
      <label htmlFor="pc-amount-input">Giá (xu)</label>
      <input id="pc-amount-input" inputMode="numeric" value={draft} disabled={disabled} onChange={e => setDraft(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} onBlur={() => set(Number(draft))}/>
      <button className="pc-submit" disabled={disabled}>{sending ? 'Đang gửi…' : amount === 0 ? 'Không mua phiên này' : `Chốt giá ${formatCoins(amount)}`}</button>
    </form>
    {amount > 0 && <p className="pc-hint"><span className="pc-gain">Đúng: {signedCoins(hint.gain)}</span><span className="pc-loss">Sai: {signedCoins(-hint.loss)}</span></p>}
    {locked && <p className="pc-locked" role="status">{game.myBid === 0 ? 'Đã chọn không mua' : `Đã chốt ${formatCoins(game.myBid!)}`} · vẫn đổi được tới khi hết giờ</p>}
    <p className="pc-small">Trần giá mỗi phiên: {BID_CAP} xu · hoà giá thì người ít xu hơn được mua trước</p>
  </section>
}

export function PcPurchaseNote({ game }: { game: PcPlayerView }) {
  if (game.bought) return <p className="pc-note pc-note-bought">Bạn đã mua sạp với {formatCoins(game.paid ?? 0)}</p>
  if (game.myBid) return <p className="pc-note">Không mua được{game.cutoff != null ? ` (giá thấp nhất mua được: ${formatCoins(game.cutoff)})` : ''}. Trả lời đúng vẫn được +50 xu.</p>
  return <p className="pc-note">Bạn không trả giá phiên này. Trả lời đúng vẫn được +50 xu.</p>
}

export function PcRoundResult({ game }: { game: PcPlayerView }) {
  const r = game.lastResult, answer = game.question?.options.find(o => o.id === game.correctOptionId)?.text
  let title = 'Bạn sẽ vào chơi từ phiên sau', detail = ''
  if (r) {
    if (r.bought) { title = r.correct ? `✓ Đúng! Sạp lãi ${signedCoins(r.delta)}` : `✗ Sai rồi, mất ${formatCoins(r.amount)}`; detail = r.correct ? `Bạn mua sạp ${formatCoins(r.amount)}, nhận lại ${formatCoins(r.amount + r.delta)}.` : 'Xu đã trả cho sạp không được hoàn lại.' }
    else { title = r.correct ? '✓ Đúng! +50 xu tiền lẻ' : '✗ Chưa đúng phiên này'; detail = 'Bạn không mua sạp nên không mất xu.' }
  }
  return <section className={`pc-result ${r ? (r.correct ? 'pc-result-win' : 'pc-result-lose') : ''}`} aria-live="polite"><h2>{title}</h2>{detail && <p>{detail}</p>}
    <div className="pc-answer-reveal"><p>Đáp án: <strong>{answer}</strong></p>{game.explanation && <p>{game.explanation}</p>}</div>
    {game.cutoff != null && <p className="pc-small">Giá thấp nhất mua được phiên này: {formatCoins(game.cutoff)}</p>}
  </section>
}
