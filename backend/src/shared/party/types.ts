import type { ZodType } from 'zod'

export type PartyPhase = 'lobby' | 'running' | 'finished'
export type PartyActor = { kind: 'host' } | { kind: 'player'; id: string }
export type PartyPlayer = { id: string; name: string }
export type PartyRoster = { players: (PartyPlayer & { connected: boolean })[] }
/** serverTime lets clients turn absolute deadlines into a countdown despite clock skew. */
export type PartyHostEnvelope<H = unknown> = { roster: PartyRoster; game: H; serverTime: number }
export type PartyPlayerEnvelope<P = unknown> = { me: PartyPlayer; game: P; serverTime: number }

/** All hooks are synchronous; only the transport owns credentials and connections. */
export interface PartyGame<S, A> {
  slug: string
  codePrefix: string
  title: string
  minPlayers: number
  maxPlayers: number
  actionSchema: ZodType<A>
  create(now: number): S
  join(state: S, player: PartyPlayer, now: number): void
  act(state: S, actor: PartyActor, action: A, now: number): void
  tick(state: S, now: number): boolean
  hostView(state: S, now: number): unknown
  playerView(state: S, playerId: string, now: number): unknown
  phase(state: S): PartyPhase
}
