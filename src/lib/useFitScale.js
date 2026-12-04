import { useEffect, useState } from 'react'

// Scales the phone mock-up down so it always fits the window (used in the presenter view).
export function useFitScale(enabled) {
  const calc = () => (enabled ? Math.min(1, (window.innerHeight - 24) / 760, (window.innerWidth - 16) / 372) : 1)
  const [scale, setScale] = useState(calc)
  useEffect(() => {
    const onResize = () => setScale(enabled ? Math.min(1, (window.innerHeight - 24) / 760, (window.innerWidth - 16) / 372) : 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [enabled])
  return scale
}
