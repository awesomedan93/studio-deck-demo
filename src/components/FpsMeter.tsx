import { useEffect, useState } from "react"

/**
 * Frame-rate readout, off unless the URL carries `?fps`.
 *
 * Here because the deck felt slow on a machine that could not be profiled
 * from here: rather than guess at causes, this reports what that machine
 * actually sees. Hidden from anyone who has not asked for it, so it costs a
 * client viewing the deck nothing.
 */
export function FpsMeter() {
  const [on] = useState(() => new URLSearchParams(location.search).has("fps"))
  const [s, setS] = useState({ fps: 0, worst: 0, janky: 0 })

  useEffect(() => {
    if (!on) return
    let raf = 0
    let last = performance.now()
    let frames: number[] = []
    let janky = 0
    let worst = 0

    const tick = () => {
      const now = performance.now()
      const dt = now - last
      last = now
      // Ignore the first frame after a tab wakes, which is not a dropped frame.
      if (dt < 1000) {
        frames.push(dt)
        if (dt > 33) janky++
        if (dt > worst) worst = dt
      }
      if (frames.length >= 30) {
        const sorted = [...frames].sort((a, b) => a - b)
        setS({
          fps: Math.round(1000 / sorted[sorted.length >> 1]),
          worst: Math.round(worst),
          janky,
        })
        frames = []
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on])

  if (!on) return null

  const bad = s.fps > 0 && s.fps < 50
  return (
    <div
      className="pointer-events-none fixed right-3 bottom-3 z-[200] rounded-lg bg-ink px-3 py-2 font-display text-[13px] tabular-nums text-ink-950"
      style={{ background: bad ? "#ff4e1d" : "#0a0a0a" }}
    >
      {s.fps} fps · worst {s.worst}ms · {s.janky} dropped
    </div>
  )
}
