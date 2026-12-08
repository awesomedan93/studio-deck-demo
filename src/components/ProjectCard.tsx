import { motion, useMotionValue, useSpring } from "motion/react"
import { Check, Plus, Sparkle } from "lucide-react"
import { memo, useRef, useState } from "react"

/** Diameter of the hover sheen, in px. */
const SHEEN = 448
import { subline, type Project } from "../data/projects"
import { ProjectArt } from "./ProjectArt"
import { useText } from "../i18n/useText"

type Props = {
  project: Project
  selected: boolean
  order?: number
  onToggle: (id: string) => void
  onPeek: (p: Project) => void
  onHover: (p: Project) => void
}

const SPRING = { stiffness: 240, damping: 26, mass: 0.6 }

export const ProjectCard = memo(function ProjectCard({
  project,
  selected,
  order,
  onToggle,
  onPeek,
  onHover,
}: Props) {
  const { t } = useText()
  const [hovered, setHovered] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Pointer-driven 3D tilt. Raw values feed springs so the card settles
  // instead of snapping back when the pointer leaves.
  const rx = useSpring(0, SPRING)
  const ry = useSpring(0, SPRING)
  /* The sheen used to be a radial-gradient whose *position* was animated.
     Moving a gradient repaints the whole card on every pointer event, which
     cannot be composited. A fixed gradient on a layer that is translated
     instead looks identical and costs a transform. */
  const sheenX = useMotionValue(-SHEEN / 2)
  const sheenY = useMotionValue(-SHEEN / 2)

  function handleMove(e: React.PointerEvent) {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const nx = (e.clientX - r.left) / r.width
    const ny = (e.clientY - r.top) / r.height
    ry.set((nx - 0.5) * 16)
    rx.set((0.5 - ny) * 16)
    sheenX.set(e.clientX - r.left - SHEEN / 2)
    sheenY.set(e.clientY - r.top - SHEEN / 2)
  }

  function reset() {
    rx.set(0)
    ry.set(0)
    setHovered(false)
  }

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 34, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 160, damping: 22 }}
      style={{ perspective: 1200 }}
      className="group relative"
    >
      <motion.div
        ref={ref}
        onPointerMove={handleMove}
        onPointerEnter={() => {
          onHover(project)
          setHovered(true)
        }}
        onPointerLeave={reset}
        onClick={() => onToggle(project.id)}
        data-cursor={selected ? t("card.remove") : t("card.add")}
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onToggle(project.id)
          }
        }}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        whileHover={{ z: 40 }}
        className="relative cursor-none overflow-hidden rounded-3xl border border-ink/10 bg-ink-800/60 outline-none transition-colors duration-500 focus-visible:ring-2 focus-visible:ring-ink/70"
      >
        {/* Key art */}
        <div className="relative aspect-4/3 overflow-hidden">
          <motion.div
            className="absolute inset-0"
            animate={{ scale: selected ? 1.08 : 1 }}
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            <ProjectArt
              seed={project.index}
              palette={project.palette}
              motif={project.motif}
              image={project.thumb ?? project.image}
              video={project.video}
              gallery={project.gallery}
              cycle={hovered}
              cycleMs={1500}
              playing={hovered}
              dense
              className="h-full w-full"
            />
          </motion.div>

          <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/10 to-transparent" />
          <motion.div
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              width: SHEEN,
              height: SHEEN,
              x: sheenX,
              y: sheenY,
              background: "radial-gradient(closest-side, #ff4e1d2e, transparent)",
            }}
          />

          {/* Index + award rail */}
          <div className="absolute top-3 left-4 flex items-center gap-2">
            <span className="text-[13px] font-medium tracking-[0.12em] text-ink/70 tabular-nums">
              {String(project.index).padStart(3, "0")}
            </span>
            {project.featured && (
              <Sparkle className="size-3 text-ink/80" strokeWidth={2.4} />
            )}
          </div>

          {/* Select affordance */}
          <motion.div
            className="absolute top-3 right-3 grid place-items-center rounded-full"
            animate={{
              backgroundColor: selected ? "#ff4e1d" : "#0a0a0a14",
              width: 30,
              height: 30,
            }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
          >
            <motion.div
              key={selected ? "on" : "off"}
              initial={{ scale: 0.3, rotate: selected ? -90 : 0, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 24 }}
            >
              {selected ? (
                <Check className="size-4 text-ink-950" strokeWidth={3} />
              ) : (
                <Plus className="size-4 text-ink/70" strokeWidth={2.4} />
              )}
            </motion.div>
          </motion.div>

          {/* Order badge once it's in the deck */}
          {selected && order != null && (
            <motion.div
              layout
              initial={{ scale: 0, y: 8 }}
              animate={{ scale: 1, y: 0 }}
              className="absolute bottom-3 left-4 rounded-full bg-brand px-2.5 py-1 text-[13px] font-semibold tracking-widest text-ink-950 tabular-nums"
            >
              {t("card.slide", { n: order })}
            </motion.div>
          )}

          {/* Quick-look, keeps the card click free for selection */}
          <motion.button
            onClick={(e) => {
              e.stopPropagation()
              onPeek(project)
            }}
            data-cursor={t("card.preview")}
            initial={false}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            className="absolute right-3 bottom-3 cursor-none rounded-full border border-ink/20 bg-ink-950/60 px-3 py-1.5 text-[13px] font-medium tracking-[0.1em] text-ink/90 uppercase opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100"
          >
            {t("card.preview")}
          </motion.button>
        </div>

        {/* Meta */}
        <div className="space-y-3 p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[1.05rem] leading-tight font-semibold tracking-tight">
              {project.client}
            </h3>
            <span className="text-[13px] text-ink/40 tabular-nums">{project.year}</span>
          </div>
          <p className="line-clamp-1 text-sm text-ink/55">{subline(project)}</p>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[13px] font-medium tracking-[0.1em] text-ink/45 uppercase">
              {project.category}
            </span>
          </div>
        </div>

        {/* Selected outline, drawn on top so it survives the art scale */}
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-3xl"
          animate={{
            boxShadow: selected
              ? `inset 0 0 0 2px #ff4e1d, 0 24px 70px -18px ${project.palette.via}66`
              : "inset 0 0 0 0px #ff4e1d00, 0 0px 0px 0px #0000",
          }}
          transition={{ duration: 0.35 }}
        />
      </motion.div>
    </motion.div>
  )
})
