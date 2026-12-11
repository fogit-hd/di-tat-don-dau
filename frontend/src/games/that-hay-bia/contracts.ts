export type BiaPhase = 'lobby' | 'countdown' | 'write' | 'vote' | 'reveal' | 'finished'
export type RoundResult = { correctVote: boolean; fooledCount: number; gained: number; knewIt: boolean }
export type RankingEntry = { id: string; rank: number; score: number; fooledTotal: number; correctVotes: number }
export type CardView = { id: string; label: string; text: string; hidden: boolean; isTruth?: boolean; authorIds?: string[]; voterIds?: string[]; fooled?: number }
export type ClockView = { phase: BiaPhase; round: number; totalRounds: 6; deadline: number | null; paused: boolean; remainingMs: number | null; prompt?: string }
type RoundView = { cards?: CardView[]; explanation?: string; truthText?: string }
export type BiaHostView = ClockView & RoundView & { submittedCount: number; voterCount: number; votedCount: number; scores: { id: string; score: number }[]; ranking?: RankingEntry[] }
export type BiaPlayerView = ClockView & RoundView & { active: boolean; myBluff?: string; knewIt?: boolean; myVote?: string; lastResult?: RoundResult; score: number; rank: number; finalRank?: number }
