export type DaoPhase = 'lobby' | 'countdown' | 'question' | 'reveal' | 'finished'
export type IslandState = 'island' | 'sea'
export type RoundResult = { correct: boolean; gained: number; fell: boolean; revived: boolean }
export type RankingEntry = { id: string; rank: number; score: number; survivedRounds: number }
export type Statement = { prompt: string; shownAnswer: string }
export type Reveal = { truth: boolean; correctAnswerText: string; explanation: string; calm: boolean }
export type DaoClockView = { phase: DaoPhase; round: number; totalRounds: 12; deadline: number | null; paused: boolean; remainingMs: number | null; statement?: Statement }
export type DaoHostView = DaoClockView & { answeredCount: number; aliveCount: number; seaCount: number
  positions: { id: string; state: IslandState; choice?: boolean; correct?: boolean; justFell?: boolean; justRevived?: boolean; score: number }[]
  reveal?: Reveal; ranking?: RankingEntry[] }
export type DaoPlayerView = DaoClockView & { choice?: boolean; state: IslandState; revive: { progress: number; used: boolean }
  score: number; rank: number; lastResult?: RoundResult; explanation?: string; reveal?: Reveal; finalRank?: number }
