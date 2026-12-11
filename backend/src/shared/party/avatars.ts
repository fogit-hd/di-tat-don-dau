/** Party mascots shared by every party game. Players pick one on join; the art lives in the frontend. */
export const AVATARS = ['trau', 'meo', 'ca-chep', 'chim-lac', 'rua', 'voi', 'khi', 'ga', 'cu', 'tho', 'ho', 'rong'] as const
export type AvatarId = typeof AVATARS[number]

/** Least-used mascot first, so a room without choices still looks varied. */
export function pickAvatar(taken: readonly AvatarId[], wanted?: AvatarId): AvatarId {
  if (wanted) return wanted
  const counts = new Map<AvatarId, number>(AVATARS.map(a => [a, 0]))
  for (const a of taken) counts.set(a, (counts.get(a) ?? 0) + 1)
  const least = Math.min(...counts.values())
  const free = AVATARS.filter(a => counts.get(a) === least)
  return free[taken.length % free.length]
}
