export type TdPhase = 'lobby' | 'countdown' | 'listen' | 'play' | 'grace' | 'tally' | 'question' | 'answer' | 'finished'
export type Pad = 't' | 'c'
export type Note = { slot: number; pad: Pad }
export type Pattern = { startAt: number; slotMs: number; leadSlots: number; slots: number; notes: Note[]; scored: boolean }
export type Question = { prompt: string; options: { id: string; text: string }[] }
export type SectionResult = { points: number; perfect: number; good: number; miss: number; stray: number; maxCombo: number; notes: number; boosted: boolean; bonus: number }
export type Resonance = { ratio: number; bonus: boolean; target: number }
type Clock = { phase: TdPhase; section: number; totalSections: number; paused: boolean; soulTarget?: number; deadline: number | null; remainingMs: number | null; bpm?: number; twoPads?: boolean }
export type BoardRow = { id: string; name: string; score: number; perfect: number; best: number; rank: number }
export type TopDrummer = { id: string; name: string; points: number; perfect: number; maxCombo: number; boosted: boolean }
export type TdHostView = Clock & {
  pattern?: Pattern; question?: Question; correctOptionId?: string; explanation?: string
  playerCount: number; leaderboard: BoardRow[]; submitted?: number; activeCount?: number; answered?: number
  resonance?: Resonance | null; top?: TopDrummer[]; counts?: Record<string, number>
}
export type TdPlayerView = Clock & {
  pattern?: Pattern; question?: Question; correctOptionId?: string; explanation?: string
  active: boolean; score: number; perfect: number; best: number; rank: number; playerCount: number
  boost: boolean; offset: number; tuned: boolean; played: boolean
  result?: SectionResult | null; resonance?: Resonance | null; myAnswer?: string | null; answerPoints?: number
}
