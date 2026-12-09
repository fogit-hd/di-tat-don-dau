import { useState } from 'react'
import type { MtPlayerView } from './contracts'
import { CIPHER_HINT, CIPHER_LABEL, keyLabel, SYMBOL_LABEL } from './cipher'
import { Chest, KeyFace, SymbolGlyph } from './StageArt'

export function RoleCard({ game }: { game: MtPlayerView }) {
  const reader = game.role === 'reader'
  return <section className={`mt-role mt-role-${game.role}`}><p className="mt-kicker">Vai của bạn</p>
    <h2>{reader ? 'Người đọc' : 'Người giữ mảnh'}{game.isKeyholder ? ' · Giữ khoá' : ''}</h2>
    <p>{reader ? 'Đọc to câu hỏi cho cả đội.' : 'Đọc to phương án và ký hiệu của bạn.'}{game.isKeyholder ? ' Chỉ bạn được mở rương, và chỉ một lần.' : ''}</p></section>
}

export function TeamRoster({ game, meId }: { game: MtPlayerView; meId: string }) {
  if (!game.roles) return null
  return <ul className="mt-roster" aria-label="Vai trong đội">{game.roles.map(m => <li key={m.id} className={m.id === meId ? 'mt-me' : ''}><span>{m.name}{m.id === meId ? ' (bạn)' : ''}</span>
    <span className="mt-roster-role">{m.role === 'reader' ? 'Đọc câu hỏi' : <>Giữ {m.symbols.map(s => <SymbolGlyph key={s} symbol={s} size={16}/>)}<span className="mt-sr-only">{m.symbols.map(s => SYMBOL_LABEL[s]).join(', ')}</span></>}{m.keyholder && <b> · Giữ khoá</b>}</span></li>)}</ul>
}

export function SecretPieces({ game }: { game: MtPlayerView }) {
  const cipher = game.cipher ?? 'plain'
  return <section className="mt-pieces"><p className={`mt-cipher-tag mt-cipher-${cipher}`}><b>{CIPHER_LABEL[cipher]}</b> · {CIPHER_HINT[cipher]}</p>
    {game.prompt && <article className="mt-letter"><p className="mt-kicker">Câu hỏi trong mật thư</p><h1>{game.prompt}</h1></article>}
    {game.colorMap && <article className="mt-colormap"><p className="mt-kicker">Bảng đổi màu — đọc cho người giữ khoá</p><ul>{game.colorMap.map(m => <li key={m.symbol}><KeyFace keyId={m.symbol} size={22}/><span aria-hidden="true">→</span><span className="mt-sr-only">đổi thành</span><KeyFace keyId={m.color} size={22}/></li>)}</ul></article>}
    {game.fragments?.map(f => <article key={f.symbol} className="mt-fragment"><SymbolGlyph symbol={f.symbol} size={40}/><div><p className="mt-kicker">{SYMBOL_LABEL[f.symbol]}{cipher === 'reversed' ? ' · đọc ngược' : ''}</p><p className="mt-fragment-text">{f.text}</p></div></article>)}
  </section>
}

/** Two-step unlock: pick a key, then confirm, because each team gets one try. */
/** backupOpen comes from the local clock: the server only re-sends views on events, and still validates the request. */
export function KeyPad({ game, disabled, backupOpen = game.backupAvailable ?? false, onUnlock, onBackup }: { game: MtPlayerView; disabled: boolean; backupOpen?: boolean; onUnlock: (key: string) => void; onBackup: () => void }) {
  const [picked, setPicked] = useState<string | null>(null), [askBackup, setAskBackup] = useState(false)
  if (!game.isKeyholder || !game.keys) return null
  if (game.submitted) return <p className="mt-sent" role="status">Đã gửi khoá <strong>{keyLabel(game.myKey ?? '')}</strong>. Chờ mở rương…</p>
  return <section className="mt-keypad"><h2>Mở rương</h2>
    {game.backupOptions && <ul className="mt-backup-list" aria-label="Mảnh dự phòng">{game.backupOptions.map(o => <li key={o.key}><KeyFace keyId={o.key} size={22}/><span>{o.text}</span></li>)}</ul>}
    <div className="mt-keys">{game.keys.map(k => <button key={k} type="button" className={`mt-key ${picked === k ? 'mt-picked' : ''}`} aria-pressed={picked === k} disabled={disabled} onClick={() => setPicked(k)}><KeyFace keyId={k} size={34}/></button>)}</div>
    <button className="mt-unlock" disabled={disabled || !picked} onClick={() => picked && onUnlock(picked)}>{picked ? `Mở rương bằng ${keyLabel(picked)}` : 'Chọn một khoá'}</button>
    {backupOpen && !game.backup && (askBackup
      ? <div className="mt-backup-confirm"><p>Xem toàn bộ phương án, nhưng điểm mật thư này chia đôi.</p><div><button type="button" onClick={() => setAskBackup(false)}>Thôi</button><button type="button" disabled={disabled} onClick={onBackup}>Xin mảnh dự phòng</button></div></div>
      : <button type="button" className="mt-backup" disabled={disabled} onClick={() => setAskBackup(true)}>Xin mảnh dự phòng…</button>)}
  </section>
}

export function RevealCard({ game }: { game: MtPlayerView }) {
  const r = game.result, state = r?.golden ? 'golden' : r?.correct ? 'open' : 'locked'
  const answer = game.question?.options.find(o => o.id === game.correctOptionId)?.text
  return <section className={`mt-reveal mt-reveal-${state}`} aria-live="polite"><Chest state={state} size={110}/>
    <h2>{r?.golden ? 'Rương vàng! Đội bạn mở nhanh nhất' : r?.correct ? 'Mở được rương!' : 'Rương vẫn khoá'}</h2>
    {r?.correct && <strong className="mt-points">+{r.points} điểm cho đội</strong>}
    {r?.correct && game.backup && <p>Đã dùng mảnh dự phòng nên điểm chia đôi.</p>}
    {r && !r.correct && <p>{r.key ? `Đội đã thử ${keyLabel(r.key)}.` : 'Đội chưa kịp gửi khoá.'} Khoá đúng là {keyLabel(game.correctKey ?? '')}.</p>}
    <div className="mt-answer"><p>Đáp án: <strong>{answer}</strong></p>{game.explanation && <p>{game.explanation}</p>}</div>
  </section>
}
