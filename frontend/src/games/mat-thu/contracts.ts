export type MtPhase = 'lobby' | 'countdown' | 'brief' | 'solve' | 'reveal' | 'finished'
export type Cipher = 'plain' | 'reversed' | 'swapped'
export type SymbolId = 'sun' | 'moon' | 'star' | 'flower'
export type ColorId = 'red' | 'green' | 'yellow' | 'purple'
export type Option = { id: string; text: string }
export type ChestResult = { correct: boolean; points: number; golden: boolean; seconds?: number }
export type ClockView = { phase: MtPhase; round: number; totalRounds: 8; paused: boolean; deadline: number | null; remainingMs: number | null; cipher?: Cipher }
export type RevealView = { question?: { prompt: string; options: Option[] }; correctOptionId?: string; explanation?: string }
export type HostTeam = { id: string; name: string; memberIds: string[]; score: number; opened: number; golden: number; rank: number; submitted?: boolean; backup?: boolean; result?: ChestResult }
export type MtHostView = ClockView & RevealView & { waitingCount: number; playerCount: number; teams: HostTeam[]; ranking?: { id: string; rank: number }[] }
export type MemberRole = { id: string; name: string; role: 'reader' | 'holder'; keyholder: boolean; symbols: SymbolId[] }
export type MtPlayerView = ClockView & RevealView & {
  active: boolean; team?: { id: string; name: string; memberIds: string[]; memberNames: string[]; score: number; golden: number; rank: number }
  role?: 'reader' | 'holder'; isKeyholder?: boolean; roles?: MemberRole[]; backup?: boolean; submitted?: boolean; myKey?: string
  prompt?: string; colorMap?: { symbol: SymbolId; color: ColorId }[]; fragments?: { symbol: SymbolId; text: string }[]
  keys?: string[]; backupAvailable?: boolean; backupOptions?: { key: string; text: string }[]
  correctKey?: string; result?: ChestResult & { key?: string }
}
