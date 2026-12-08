import { AnimatePresence, motion } from "motion/react"
import { Check, Plus, X } from "lucide-react"
import { subline, type Project } from "../data/projects"
import { CountUp } from "./CountUp"
import { useProjectFrames } from "../lib/carousel"
import { ProjectArt } from "./ProjectArt"
import { useText } from "../i18n/useText"
import { SplitText } from "./SplitText"

type Props = {
  project: Project | null
  selected: boolean
  onClose: () => void
  onToggle: (id: string) => void
}

/** Quick-look sheet — the detail you'd want before committing a slide. */
export function Peek({ project, selected, onClose, onToggle }: Props) {
  /* Called unconditionally with an empty project while the sheet is closed —
     the run is all-optional, so there is nothing to guard. */
  const { t } = useText()
  const { isClip, still } = useProjectFrames(project ?? {})

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] grid place-items-center bg-ink-950/70 p-4 backdrop-blur-xl md:p-10"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 70, scale: 0.94, opacity: 0, filter: "blur(16px)" }}
            animate={{ y: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 50, scale: 0.96, opacity: 0, filter: "blur(10px)" }}
            transition={{ type: "spring", stiffness: 230, damping: 26 }}
            /* The rows have to be allowed to shrink as well as the column:
               an `auto` grid row takes its content's height, so the copy
               pushed past max-h and got clipped no matter what the column
               said. `minmax(0,1fr)` lets the row cap at the sheet height,
               which is what finally hands the overflow to the scroller. */
            className="glass relative grid max-h-[90vh] w-full max-w-7xl grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[32px] md:grid-cols-[minmax(0,40fr)_minmax(0,60fr)] md:grid-rows-[minmax(0,1fr)]"
          >
            <div className="relative min-h-56 overflow-hidden">
              <motion.div
                className="absolute inset-0"
                initial={{ scale: 1.25 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              >
                <ProjectArt
                  seed={project.index}
                  palette={project.palette}
                  motif={project.motif}
                  image={still}
                  video={project.video}
                  playing={isClip}
                  className="h-full w-full"
                />
              </motion.div>
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 to-transparent md:bg-gradient-to-r" />
              <span className="absolute top-5 left-6 text-[13px] font-medium tracking-[0.12em] text-ink/80 tabular-nums">
                {String(project.index).padStart(3, "0")} · {project.palette.name}
              </span>
            </div>

            {/* min-h-0 is load-bearing: without it a grid item takes its
                content's height, overflow-y-auto never engages, and the
                parent's overflow-hidden silently cuts the copy off.
                overscroll-contain keeps the page behind from scrolling once
                this reaches its end. */}
            <div className="min-h-0 overflow-y-auto overscroll-contain p-7 md:p-10">
              <p className="text-[13px] font-medium tracking-[0.12em] text-ink/45 uppercase">
                {project.category} · {project.year}
              </p>
              <h3 className="mt-3 font-display text-3xl leading-tight font-medium tracking-tight md:text-4xl">
                <SplitText text={project.client} by="word" stagger={0.05} />
              </h3>
              <p className="mt-1.5 font-serif text-xl text-ink/60 italic">
                {subline(project)}
              </p>

              {/* The full three acts, each labelled, where there is room. */}
              <div className="mt-6 space-y-4">
                {(
                  [
                    [t("peek.challenge"), project.blurb],
                    [t("peek.solution"), project.solution],
                    [t("peek.results"), project.results],
                  ] as const
                )
                  .filter(([, copy]) => !!copy)
                  .map(([heading, copy]) => (
                    <div key={heading}>
                      <p className="mb-1 text-[13px] font-medium tracking-[0.12em] text-ink/35 uppercase">
                        {heading}
                      </p>
                      <p className="text-sm leading-relaxed text-ink/60">{copy}</p>
                    </div>
                  ))}
              </div>

              {project.metrics.length > 0 && (
              <div className="mt-7 grid grid-cols-3 gap-4 border-y border-ink/8 py-5">
                {project.metrics.map((m, idx) => (
                  <div key={m.label}>
                    <p className="font-display text-2xl font-semibold tracking-tight">
                      <CountUp
                        to={m.value}
                        prefix={m.prefix}
                        suffix={m.suffix}
                        delay={0.2 + idx * 0.1}
                      />
                    </p>
                    <p className="mt-1 text-[13px] leading-tight font-medium tracking-[0.08em] text-ink/40 uppercase">
                      {m.label}
                    </p>
                  </div>
                ))}
              </div>
              )}

              <div className="mt-6 flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-ink/12 px-3 py-1 text-[13px] font-medium tracking-[0.08em] text-ink/60 uppercase"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <motion.button
                onClick={() => onToggle(project.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                data-cursor
                className={`mt-8 flex w-full cursor-none items-center justify-center gap-2.5 rounded-2xl py-4 font-display text-sm font-semibold transition-colors ${
                  selected
                    ? "bg-ink/8 text-ink/70 hover:bg-ink/12"
                    : "bg-brand text-ink-950 hover:bg-brand-deep"
                }`}
              >
                {selected ? <Check className="size-4" /> : <Plus className="size-4" />}
                {selected ? t("peek.inDeck") : t("peek.add")}
              </motion.button>
            </div>

            <button
              onClick={onClose}
              data-cursor="Close"
              className="glass absolute top-5 right-5 grid size-10 cursor-none place-items-center rounded-full text-ink/70 hover:text-ink"
              aria-label={t("peek.close")}
            >
              <X className="size-4" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
