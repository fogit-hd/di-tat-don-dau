import { api } from '../../shared/http/client'
import { saveHostToken } from '../../shared/party/storage'
export const SLUG = 'that-hay-bia'
export async function createThbRoom(session: string) {
  const room = await api<{ code: string; hostToken: string }>(`/api/${SLUG}/rooms`, { body: {}, hostSession: session })
  saveHostToken(SLUG, room.code, room.hostToken)
  return room.code
}
export function roomCode(code: string | undefined) { return (code || '').trim().toUpperCase() }
