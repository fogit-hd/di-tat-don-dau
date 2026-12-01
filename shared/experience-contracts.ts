/** Duck Race V4 public DTOs. No answer keys or private random draws. */
export const EXPERIENCE_RULES = { durationMs: 300000, capacity: 50, questionMs: 10000, wrongMs: 10000, waitMs: 5000, eraMs: 60000, eraCount: 5, pixelsPerPoint: 3.2, cruiseSpeed: 140 } as const
export type QuizPhase = 'ready' | 'question' | 'choice' | 'target' | 'wait' | 'wrong' | 'complete'
export type ChoiceKind = 'self' | 'help' | 'request'
export type ChoiceAvailability = { available: boolean; reason: string }
export type TargetCandidate = { id: string; name: string; points: number; rank: number; shield: boolean; blocked?: 'limit' }
export const HEAD_COSMETICS = ['', 'brass', 'dark', 'beanie', 'helmet', 'leaf'] as const
export const BODY_COSMETICS = ['', 'red', 'teal', 'bow', 'tie', 'satchel'] as const
export const OUTFIT_COSMETICS = ['', 'suit', 'worker'] as const
export type Cosmetics = { glasses: typeof HEAD_COSMETICS[number]; scarf: typeof BODY_COSMETICS[number]; outfit?: typeof OUTFIT_COSMETICS[number] }
export function cosmeticItems(c?: Cosmetics): string[] { return !c?[]:c.outfit?[c.outfit]:[c.scarf,c.glasses].filter(Boolean) }
export function selectCosmetic<K extends keyof Cosmetics>(c: Cosmetics, slot: K, value: NonNullable<Cosmetics[K]>): Cosmetics {
 if(slot==='outfit')return value?{glasses:'',scarf:'',outfit:value as Cosmetics['outfit']}:{...c,outfit:''}
 return {...c,[slot]:value,...(value?{outfit:''}:{})}
}
export type EventFX = 'lightning' | 'wind' | 'rain' | 'dust'
export type ScoreEvent = { seq: number; at: number; before: number; after: number; delta: number; reason: string; fx?: EventFX }
/** Recipient-specific, server-authored receipt. Never sent before settlement. */
export type ExperienceNotice = { id: string; at: number; eventId: string; title: string; actorId: string; actorName: string; counterpartId?: string; delta: number; text: string; fx?: EventFX }
export type ExperienceView = {
 elapsed: number; paused: boolean; era: number; capacity: number;
 unity: { stage: number; bar: number; target: number; outcomes: boolean[] };
 puller?: { id: string; name: string; contributions: number };
 myContributions?: number; streak?: number; owes?: boolean;
 choices?: Record<ChoiceKind, ChoiceAvailability>; choice?: ChoiceKind; candidates?: TargetCandidate[];
 quiz?: { phase: QuizPhase; until: number; reward: number; number: number; bonus?: boolean; pendingChallenge?: boolean };
 notices?: ExperienceNotice[];
}
export type RoomEntry = { code: string; phase: 'lobby' | 'countdown' | 'racing' | 'finished'; count: number; capacity: number; available: boolean; message: string; mode?: 'quiz-v4' }
