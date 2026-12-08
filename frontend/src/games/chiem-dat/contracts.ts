export type TeamId = 'lua' | 'sen' | 'tre' | 'song'
export type CdPhase = 'lobby' | 'countdown' | 'question' | 'plant' | 'resolve' | 'finished'
export type Cell = { id: string; q: number; r: number; value: number; kind: 'home' | 'market' | 'temple' | 'field'; name?: string; owner: TeamId | null }
export type LandEvent = { cellId: string; from: TeamId | null; to: TeamId; kind: 'claim' | 'capture' } | { cellId: string; team: TeamId; kind: 'hold' }
export type Strength = { cellId: string; team: TeamId; flags: number }
export type RoundResult = { correct: boolean; flagHelped: boolean; gained: number }
export type TeamStats = { id: TeamId; name: string; cellCount: number; score: number; correct: number }
export type TeamRanking = TeamStats & { rank: number }
export type PlayerRanking = { id: string; rank: number; score: number; correct: number; team?: TeamId }
export type ClockView = { phase: CdPhase; round: number; totalRounds: 8; paused: boolean; deadline: number | null; remainingMs: number | null }
export type RoundView = { question?: { prompt: string; options: { id: string; text: string }[] }; events?: LandEvent[]; correctOptionId?: string; explanation?: string }
export type CdHostView = ClockView & RoundView & {
  answeredCount: number; playerCount: number; teams: (TeamStats & { memberIds: string[]; flagsThisRound: number })[]; cells: Cell[]
  plantedCount?: number; flagCount?: number; strengths?: Strength[]; teamRanking?: TeamRanking[]; playerRanking?: PlayerRanking[]
}
export type CdPlayerView = ClockView & RoundView & {
  active: boolean; team?: { id: TeamId; name: string }; myAnswer?: string; hasFlag: boolean; myPlant?: string; cells: Cell[]; score: number
  targets?: string[]; teamPressure?: { cellId: string; flags: number }[]; lastResult?: RoundResult; rank?: number; teamRank?: number
}
