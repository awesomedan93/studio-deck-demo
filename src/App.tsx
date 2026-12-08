import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { PALETTES, PROJECTS, type Palette, type Project } from "./data/projects"
import { Backdrop } from "./components/Backdrop"
import { Cursor } from "./components/Cursor"
import { Library } from "./components/Library"
import { Peek } from "./components/Peek"
import { Present } from "./components/Present"
import { SelectionDock } from "./components/SelectionDock"
import { FpsMeter } from "./components/FpsMeter"
import { TextProvider } from "./i18n/text"

export default function App() {
  return (
    <TextProvider>
      <Deck />
    </TextProvider>
  )
}

function Deck() {
  
  const projects = PROJECTS

  const [selected, setSelected] = useState<string[]>([])
  const [peek, setPeek] = useState<Project | null>(null)
  const [presenting, setPresenting] = useState(false)
  const [palette, setPalette] = useState<Palette>(PALETTES[0])

  const byId = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects])
  const deck = useMemo(
    () => selected.map((id) => byId.get(id)!).filter(Boolean),
    [selected, byId],
  )

  const toggle = useCallback((id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }, [])

  const onHover = useCallback((p: Project) => setPalette(p.palette), [])

  /* Once the deck has covered the library, take the library and the backdrop
     out of the paint entirely. At `opacity: 0` they were still being
     composited every frame — and the library was being composited through a
     20px blur, with 146 photographs inside it. Nothing of that is visible
     under an opaque full-screen deck; all it did was make the slides stutter. */
  const [stageClear, setStageClear] = useState(false)
  // Put it back before the return animation runs, not after.
  if (stageClear && !presenting) setStageClear(false)
  /* Driven by a timer rather than the animation's completion. If that
     animation ever stalls — a backgrounded tab, an interrupted transition —
     `onAnimationComplete` never fires and the library keeps painting behind
     the deck for the whole presentation, which is the bug this is here to
     prevent. A timeout always fires. */
  useEffect(() => {
    if (!presenting) return
    const t = setTimeout(() => setStageClear(true), 650)
    return () => clearTimeout(t)
  }, [presenting])

  return (
    <MotionConfig reducedMotion="user">
      <Backdrop palette={palette} hidden={stageClear} />
      <FpsMeter />
      <Cursor />

      {/* Library stays mounted behind the deck so scroll position survives */}
      <motion.main
        animate={{
          scale: presenting ? 0.94 : 1,
          opacity: presenting ? 0 : 1,
          filter: presenting ? "blur(20px)" : "blur(0px)",
        }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
        style={{
          pointerEvents: presenting ? "none" : "auto",
          display: stageClear ? "none" : undefined,
        }}
      >
        <Library
          projects={projects}
          selected={selected}
          onToggle={toggle}
          onPeek={setPeek}
          onHover={onHover}
          onSelectMany={setSelected}
        />
      </motion.main>

      <SelectionDock
        deck={deck}
        onReorder={setSelected}
        onRemove={toggle}
        onClear={() => setSelected([])}
        onPresent={() => setPresenting(true)}
      />

      <Peek
        project={peek}
        selected={peek ? selected.includes(peek.id) : false}
        onClose={() => setPeek(null)}
        onToggle={toggle}
      />

      <AnimatePresence>
        {presenting && deck.length > 0 && (
          <Present
            deck={deck}
            onExit={() => setPresenting(false)}
            onPaletteChange={setPalette}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
