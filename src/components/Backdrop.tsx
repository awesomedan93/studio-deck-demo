import { motion, useMotionTemplate, useSpring } from "motion/react"
import { useEffect } from "react"
import type { Palette } from "../data/projects"
import { mulberry32 } from "../lib/random"


/**
 * One nest of topographic contours. Each ring is a circle pushed around by a
 * few sine terms, and successive rings drift slightly off-centre the way real
 * contours wander away from a peak.
 */
function contourNest(
  seed: number,
  cx: number,
  cy: number,
  rings: number,
  step: number,
) {
  const rand = mulberry32(seed)
  const amp = [0.06 + rand() * 0.05, 0.04 + rand() * 0.04, 0.025 + rand() * 0.03]
  const freq = [2 + Math.floor(rand() * 2), 3 + Math.floor(rand() * 3), 5 + Math.floor(rand() * 3)]
  const phase = [rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2]

  const out: { d: string; o: number }[] = []
  for (let i = 0; i < rings; i++) {
    const base = 46 + i * step
    const ox = cx + Math.sin(i * 0.5 + phase[0]) * i * 1.7
    const oy = cy + Math.cos(i * 0.42 + phase[1]) * i * 1.4
    const pts: string[] = []
    const N = 72
    for (let k = 0; k <= N; k++) {
      const th = (k / N) * Math.PI * 2
      const r =
        base *
        (1 +
          amp[0] * Math.sin(freq[0] * th + phase[0]) +
          amp[1] * Math.sin(freq[1] * th + phase[1]) +
          amp[2] * Math.sin(freq[2] * th + phase[2]))
      pts.push(`${(ox + r * Math.cos(th)).toFixed(1)},${(oy + r * Math.sin(th)).toFixed(1)}`)
    }
    out.push({ d: `M${pts.join("L")}Z`, o: 0.9 - (i / rings) * 0.62 })
  }
  return out
}

/* Two peaks, computed once at module load — the field never changes. */
const CONTOURS = [
  ...contourNest(7, 265, 330, 17, 36),
  ...contourNest(23, 980, 905, 14, 40),
]

/**
 * The aurora shell: three drifting colour fields, a pointer-tracked spotlight
 * and a grain plate. Colours are driven by whatever the user is hovering or
 * presenting, so the whole room changes temperature with the work.
 */
export function Backdrop({ palette, hidden = false }: { palette: Palette; hidden?: boolean }) {
  const mx = useSpring(50, { stiffness: 40, damping: 20 })
  const my = useSpring(30, { stiffness: 40, damping: 20 })

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mx.set((e.clientX / window.innerWidth) * 100)
      my.set((e.clientY / window.innerHeight) * 100)
    }
    window.addEventListener("pointermove", onMove)
    return () => window.removeEventListener("pointermove", onMove)
  }, [mx, my])

  const spotlight = useMotionTemplate`radial-gradient(60rem 60rem at ${mx}% ${my}%, ${palette.via}14, transparent 70%)`

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink-950"
      /* Hidden outright while the deck is up: three 150px-blur blobs
         animating behind an opaque overlay cost real frames and show nothing.
         Opacity lives inline because Motion owns these nodes — a utility
         class here is silently overridden, which is how the light theme
         shipped with the dark theme's values. */
      style={{ display: hidden ? "none" : undefined }}
    >
      <motion.div
        className="animate-drift absolute -top-1/3 -left-1/4 h-[80vmax] w-[80vmax] rounded-full blur-[150px]"
        animate={{ backgroundColor: palette.from }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        style={{ opacity: 0.05 }}
      />
      <motion.div
        className="animate-drift absolute -right-1/4 -bottom-1/3 h-[70vmax] w-[70vmax] rounded-full blur-[150px]"
        animate={{ backgroundColor: palette.to }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        style={{ opacity: 0.04, animationDelay: "-9s" }}
      />
      <motion.div
        className="animate-drift absolute top-1/4 left-1/3 h-[55vmax] w-[55vmax] rounded-full blur-[160px]"
        animate={{ backgroundColor: palette.via }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        style={{ opacity: 0.03, animationDelay: "-17s" }}
      />

      <motion.div className="absolute inset-0" style={{ background: spotlight }} />

      {/* Contour nests instead of a ruled grid — the lines wander, so the field
          reads as landscape rather than graph paper */}
      <svg
        viewBox="0 0 1200 1200"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
        className="absolute inset-0 h-full w-full opacity-[0.10]"
        style={{
          maskImage: "radial-gradient(85% 75% at 50% 45%, #000 15%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(85% 75% at 50% 45%, #000 15%, transparent 100%)",
        }}
      >
        {CONTOURS.map((c, i) => (
          <path
            key={i}
            d={c.d}
            fill="none"
            stroke="#0a0a0a"
            strokeOpacity={c.o}
            strokeWidth={1.1}
          />
        ))}
      </svg>
      <div className="grain absolute inset-0 opacity-[0.09] mix-blend-multiply" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink-950/80 via-ink-950/30 to-ink-950/90" />
    </div>
  )
}
