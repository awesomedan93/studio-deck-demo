import { motion, useSpring } from "motion/react"
import { ArrowUpRight, Banknote, MapPin, Timer, Trophy } from "lucide-react"
import { useEffect } from "react"
import { subline, type Project } from "../data/projects"
import { CountUp } from "./CountUp"
import { useProjectFrames } from "../lib/carousel"
import { ProjectArt } from "./ProjectArt"
import { useText } from "../i18n/useText"
import { SplitText } from "./SplitText"

type Props = { project: Project; position: string; total: number }

/** One project, full-bleed. Art parallaxes against the pointer; copy springs in. */
export function Slide({ project, position, total }: Props) {
  const tx = useSpring(0, { stiffness: 60, damping: 18 })
  const ty = useSpring(0, { stiffness: 60, damping: 18 })

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      tx.set((e.clientX / window.innerWidth - 0.5) * -46)
      ty.set((e.clientY / window.innerHeight - 0.5) * -32)
    }
    window.addEventListener("pointermove", onMove)
    return () => window.removeEventListener("pointermove", onMove)
  }, [tx, ty])

  const { t } = useText()

  /* The slide drives the run so the dots below can live outside the parallax
     layer the art is painted into — that layer is scaled past the viewport. */
  const { frame, go, count, isClip, still } = useProjectFrames(project, { keys: true })

  // Never print the same paragraph twice: `summary` is usually a clamp of
  // `blurb`, so the body only earns its place when it says something else.
  const body =
    project.solution && project.solution !== project.summary
      ? project.solution
      : project.blurb !== project.summary
        ? project.blurb
        : ""

  return (
    <div className="relative grid h-full w-full grid-rows-[1fr_auto] overflow-hidden lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] lg:grid-rows-1">
      {/* ——— Copy ——— */}
      <div className="relative z-10 flex flex-col justify-center gap-7 px-7 pt-20 pb-6 md:px-14 lg:py-20 lg:pr-10 xl:px-24">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
          className="flex flex-wrap items-center gap-3"
        >
          <span
            className="rounded-full px-3 py-1 text-[13px] font-medium tracking-[0.1em] uppercase"
            style={{ background: `${project.palette.via}24`, color: "#0a0a0a" }}
          >
            {project.category}
          </span>
          <span className="text-[13px] font-medium tracking-[0.1em] text-ink/40 uppercase tabular-nums">
            {position} / {total}
          </span>
          {project.award && (
            <span className="flex items-center gap-1.5 text-[13px] font-medium tracking-[0.1em] text-amber-200/80 uppercase">
              <Trophy className="size-3" /> {project.award}
            </span>
          )}
        </motion.div>

        <div>
          <p className="mb-3 text-[15px] font-medium tracking-[0.16em] text-ink/50 uppercase">
            <SplitText text={project.client} by="char" stagger={0.016} blur={false} />
          </p>
          <h2 className="font-display text-[clamp(2.1rem,5.2vw,4.6rem)] leading-[0.94] font-medium tracking-[-0.035em]">
            <SplitText text={subline(project)} by="word" stagger={0.05} delay={0.1} />
          </h2>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.6 }}
            className="mt-5 line-clamp-3 max-w-lg shrink-0 text-pretty font-serif text-xl leading-snug text-ink/70 italic [@media(min-height:860px)]:line-clamp-4 md:text-2xl"
          >
            {project.summary}
          </motion.p>
        </div>

        {/* The italic line above is the brief; this is the response to it.
            Sources that keep only one body field fall back to repeating
            neither — the paragraph simply does not render. */}
        {body && (
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.58, duration: 0.6 }}
            /* Clamped: a CMS `solution` field runs to 1274 characters here,
               and a slide that pushes its own footer off the bottom edge is
               worse than one that trails off. The full text is in the preview
               sheet, which scrolls. */
            className="line-clamp-4 max-w-lg shrink-0 text-pretty text-sm leading-relaxed text-ink/50 [@media(min-height:860px)]:line-clamp-6 [@media(min-height:1000px)]:line-clamp-[9] md:text-base"
          >
            {body}
          </motion.p>
        )}

        {/* Metrics — absent on most real projects, so the row disappears
            rather than leaving a gap under the copy. */}
        {project.metrics.length > 0 && (
        <div className="flex flex-wrap gap-x-10 gap-y-5">
          {project.metrics.map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 22, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 0.7 + i * 0.12, type: "spring", stiffness: 200, damping: 24 }}
            >
              <p className="font-display text-[clamp(1.8rem,3.4vw,2.9rem)] leading-none font-semibold tracking-tight">
                <CountUp
                  to={m.value}
                  prefix={m.prefix}
                  suffix={m.suffix}
                  delay={0.75 + i * 0.12}
                />
              </p>
              <p className="mt-1.5 text-[13px] font-medium tracking-[0.1em] text-ink/40 uppercase">
                {m.label}
              </p>
            </motion.div>
          ))}
        </div>
        )}

        {/* Footer meta */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.05, duration: 0.6 }}
          className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-ink/8 pt-5 text-[13px] font-medium tracking-[0.06em] text-ink/40 uppercase"
        >
          {project.duration && (
            <span className="flex items-center gap-1.5">
              <Timer className="size-3" /> {project.duration}
            </span>
          )}
          {project.location && (
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3" /> {project.location}
            </span>
          )}
          {project.price && (
            <span className="flex items-center gap-1.5">
              <Banknote className="size-3" /> {project.price}
            </span>
          )}
          {project.discipline.length > 0 && (
            <span>{project.discipline.join(" \u00b7 ")}</span>
          )}
          <span className="flex items-center gap-1 text-ink/55">
            {project.year} <ArrowUpRight className="size-3" />
          </span>
        </motion.div>
      </div>

      {/* ——— Key art ——— */}
      <div className="relative min-h-[34vh] overflow-hidden lg:min-h-0">
        {/* Two layers on purpose. The reveal owns clip-path, the parallax owns
            the transform. They were on one element before, with the pointer
            writing a raw `transform` string while Motion animated `scale` —
            both set the same property every frame, which is what made the art
            flicker. The dark background keeps the clip edge from flashing a
            hairline of whatever is behind it. */}
        <motion.div
          className="absolute inset-0 overflow-hidden bg-ink-950"
          initial={{ clipPath: "inset(0% 0% 0% 100%)" }}
          animate={{ clipPath: "inset(0% -1% 0% -1%)" }}
          transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
          style={{ willChange: "clip-path" }}
        >
        <motion.div
          className="absolute inset-0"
          style={{ x: tx, y: ty }}
          initial={{ scale: 1.3 }}
          animate={{ scale: 1.12 }}
          transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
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
        </motion.div>

        {/* Feather the art into the copy column on both axes. Lighter than it
            was: on a dark page these edges read as shadow, but on cream they
            are a veil, and at the old weights they bleached the photograph. */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/8 to-transparent lg:via-ink-950/20" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/45 via-transparent to-ink-950/20" />

        {/* Frame indicators — a quiet count of what is left to show, and a way
            to jump to a shot when someone in the room asks about it. */}
        {count > 1 && (
          <div className="absolute bottom-6 left-6 flex max-w-[55%] flex-wrap items-center gap-1.5 md:bottom-10 md:left-10">
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                onClick={() => go(i)}
                data-cursor
                aria-label={t("pres.photo", { n: i + 1, total: count })}
                className="group/dot cursor-none p-1"
              >
                <span
                  className={`block h-1 rounded-full transition-all duration-300 group-hover/dot:bg-ink ${
                    i === frame ? "w-8 bg-ink" : "w-3 bg-ink/40"
                  }`}
                />
              </button>
            ))}
          </div>
        )}

        {/* Floating tag stack */}
        <div className="absolute right-6 bottom-6 flex max-w-[72%] flex-wrap justify-end gap-2 md:right-10 md:bottom-10">
          {project.tags.map((tag, i) => (
            <motion.span
              key={tag}
              initial={{ opacity: 0, y: 16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                delay: 0.9 + i * 0.07,
                type: "spring",
                stiffness: 320,
                damping: 24,
              }}
              className="rounded-full border border-ink/15 bg-ink-950/50 px-3 py-1.5 text-[13px] font-medium tracking-[0.08em] text-ink/80 uppercase backdrop-blur-md"
            >
              {tag}
            </motion.span>
          ))}
        </div>

        {/* Oversized ghost numeral, anchors the composition */}
        <motion.span
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 0.09, x: 0 }}
          transition={{ delay: 0.3, duration: 1 }}
          className="pointer-events-none absolute -top-6 right-2 font-display text-[22vw] leading-none font-semibold tracking-tighter text-ink select-none lg:text-[16vw]"
        >
          {position}
        </motion.span>
      </div>
    </div>
  )
}
