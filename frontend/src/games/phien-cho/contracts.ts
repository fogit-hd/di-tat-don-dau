export type PcPhase = 'lobby' | 'countdown' | 'show' | 'bid' | 'question' | 'settle' | 'finished'
export type Lot = { topic: string; topicLabel: string; difficulty: 'Dễ' | 'Khó'; multiplier: number }
export type Option = { id: string; text: string }
export type RoundResult = { bought: boolean; amount: number; correct: boolean; delta: number }
export type Buyer = { id: string; amount: number }
export type RankingRow = { id: string; rank: number; wallet: number; bestProfit: number; correct: number }
export type ClockView = { phase: PcPhase; round: number; totalRounds: 6; paused: boolean; deadline: number | null; remainingMs: number | null }
export type RoundView = { lot?: Lot; question?: { prompt: string; options: Option[] }; correctOptionId?: string; explanation?: string }
export type PcHostView = ClockView & RoundView & {
  bidCount: number; activeCount: number; slots: number; wallets: { id: string; wallet: number }[]
  buyers?: Buyer[]; cutoff?: number | null; results?: (RoundResult & { id: string })[]; ranking?: RankingRow[]
}
export type PcPlayerView = ClockView & RoundView & {
  active: boolean; wallet: number; maxBid: number; rank: number
  myBid?: number; myAnswer?: string; subsidy?: boolean
  bought?: boolean; paid?: number; cutoff?: number | null; slots?: number
  lastResult?: RoundResult; finalRank?: number
}
