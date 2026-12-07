/** Duck Race V4 public DTOs. No answer keys or private random draws. */
export const EXPERIENCE_RULES = { durationMs: 300000, capacity: 50, questionMs: 10000, wrongMs: 10000, waitMs: 5000, eraMs: 60000, eraCount: 5, pixelsPerPoint: 3.2, cruiseSpeed: 140 } as const
/** Sức bầy target for a stage (1-based). Rises each stage so the class can win early stages while learning. */
export const UNITY_FACTORS = [2.9, 3.3, 3.5, 3.7, 4.0] as const
export function unityTarget(players: number, stage: number): number { return Math.ceil(UNITY_FACTORS[Math.min(UNITY_FACTORS.length, Math.max(1, stage)) - 1] * players) }
export type QuizQuestionType = 'SINGLE' | 'TRUE_FALSE' | 'MULTI' | 'TEXT'
export type AnswerResponse = { optionId: string } | { value: boolean } | { optionIds: string[] } | { text: string }
export const QUESTION_REWARD_RANGES = { SINGLE: [10, 25], TRUE_FALSE: [8, 16], MULTI: [14, 30], TEXT: [16, 32] } as const
export const QUESTION_WRONG_MS = { SINGLE: 10000, TRUE_FALSE: 14000, MULTI: 10000, TEXT: 10000 } as const
/** Reading time is clamped per type and rounded to half seconds. */
export function questionDurationMs(q: { type: QuizQuestionType; prompt: string; options: { text: string }[] }): number {
 const [base, min, max] = { SINGLE: [8000, 10000, 18000], TRUE_FALSE: [6000, 7000, 14000], MULTI: [11000, 12000, 21000], TEXT: [10000, 12000, 22000] }[q.type]
 const chars = q.prompt.length + (q.type === 'SINGLE' || q.type === 'MULTI' ? q.options.reduce((n, o) => n + o.text.length, 0) : 0)
 return Math.round(Math.min(max, Math.max(min, base + 40 * chars)) / 500) * 500
}
export function unityPercent(given: number, target: number): string { return (target > 0 ? given / target * 100 : 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%' }
export type QuizPhase = 'ready' | 'question' | 'choice' | 'target' | 'wait' | 'wrong' | 'complete' | 'treasure'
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
export type TreasureReward = 'swap' | 'double' | 'gift'
export type TreasureView = { id: string; phase: 'ready'|'opening'|'target'|'result'; index?: number; openedAt?: number; until?: number; reward?: TreasureReward; before?: number; after?: number; targetName?: string; soloFallback?: boolean }
export type TreasureFind = { id: string; name: string; at: number }
export type ExperienceView = {
 elapsed: number; paused: boolean; era: number; capacity: number;
 unity: { stage: number; bar: number; target: number; outcomes: boolean[] };
 puller?: { id: string; name: string; contributions: number }; // Total points given to the unity bar over the race.
 requestChain?: number; treasure?: TreasureView; treasurePending?: number; hintAvailable?: boolean; treasureFinds?: TreasureFind[]; myGiven?: number; streak?: number; owes?: boolean;
 choices?: Record<ChoiceKind, ChoiceAvailability>; choice?: ChoiceKind; candidates?: TargetCandidate[];
 quiz?: { phase: QuizPhase; until: number; reward: number; number: number; bonus?: boolean; pendingChallenge?: boolean };
 notices?: ExperienceNotice[];
}
export type RoomEntry = { code: string; phase: 'lobby' | 'countdown' | 'racing' | 'finished'; count: number; capacity: number; available: boolean; message: string; mode?: 'quiz-v4' }
