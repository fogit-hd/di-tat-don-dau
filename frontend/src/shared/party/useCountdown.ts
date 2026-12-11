import { useEffect, useState } from 'react'
export function useCountdown(deadline: number | null | undefined, serverOffset: number, remainingMs?: number | null) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (deadline == null) return
    const firstTick = window.setTimeout(() => setNow(Date.now()), 0)
    const timer = window.setInterval(() => setNow(Date.now()), 100)
    return () => { window.clearTimeout(firstTick); window.clearInterval(timer) }
  }, [deadline])
  return Math.max(0, Math.ceil((deadline == null ? remainingMs ?? 0 : deadline - (now + serverOffset)) / 1000))
}
