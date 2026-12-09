import { useEffect, useState } from 'react'
/** Animation clock on the server timeline; runs only while `active`. */
export function useServerNow(active: boolean, serverOffset: number) {
  const [now, setNow] = useState(() => Date.now() + serverOffset)
  useEffect(() => {
    if (!active) return
    let frame = 0
    const loop = () => { setNow(Date.now() + serverOffset); frame = requestAnimationFrame(loop) }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [active, serverOffset])
  return now
}
