import type { CdPlayerView } from './contracts'
import { HexMap } from './HexMap'
import { cellName } from './map-helpers'

export function CdAnswerButton({ option, index, selected, disabled, onChoose }: { option: { id: string; text: string }; index: number; selected: boolean; disabled: boolean; onChoose: (id: string) => void }) {
  return <button className={`cd-answer ${selected ? 'cd-chosen' : ''}`} aria-pressed={selected} disabled={disabled} onClick={() => onChoose(option.id)}><b>{String.fromCharCode(65 + index)}</b><span>{option.text}</span>{selected && <><span aria-hidden="true">Đã chốt</span><span className="cd-sr-only">Đã chốt</span></>}</button>
}
export function CdPlantControls({ game, disabled, selected, onPick }: { game: CdPlayerView; disabled: boolean; selected?: string; onPick: (id: string) => void }) {
  const badges = game.team ? game.teamPressure?.map(p => ({ ...p, team: game.team!.id })) : []
  return <section className="cd-plant-controls"><h2>{!game.active ? 'Bạn sẽ vào chơi từ vòng sau' : game.hasFlag ? 'Bạn có 1 cờ! Chạm ô để cắm' : 'Lần này chưa có cờ. Xem làng mình dồn cờ nhé'}</h2>
    <HexMap cells={game.cells} targets={game.hasFlag && game.active ? new Set(game.targets) : undefined} badges={badges} selected={selected} ownTeam={game.team?.id} onPick={!disabled && game.active && game.hasFlag ? onPick : undefined}/>
    <p className="cd-map-tip">Viền sáng là ô cắm được. Số trên ô là cờ làng bạn đang dồn. Có thể đổi ô tới khi hết giờ hoặc mọi người đã cắm.</p>
    {selected && <p role="status">Đã cắm: <strong>{cellName(game.cells.find(c => c.id === selected))}</strong></p>}
  </section>
}
export function CdRoundResult({ game }: { game: CdPlayerView }) {
  const result = game.lastResult
  const helped = game.events?.find(e => e.cellId === game.myPlant && (e.kind === 'hold' ? e.team : e.to) === game.team?.id)
  return <section className="cd-round-result" aria-live="polite">{result ? <><h2>{result.correct ? 'Bạn trả lời đúng!' : 'Bạn chưa trả lời đúng'}</h2><p>{result.flagHelped ? `Cờ của bạn đã giúp làng ${helped?.kind === 'hold' ? 'giữ' : 'chiếm'} ô` : 'Cờ của bạn chưa thành công'}</p><strong>+{result.gained} điểm vòng này</strong></> : <h2>Bạn sẽ vào chơi từ vòng sau</h2>}
    <p className="cd-correct">Đáp án đúng: {game.question?.options.find(o => o.id === game.correctOptionId)?.text}</p><p>{game.explanation}</p><HexMap cells={game.cells} events={game.events}/>
  </section>
}
