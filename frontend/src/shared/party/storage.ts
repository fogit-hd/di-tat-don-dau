export type PlayerSession = { token: string; joinId: string; name: string }
const key = (slug: string, code: string, role: string) => `party:${slug}:${code.toUpperCase()}:${role}`
const fallback = new Map<string, unknown>()
const unwritten = new Set<string>()
function read(key: string): unknown {
  if (unwritten.has(key)) return fallback.get(key) ?? null
  try { return JSON.parse(localStorage.getItem(key) || 'null') } catch { return fallback.get(key) ?? null }
}
function write(key: string, value: unknown) {
  fallback.set(key, value)
  try { localStorage.setItem(key, JSON.stringify(value)); unwritten.delete(key) } catch { unwritten.add(key) }
}
export function savePlayerSession(slug: string, code: string, session: PlayerSession) { write(key(slug, code, 'player'), session) }
export function loadPlayerSession(slug: string, code: string): PlayerSession | null {
  const value = read(key(slug, code, 'player')) as Partial<PlayerSession> | null
  return value && typeof value.token === 'string' && typeof value.joinId === 'string' && typeof value.name === 'string' ? value as PlayerSession : null
}
export function saveHostToken(slug: string, code: string, token: string) { write(key(slug, code, 'host'), token) }
export function loadHostToken(slug: string, code: string): string { const value = read(key(slug, code, 'host')); return typeof value === 'string' ? value : '' }
/** Persist before POST so a lost response can safely retry the same membership. */
export function getJoinId(slug: string, code: string): string {
  const stored = loadPlayerSession(slug, code)?.joinId || read(key(slug, code, 'join-id'))
  if (typeof stored === 'string' && stored) return stored
  const id = crypto.randomUUID(); write(key(slug, code, 'join-id'), id); return id
}
