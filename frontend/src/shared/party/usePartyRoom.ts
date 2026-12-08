import { useCallback, useEffect, useState } from 'react'
import { api } from '../http/client'
import { socketBase } from '../http/endpoints'
import { createGameSocket } from '../realtime'

export type PartyPlayer = { id: string; name: string; connected: boolean }
export type HostEnvelope<H> = { roster: { players: PartyPlayer[] }; game: H; serverTime: number }
export type PlayerEnvelope<P> = { me: { id: string; name: string }; game: P; serverTime: number }
export function usePartyRoom<H, P>({ slug, code, token, role }: { slug: string; code: string; token: string; role: 'host' | 'player' }) {
  type Snapshot = { key: string; envelope: HostEnvelope<H> | PlayerEnvelope<P> | null; serverOffset: number; connected: boolean; error: string }
  const key = `${slug}/${code}/${role}/${token}`
  const [snapshot, setSnapshot] = useState<Snapshot>({ key: '', envelope: null, serverOffset: 0, connected: false, error: '' })
  useEffect(() => {
    if (!token || !code) return
    let active = true, received = false
    const update = (patch: Partial<Snapshot>) => {
      if (active) setSnapshot(old => ({ ...(old.key === key ? old : { envelope: null, serverOffset: 0, connected: false, error: '' }), ...patch, key }))
    }
    const receive = (packet: HostEnvelope<H> | PlayerEnvelope<P>) => {
      if (!active) return
      received = true; update({ envelope: packet, serverOffset: packet.serverTime - Date.now(), error: '' })
    }
    const socket = createGameSocket(`${socketBase()}/${slug}`, { path: `/${slug}-socket`, auth: { code, token }, autoConnect: false })
    socket.on(`party:${role}`, receive)
    socket.on('connect', () => update({ connected: true, error: '' }))
    socket.on('disconnect', () => update({ connected: false }))
    socket.on('connect_error', err => update({ connected: false, error: Array.from(err.message).every(c => c.charCodeAt(0) < 128) ? 'Không kết nối được phòng chơi. Đang thử lại…' : err.message }))
    socket.connect()
    void api<HostEnvelope<H> | PlayerEnvelope<P>>(`/api/${slug}/rooms/${encodeURIComponent(code)}`, { headers: { 'x-party-token': token } })
      .then(packet => { if (!received) receive(packet) })
      .catch(err => { if (!received) update({ error: err instanceof Error ? err.message : 'Không tải được phòng chơi.' }) })
    return () => { active = false; socket.removeAllListeners(); socket.disconnect() }
  }, [slug, code, token, role, key])
  const act = useCallback((action: unknown) => api<{ ok: true }>(`/api/${slug}/rooms/${encodeURIComponent(code)}/action`, { body: action, headers: { 'x-party-token': token } }), [slug, code, token])
  return { envelope: snapshot.key === key ? snapshot.envelope : null, serverOffset: snapshot.key === key ? snapshot.serverOffset : 0, connected: snapshot.key === key && snapshot.connected, error: snapshot.key === key ? snapshot.error : '', act }
}
