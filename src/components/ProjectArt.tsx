import { motion } from "motion/react"
import { memo, useId } from "react"
import type { Motif, Palette } from "../data/projects"
import { useCarousel, useShots } from "../lib/carousel"
import { mulberry32 } from "../lib/random"

type Props = {
  seed: number
  palette: Palette
  motif: Motif
  /** Real photography, when the source has it. Sits under the gradient. */
  image?: string
  /** Looping clip, shown in place of the still while `playing`. */
  video?: string
  /** The rest of the shoot. Cycled through, after `image`. */
  gallery?: string[]
  /** Advance through the gallery on a timer. */
  cycle?: boolean
  /** How long each frame holds. Cards flick; slides linger. */
  cycleMs?: number
  /** Frame to show, when the parent drives the carousel (slides do, so their
      indicators can live outside this component's transformed layer). */
  frame?: number
  /** Cards pass their hover state; slides pass true. */
  playing?: boolean
  /** Scales stroke weights so the same artwork reads well at card and slide size. */
  dense?: boolean
  className?: string
}

/**
 * Procedural key art. Every project gets a unique composition derived from its
 * index, so the library looks photographed rather than templated — and nothing
 * depends on an image file or a network round-trip.
 */
export const ProjectArt = memo(function ProjectArt({
  seed,
  palette,
  motif,
  image,
  video,
  gallery,
  cycle = false,
  cycleMs = 4200,
  frame: controlled,
  playing = false,
  dense = false,
  className = "",
}: Props) {
  const rand = mulberry32(seed * 2654435761)
  const r = () => rand()
  const sw = dense ? 1.4 : 2.6
  /* Unique per mounted instance, not per project. Keying the gradient ids on
     the index meant a slide and the library card for the same project both
     defined `a10-bg`; `url(#a10-bg)` then resolved to whichever came first in
     the document — the hidden library copy — and the slide painted nothing.
     Invisible while every project had a photograph over the gradient. */
  const uid = `a${useId().replace(/[^a-zA-Z0-9]/g, "")}`

  const shots = useShots(image, gallery)
  // A playing clip replaces the still, but keeps the wash and the marks above it.
  const clipVisible = !!video && playing
  // Uncontrolled (cards) run their own timer; controlled (slides) follow the parent.
  const self = useCarousel(shots, { enabled: cycle && controlled === undefined && !clipVisible, cycleMs })
  const frame = controlled ?? self.frame
  const showMedia = shots.length > 0 || clipVisible
  /* Hold every frame only where the art actually moves through them. */
  const stacked = (cycle || controlled !== undefined) && shots.length > 1

  const shapes: React.ReactNode[] = []

  if (motif === "rings") {
    const cx = 30 + r() * 40
    const cy = 30 + r() * 40
    for (let i = 0; i < 9; i++) {
      shapes.push(
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={6 + i * (4 + r() * 3)}
          fill="none"
          stroke="#fff"
          strokeOpacity={0.5 - i * 0.045}
          strokeWidth={sw * 0.4}
        />,
      )
    }
  } else if (motif === "grid") {
    const step = 7 + Math.floor(r() * 6)
    for (let x = step; x < 100; x += step) {
      for (let y = step; y < 100; y += step) {
        const on = r() > 0.55
        if (!on) continue
        shapes.push(
          <rect
            key={`${x}-${y}`}
            x={x - step * 0.32}
            y={y - step * 0.32}
            width={step * 0.64}
            height={step * 0.64}
            fill="#fff"
            fillOpacity={0.06 + r() * 0.28}
            rx={r() > 0.7 ? step * 0.32 : 1}
          />,
        )
      }
    }
  } else if (motif === "arcs") {
    for (let i = 0; i < 7; i++) {
      const rad = 14 + i * 11
      const start = r() * 360
      const sweep = 60 + r() * 180
      const a0 = (start * Math.PI) / 180
      const a1 = ((start + sweep) * Math.PI) / 180
      const x0 = 50 + rad * Math.cos(a0)
      const y0 = 50 + rad * Math.sin(a0)
      const x1 = 50 + rad * Math.cos(a1)
      const y1 = 50 + rad * Math.sin(a1)
      shapes.push(
        <path
          key={i}
          d={`M ${x0} ${y0} A ${rad} ${rad} 0 ${sweep > 180 ? 1 : 0} 1 ${x1} ${y1}`}
          fill="none"
          stroke="#fff"
          strokeOpacity={0.18 + r() * 0.4}
          strokeWidth={sw * (0.4 + r())}
          strokeLinecap="round"
        />,
      )
    }
  } else if (motif === "bars") {
    const n = 9 + Math.floor(r() * 9)
    const w = 100 / n
    for (let i = 0; i < n; i++) {
      const h = 14 + r() * 76
      shapes.push(
        <rect
          key={i}
          x={i * w + w * 0.18}
          y={100 - h}
          width={w * 0.64}
          height={h}
          fill="#fff"
          fillOpacity={0.08 + r() * 0.3}
          rx={w * 0.32}
        />,
      )
    }
  } else if (motif === "waves") {
    for (let i = 0; i < 8; i++) {
      const y = 12 + i * 11
      const amp = 4 + r() * 11
      shapes.push(
        <path
          key={i}
          d={`M -5 ${y} Q 20 ${y - amp} 40 ${y} T 85 ${y} T 130 ${y}`}
          fill="none"
          stroke="#fff"
          strokeOpacity={0.14 + r() * 0.3}
          strokeWidth={sw * 0.45}
        />,
      )
    }
  } else if (motif === "orbit") {
    shapes.push(
      <circle key="c" cx={50} cy={50} r={8 + r() * 6} fill="#fff" fillOpacity={0.5} />,
    )
    for (let i = 0; i < 5; i++) {
      const rad = 18 + i * 9
      const ang = r() * Math.PI * 2
      shapes.push(
        <ellipse
          key={`e${i}`}
          cx={50}
          cy={50}
          rx={rad}
          ry={rad * (0.26 + r() * 0.5)}
          fill="none"
          stroke="#fff"
          strokeOpacity={0.22 + r() * 0.26}
          strokeWidth={sw * 0.36}
          transform={`rotate(${(ang * 180) / Math.PI} 50 50)`}
        />,
        <circle
          key={`d${i}`}
          cx={50 + rad * Math.cos(ang)}
          cy={50 + rad * 0.4 * Math.sin(ang)}
          r={1.4 + r() * 2.2}
          fill="#fff"
          fillOpacity={0.8}
        />,
      )
    }
  } else {
    for (let i = 0; i < 5; i++) {
      shapes.push(
        <path
          key={i}
          d={`M ${r() * 100} ${r() * 100} C ${r() * 100} ${r() * 100}, ${r() * 100} ${r() * 100}, ${r() * 100} ${r() * 100}`}
          fill="none"
          stroke="#fff"
          strokeOpacity={0.2 + r() * 0.35}
          strokeWidth={sw * (0.5 + r() * 1.4)}
          strokeLinecap="round"
        />,
      )
    }
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* The clip only mounts once it is wanted: 147 cards each decoding a
          video on load would stall the grid. Posters cover the gap. */}
      {video && playing && (
        <video
          src={video}
          poster={image}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {/* Every frame is mounted and left mounted, each fading between 0 and 1.
          A cross-fade built on mount/unmount dipped to the background between
          photos — both images sat near zero on the same frame — and the
          incoming one could still be decoding. Stacking costs a few <img>
          elements and removes both problems.

          Cards only stack once they are cycling: 146 cards holding every shot
          would be 698 images in the grid. */}
      {!clipVisible &&
        shots.map((shot, i) => {
          /* A window, not the whole shoot: a fade only ever runs between
             neighbouring frames, and two slides are mounted during a
             transition — holding a dozen full-size layers each is what the
             compositor has to carry. */
          const near = stacked
            ? Math.abs(i - frame) <= 1 || Math.abs(i - frame) === shots.length - 1
            : i === 0
          if (!near) return null
          return (
            <motion.img
              key={shot}
              src={shot}
              alt=""
              aria-hidden
              decoding="async"
            loading="lazy"
              initial={false}
              animate={{ opacity: !stacked || i === frame ? 1 : 0 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 h-full w-full object-cover"
              style={{ filter: "saturate(0.85)" }}
            />
          )
        })}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.from} />
            <stop offset="55%" stopColor={palette.via} />
            <stop offset="100%" stopColor={palette.to} />
          </linearGradient>
          <radialGradient id={`${uid}-glow`} cx="30%" cy="22%" r="70%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* With a photograph the gradient becomes a wash over it and the drawn
            marks step back, so real work leads while the palette still carries
            the project's identity through the grid. */}
        {showMedia ? (
          <>
            {/* These weights were set when the gradient *was* the artwork. Over
                a photograph the same wash leaves it hazy, so the tint is now a
                hint of the palette rather than a coat of it, and the drawn
                marks drop almost out — the photograph is the subject. */}
            <rect
              width="100"
              height="100"
              fill={`url(#${uid}-bg)`}
              fillOpacity="0.2"
              style={{ mixBlendMode: "overlay" }}
            />
            <rect width="100" height="100" fill={`url(#${uid}-glow)`} fillOpacity="0.14" />
            <g opacity={0.1}>{shapes}</g>
            <rect width="100" height="100" fill="#05060a" fillOpacity="0.06" />
          </>
        ) : (
          <>
            <rect width="100" height="100" fill={`url(#${uid}-bg)`} />
            <rect width="100" height="100" fill={`url(#${uid}-glow)`} />
            <g>{shapes}</g>
            <rect width="100" height="100" fill="#05060a" fillOpacity="0.12" />
          </>
        )}
      </svg>

    </div>
  )
})
