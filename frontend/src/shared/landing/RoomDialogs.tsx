import { useState, type FormEvent, type RefObject } from 'react'
import { useNavigate } from 'react-router-dom'
import { GAMES, joinPathFor, normalizeRoomCode } from '../rooms/games.ts'

function close(ref: RefObject<HTMLDialogElement | null>) { ref.current?.close() }

export function JoinDialog({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = normalizeRoomCode(String(new FormData(event.currentTarget).get('code') ?? ''))
    const path = joinPathFor(code)
    if (!path) { setError('Mã này không đúng. Mã phòng gồm ký hiệu game và 6 ký tự, ví dụ D1A2B3C.'); return }
    close(dialog)
    navigate(path)
  }
  return <dialog ref={dialog} className="lp-dialog" aria-labelledby="lp-join-title" onClose={() => setError('')} onClick={e => { if (e.target === e.currentTarget) close(dialog) }}>
    <form className="lp-dialog-box" onSubmit={submit}>
      <button type="button" className="lp-x" aria-label="Đóng" onClick={() => close(dialog)}>×</button>
      <h2 id="lp-join-title">Nhập mã phòng</h2>
      <p>Mã phòng hiện trên màn chiếu của người host.</p>
      <label className="lp-sr" htmlFor="lp-code">Mã phòng</label>
      <input id="lp-code" name="code" placeholder="D1A2B3C" maxLength={9} autoComplete="off" autoCapitalize="characters" spellCheck={false} required autoFocus onInput={() => setError('')}/>
      {error && <p className="lp-error" role="alert">{error}</p>}
      <button className="lp-btn lp-btn-main" type="submit">Vào phòng</button>
    </form>
  </dialog>
}

export function CreateDialog({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const navigate = useNavigate()
  return <dialog ref={dialog} className="lp-dialog" aria-labelledby="lp-create-title" onClick={e => { if (e.target === e.currentTarget) close(dialog) }}>
    <div className="lp-dialog-box">
      <button type="button" className="lp-x" aria-label="Đóng" onClick={() => close(dialog)}>×</button>
      <h2 id="lp-create-title">Host</h2>
      <p>Chọn game để host. Người host cần đăng nhập Google.</p>
      <ul className="lp-pick">
        {GAMES.map(game => <li key={game.id}>
          <button type="button" className="lp-pick-btn" disabled={!game.open || !game.createPath} onClick={() => { close(dialog); navigate(game.createPath!) }}>
            <span>{game.name}</span>
            <small>{game.open ? 'Host' : 'Tạm dừng'}</small>
          </button>
        </li>)}
      </ul>
    </div>
  </dialog>
}
