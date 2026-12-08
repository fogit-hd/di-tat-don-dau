import type { DaoPlayerView } from './contracts'

export function DaoPlayerStatus({ game, name }: { game: DaoPlayerView; name: string }) {
  return <header className="dao-status">{game.phase === 'lobby' ? <><span>Đang chờ</span><span>{name}</span></> : <>
    <span>{game.state === 'island' ? 'Trên đảo' : game.revive.used ? 'Dưới biển · đã dùng phao' : `Dưới biển · phao ${game.revive.progress}/2`}</span>
    <span>Vòng {game.round}/{game.totalRounds}</span><span>{game.score} đ · Hạng {game.rank}</span>
  </>}</header>
}

export function DaoAnswerButton({ choice, selected, disabled, onChoose }: { choice: boolean; selected: boolean | undefined; disabled: boolean; onChoose: (choice: boolean) => void }) {
  const chosen = selected === choice
  return <button className={`dao-answer ${choice ? 'dao-true' : 'dao-false'} ${chosen ? 'selected' : selected !== undefined ? 'dimmed' : ''}`} aria-pressed={chosen} disabled={disabled} onClick={() => onChoose(choice)}>
    {choice ? 'ĐÚNG' : 'SAI'}{chosen && <><span className="dao-sr-only">Đã chọn</span><svg viewBox="0 0 28 28" aria-hidden="true"><path d="m4 14 7 7L24 6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg></>}
  </button>
}
