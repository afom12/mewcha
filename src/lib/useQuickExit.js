import { useEffect, useRef } from 'react'

// Quick exit: three ways to instantly leave the hidden area.
//  - triple-tap anywhere on the screen
//  - shake the phone (DeviceMotion, real phones only)
//  - press Escape (handy when demoing on a laptop)
export function useQuickExit(targetRef, onExit, enabled) {
  const taps = useRef([])
  const cb = useRef(onExit)
  useEffect(() => { cb.current = onExit }, [onExit])

  useEffect(() => {
    if (!enabled) return
    const el = targetRef.current
    const onPointer = (e) => {
      // Only taps on empty space count, so quickly answering questions never kicks her out.
      if (e.target.closest('button, input, textarea, select, a, label')) { taps.current = []; return }
      const now = Date.now()
      taps.current = [...taps.current.filter((t) => now - t < 650), now]
      if (taps.current.length >= 3) { taps.current = []; cb.current() }
    }
    const onKey = (e) => { if (e.key === 'Escape') cb.current() }
    let last = 0
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity
      if (!a) return
      const force = Math.abs(a.x ?? 0) + Math.abs(a.y ?? 0) + Math.abs(a.z ?? 0)
      if (force > 38 && Date.now() - last > 1000) { last = Date.now(); cb.current() }
    }
    el?.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    window.addEventListener('devicemotion', onMotion)
    return () => {
      el?.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('devicemotion', onMotion)
    }
  }, [enabled, targetRef])
}
