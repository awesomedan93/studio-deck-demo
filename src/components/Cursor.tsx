import { AnimatePresence, motion, useSpring } from "motion/react"
import { useEffect, useState } from "react"

/**
 * Difference-blended cursor ring. It inflates over anything marked
 * `data-cursor`, and shows that element's label inside the ring.
 */
export function Cursor() {
  const x = useSpring(0, { stiffness: 900, damping: 45, mass: 0.4 })
  const y = useSpring(0, { stiffness: 900, damping: 45, mass: 0.4 })
  const [label, setLabel] = useState<string | null>(null)
  const [active, setActive] = useState(false)
  const [visible, setVisible] = useState(false)
  const [down, setDown] = useState(false)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setVisible(true)
      const hit = (e.target as HTMLElement | null)?.closest?.("[data-cursor]") as
        | HTMLElement
        | null
      if (hit) {
        setActive(true)
        const l = hit.dataset.cursor
        setLabel(l && l !== "true" ? l : null)
      } else {
        setActive(false)
        setLabel(null)
      }
    }
    const leave = () => setVisible(false)
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerdown", () => setDown(true))
    window.addEventListener("pointerup", () => setDown(false))
    document.addEventListener("pointerleave", leave)
    return () => {
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", leave)
    }
  }, [x, y])

  const size = label ? 92 : active ? 54 : 18

  return (
    <motion.div
      className="pointer-events-none fixed top-0 left-0 z-[200] hidden mix-blend-difference md:block"
      style={{ x, y }}
      animate={{ opacity: visible ? 1 : 0 }}
    >
      <motion.div
        className="flex items-center justify-center rounded-full bg-ink"
        style={{ translateX: "-50%", translateY: "-50%" }}
        animate={{ width: size, height: size, scale: down ? 0.82 : 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
      >
        <AnimatePresence>
          {label && (
            <motion.span
              className="text-[13px] font-semibold tracking-[0.1em] text-ink-950 uppercase"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}
