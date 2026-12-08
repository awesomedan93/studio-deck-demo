import { useEffect, useMemo, useState } from "react"
import { useReducedMotion } from "motion/react"

/**
 * Which stills a project can show, hero first.
 *
 * Deduped, because a CMS gallery usually repeats the featured image, and a
 * carousel that shows the same frame twice in a row looks broken.
 */
export function useShots(image?: string, gallery?: string[]) {
  return useMemo(() => {
    const all = [image, ...(gallery ?? [])].filter((x): x is string => !!x)
    return [...new Set(all)]
  }, [image, gallery])
}

type Options = {
  /** Run the timer. False leaves the hero frame up. */
  enabled: boolean
  /** How long each frame holds. Cards flick; slides linger. */
  cycleMs?: number
  /** Bind ↑/↓ to step frames. Only the slide's hero should. */
  keys?: boolean
}

/**
 * The frame state behind the key art.
 *
 * It lives in a hook rather than inside ProjectArt because a slide's frame
 * indicators have to render *outside* the parallax layer the art sits in —
 * that layer is scaled past the viewport, so anything drawn at the bottom of
 * it lands off-screen. The slide owns the state and hands the frame down.
 */
export function useCarousel(shots: string[], { enabled, cycleMs = 4200, keys = false }: Options) {
  const [frame, setFrame] = useState(0)
  /* Once someone steps a frame themselves they have taken over; the timer
     stops rather than pulling the picture away mid-sentence. */
  const [manual, setManual] = useState(false)
  const reduced = useReducedMotion()

  /* Back to the hero, and back under the timer, whenever the project changes
     under us. Adjusted during render so no frame is ever painted against the
     previous project's index. */
  const [seen, setSeen] = useState(shots)
  if (seen !== shots) {
    setSeen(shots)
    setFrame(0)
    setManual(false)
  }

  useEffect(() => {
    if (!enabled || manual || reduced || shots.length < 2) return
    const t = setInterval(() => setFrame((f) => (f + 1) % shots.length), cycleMs)
    return () => clearInterval(t)
  }, [enabled, manual, reduced, shots.length, cycleMs])

  /* ↑ and ↓ step the shoot, leaving ← and → to move between projects. */
  useEffect(() => {
    if (!keys || shots.length < 2) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
      e.preventDefault()
      setManual(true)
      setFrame((f) =>
        e.key === "ArrowDown" ? (f + 1) % shots.length : (f - 1 + shots.length) % shots.length,
      )
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [keys, shots.length])

  // Fetch the next frame early so a cross-fade never lands on a blank.
  useEffect(() => {
    if (shots.length < 2) return
    const next = shots[(frame + 1) % shots.length]
    if (next.endsWith(".mp4")) return
    new Image().src = next
  }, [frame, shots])

  const go = (i: number) => {
    setManual(true)
    setFrame(i)
  }

  return { frame, go, count: shots.length }
}


/**
 * The full run for one project: the clip first where there is one, then every
 * still. Without this the 44 projects that lead with a clip would loop it
 * forever and never reach their photographs.
 *
 * Returns what the key art should show right now, so Slide and Peek stay
 * identical and the indicators can be drawn wherever they fit.
 */
export function useProjectFrames(
  { image, video, gallery }: { image?: string; video?: string; gallery?: string[] },
  { keys = false }: { keys?: boolean } = {},
) {
  const stills = useShots(image, gallery)
  const sequence = useMemo(
    () => (video ? [video, ...stills] : stills),
    [video, stills],
  )

  const onClip = !!video
  // A clip gets longer than a still: it has something to play through.
  const [held, setHeld] = useState(9000)
  const { frame, go, count } = useCarousel(sequence, { enabled: true, cycleMs: held, keys })

  const isClip = onClip && frame === 0
  const next = isClip ? 9000 : 4200
  if (held !== next) setHeld(next)

  return {
    frame,
    go,
    count,
    isClip,
    /** Also the clip's poster while the clip is the frame. */
    still: stills[onClip ? frame - 1 : frame] ?? image,
  }
}
