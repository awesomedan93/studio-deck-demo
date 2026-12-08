import { AnimatePresence, motion } from "motion/react"
import {
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Keyboard,
  Maximize,
  Pause,
  Play,
  X,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { subline, type Project } from "../data/projects"
import { ProjectArt } from "./ProjectArt"
import { Slide } from "./Slide"
import { useText } from "../i18n/useText"
import { SplitText } from "./SplitText"

type Props = {
  deck: Project[]
  onExit: () => void
  onPaletteChange: (p: Project["palette"]) => void
}

const AUTOPLAY_MS = 7000

/* Slide index 0 is the cover; deck.length + 1 is the closing card. */
export function Present({ deck, onExit, onPaletteChange }: Props) {
  const { t } = useText()
  const total = deck.length + 2
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [overview, setOverview] = useState(false)
  const [hintsOpen, setHintsOpen] = useState(false)
  const shellRef = useRef<HTMLDivElement>(null)
  const current = deck[i - 1]
  const activePalette = current?.palette ?? deck[0].palette

  const go = useCallback(
    (next: number, direction?: number) => {
      const clamped = Math.max(0, Math.min(total - 1, next))
      setDir(direction ?? (clamped > i ? 1 : -1))
      setI(clamped)
    },
    [i, total],
  )

  const next = useCallback(() => {
    setDir(1)
    setI((v) => (v + 1 >= total ? v : v + 1))
  }, [total])

  const prev = useCallback(() => {
    setDir(-1)
    setI((v) => Math.max(0, v - 1))
  }, [])

  // Keep the ambient backdrop in step with the slide on screen.
  useEffect(() => {
    const p = deck[i - 1]
    if (p) onPaletteChange(p.palette)
  }, [i, deck, onPaletteChange])

  /* Warm the neighbouring slides. A slide mounts its whole photo stack at
     once, and decoding a dozen images on the frame the deck advances is worth
     a visible hitch — doing it early costs nothing, since these are the files
     about to be needed anyway. */
  useEffect(() => {
    const warm = () => {
      for (const p of [deck[i], deck[i - 2]]) {
        if (!p) continue
        for (const src of [p.image, ...(p.gallery ?? [])]) {
          if (src) new Image().src = src
        }
      }
    }
    if (typeof requestIdleCallback !== "function") {
      const t = setTimeout(warm, 400)
      return () => clearTimeout(t)
    }
    const id = requestIdleCallback(warm)
    return () => cancelIdleCallback(id)
  }, [i, deck])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowRight":
        case "PageDown":
          e.preventDefault()
          next()
          break
        case " ":
          e.preventDefault()
          next()
          break
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault()
          prev()
          break
        case "Escape":
          if (overview) setOverview(false)
          else onExit()
          break
        case "g":
        case "G":
          setOverview((v) => !v)
          break
        case "p":
        case "P":
          setPlaying((v) => !v)
          break
        case "f":
        case "F":
          toggleFullscreen()
          break
        case "Home":
          go(0)
          break
        case "End":
          go(total - 1)
          break
        case "?":
          setHintsOpen((v) => !v)
          break
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [next, prev, onExit, overview, go, total])

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => {
      if (i >= total - 1) setPlaying(false)
      else next()
    }, AUTOPLAY_MS)
    return () => clearTimeout(t)
  }, [playing, i, next, total])

  function toggleFullscreen() {
    const el = shellRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen?.().catch(() => {})
  }

  /* Direction-aware slide transition: the outgoing slide is wiped away by a
     clip-path while the incoming one rises and un-blurs. */
  const variants = {
    enter: (d: number) => ({
      opacity: 0,
      scale: 1.04,
      x: d > 0 ? "6%" : "-6%",
      filter: "blur(16px)",
      clipPath: d > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)",
    }),
    center: {
      opacity: 1,
      scale: 1,
      x: "0%",
      filter: "blur(0px)",
      clipPath: "inset(0% 0% 0% 0%)",
    },
    exit: (d: number) => ({
      opacity: 0,
      scale: 0.94,
      x: d > 0 ? "-5%" : "5%",
      filter: "blur(16px)",
      clipPath: d > 0 ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)",
    }),
  }


  return (
    <motion.div
      ref={shellRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] overflow-hidden bg-ink-950"
    >
      {/* Ambient wash — tracks the slide on screen so the room changes colour */}
      <motion.div
        key={`wash-${activePalette.name}`}
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2 }}
        style={{
          background: `radial-gradient(70rem 50rem at 78% 18%, ${activePalette.via}2e, transparent 65%), radial-gradient(55rem 55rem at 12% 88%, ${activePalette.from}24, transparent 68%), radial-gradient(60rem 40rem at 50% 50%, ${activePalette.to}18, transparent 70%)`,
        }}
      />
      <div className="grain pointer-events-none absolute inset-0 z-[1] opacity-[0.14] mix-blend-overlay" />

      {/* ——— Stage ——— */}
      <div className="absolute inset-0">
        {/* Default sync, not popLayout. Slides are absolutely positioned, so
            popLayout has no flow to preserve here. It also keeps an exiting
            slide until its exit animation finishes, and when those stall —
            a backgrounded tab mid-presentation — they pile up, each still
            holding a pointer-parallax listener, an ↑/↓ handler and a photo
            timer. Observed with a throttled tab, not in normal use. */}
        <AnimatePresence custom={dir} initial={false}>
          <motion.div
            key={i}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.14}
            onDragEnd={(_, info) => {
              if (info.offset.x < -90) next()
              else if (info.offset.x > 90) prev()
            }}
          >
            {i === 0 ? (
              <CoverSlide deck={deck} />
            ) : i === total - 1 ? (
              <ClosingSlide deck={deck} />
            ) : (
              <Slide
                project={deck[i - 1]}
                position={String(i).padStart(2, "0")}
                total={deck.length}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ——— Top chrome ——— */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-4 p-5 md:p-7">
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            onClick={onExit}
            data-cursor={t("pres.exit")}
            className="glass grid size-10 cursor-none place-items-center rounded-full text-ink/70 transition-colors hover:text-ink"
            aria-label={t("pres.exit")}
          >
            <X className="size-4" />
          </button>
          <button
            onClick={() => setOverview((v) => !v)}
            data-cursor={t("pres.overview")}
            className="glass grid size-10 cursor-none place-items-center rounded-full text-ink/70 transition-colors hover:text-ink"
            aria-label={t("pres.overview")}
          >
            <Grid2x2 className="size-4" />
          </button>
        </div>

        {/* Segmented progress */}
        <div className="pointer-events-auto flex flex-1 items-center gap-1.5">
          {Array.from({ length: total }).map((_, s) => (
            <button
              key={s}
              onClick={() => go(s)}
              data-cursor
              aria-label={t("pres.goToSlide", { n: s + 1 })}
              className="group/seg relative h-6 flex-1 cursor-none"
            >
              <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-ink/12">
                <motion.span
                  className="block h-full origin-left rounded-full bg-ink"
                  initial={false}
                  animate={{ scaleX: s < i ? 1 : s === i ? 1 : 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                />
              </span>
              <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-ink/0 transition-colors group-hover/seg:bg-ink/30" />
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <span className="glass hidden rounded-full px-3.5 py-2 text-[13px] font-medium tracking-[0.1em] text-ink/60 uppercase md:block">
            {current ? current.client : i === 0 ? t("pres.cover") : t("pres.thankYou")}
          </span>
          <button
            onClick={() => setPlaying((v) => !v)}
            data-cursor={playing ? "Pause" : "Autoplay"}
            className="glass grid size-10 cursor-none place-items-center rounded-full text-ink/70 transition-colors hover:text-ink"
            aria-label={t("pres.autoplay")}
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button
            onClick={toggleFullscreen}
            data-cursor="Fullscreen"
            className="glass grid size-10 cursor-none place-items-center rounded-full text-ink/70 transition-colors hover:text-ink"
            aria-label={t("pres.fullscreen")}
          >
            <Maximize className="size-4" />
          </button>
          <button
            onClick={() => setHintsOpen((v) => !v)}
            data-cursor={t("pres.shortcutsTitle")}
            className="glass grid size-10 cursor-none place-items-center rounded-full text-ink/70 transition-colors hover:text-ink"
            aria-label={t("pres.shortcuts")}
          >
            <Keyboard className="size-4" />
          </button>
        </div>
      </div>

      {/* Autoplay sweep */}
      {playing && (
        <motion.div
          key={`bar-${i}`}
          className="absolute top-0 left-0 z-30 h-0.5 bg-ink/80"
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{ duration: AUTOPLAY_MS / 1000, ease: "linear" }}
        />
      )}

      {/* ——— Edge paddles ——— */}
      <button
        onClick={prev}
        disabled={i === 0}
        data-cursor="Back"
        className="group/nav absolute top-0 bottom-0 left-0 z-20 w-[9vw] cursor-none disabled:pointer-events-none"
        aria-label={t("pres.prev")}
      >
        <span className="glass absolute top-1/2 left-5 grid size-12 -translate-y-1/2 place-items-center rounded-full opacity-0 transition-all duration-300 group-hover/nav:translate-x-1 group-hover/nav:opacity-100">
          <ChevronLeft className="size-5" />
        </span>
      </button>
      <button
        onClick={next}
        disabled={i === total - 1}
        data-cursor="Next"
        className="group/nav absolute top-0 right-0 bottom-0 z-20 w-[9vw] cursor-none disabled:pointer-events-none"
        aria-label={t("pres.next")}
      >
        <span className="glass absolute top-1/2 right-5 grid size-12 -translate-y-1/2 place-items-center rounded-full opacity-0 transition-all duration-300 group-hover/nav:-translate-x-1 group-hover/nav:opacity-100">
          <ChevronRight className="size-5" />
        </span>
      </button>

      {/* ——— Overview ——— */}
      <AnimatePresence>
        {overview && (
          <motion.div
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(28px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="absolute inset-0 z-40 overflow-y-auto bg-ink-950/80 p-6 pt-24 md:p-12 md:pt-28"
          >
            <p className="mb-6 text-[13px] font-medium tracking-[0.13em] text-ink/40 uppercase">
              {t("pres.jump")}
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {deck.map((p, idx) => (
                <motion.button
                  key={p.id}
                  initial={{ opacity: 0, y: 24, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: idx * 0.025, type: "spring", stiffness: 240, damping: 24 }}
                  whileHover={{ y: -6 }}
                  onClick={() => {
                    go(idx + 1)
                    setOverview(false)
                  }}
                  data-cursor="Go"
                  className={`cursor-none overflow-hidden rounded-2xl border text-left transition-colors ${
                    i === idx + 1
                      ? "border-ink bg-ink/10"
                      : "border-ink/10 hover:border-ink/40"
                  }`}
                >
                  <div className="relative aspect-video">
                    <ProjectArt
                      seed={p.index}
                      palette={p.palette}
                      motif={p.motif}
                      image={p.image}
                      dense
                      className="h-full w-full"
                    />
                    <span className="absolute bottom-2 left-2.5 text-[13px] font-medium tracking-widest text-ink/90 tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm font-medium">{p.client}</p>
                    <p className="truncate text-xs text-ink/45">{subline(p)}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ——— Shortcut sheet ——— */}
      <AnimatePresence>
        {hintsOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="glass absolute bottom-6 left-1/2 z-40 w-[min(30rem,92vw)] -translate-x-1/2 rounded-3xl p-6"
          >
            <p className="mb-4 text-[13px] font-medium tracking-[0.13em] text-ink/40 uppercase">
              {t("pres.shortcutsTitle")}
            </p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ["→ / Space", t("key.next")],
                ["←", t("key.prev")],
                ["↑ / ↓", t("key.photos")],
                ["G", t("key.overview")],
                ["P", t("key.autoplay")],
                ["F", t("key.fullscreen")],
                ["Esc", t("key.exit")],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center gap-2.5">
                  <kbd className="rounded-md border border-ink/15 bg-ink/5 px-2 py-1 text-[13px] font-medium text-ink/80">
                    {k}
                  </kbd>
                  <span className="text-ink/50">{v}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/* ———————————————————— Cover ———————————————————— */

function CoverSlide({ deck }: { deck: Project[] }) {
  const { t } = useText()
  const clients = deck.map((d) => d.client)
  return (
    <div className="relative grid h-full place-items-center overflow-hidden px-7 text-center">
      {/* Drifting art wall behind the title */}
      <div className="absolute inset-0 opacity-60">
        <div className="grid h-full grid-cols-3 gap-3 p-3 md:grid-cols-5">
          {deck.slice(0, 15).map((p, idx) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, scale: 0.8, rotate: idx % 2 ? -4 : 4 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ delay: idx * 0.05, duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden rounded-2xl"
            >
              <ProjectArt
                seed={p.index}
                palette={p.palette}
                motif={p.motif}
                image={p.image}
                dense
                className="h-full w-full"
              />
            </motion.div>
          ))}
        </div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-ink-950/70 via-ink-950/80 to-ink-950/70 backdrop-blur-[2px]" />

      <div className="relative z-10 max-w-5xl">
        <motion.p
          initial={{ opacity: 0, letterSpacing: "0.4em" }}
          animate={{ opacity: 1, letterSpacing: "0.16em" }}
          transition={{ duration: 1 }}
          className="mb-8 text-[13px] font-medium text-ink/50 uppercase"
        >
          {t("pres.eyebrow", { n: deck.length })}
        </motion.p>
        <h1 className="font-display text-[clamp(2.6rem,9vw,8rem)] leading-[0.86] font-medium tracking-[-0.045em]">
          <SplitText text={t("pres.coverTitle.1")} by="char" stagger={0.03} delay={0.2} />
          <br />
          <span className="font-serif italic text-ink/60">
            <SplitText text={t("pres.coverTitle.2")} by="char" stagger={0.03} delay={0.55} />
          </span>
        </h1>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.9, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto my-9 h-px w-40 origin-center bg-ink/30"
        />
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.05, duration: 0.7 }}
          className="mx-auto max-w-2xl text-pretty text-ink/55 md:text-lg"
        >
          {t("pres.coverLede")}
        </motion.p>
      </div>

      {/* Client marquee */}
      <div className="absolute bottom-10 left-0 w-full overflow-hidden">
        <div className="animate-marquee flex w-max gap-10 opacity-40">
          {[...clients, ...clients].map((c, idx) => (
            <span
              key={`${c}-${idx}`}
              className="text-[13px] font-medium tracking-[0.12em] whitespace-nowrap text-ink uppercase"
            >
              {c} ✦
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ———————————————————— Closing ———————————————————— */

function ClosingSlide({ deck }: { deck: Project[] }) {
  const { t } = useText()
  const years = deck.map((d) => d.year)
  const stats = [
    { v: deck.length, l: t("pres.stat.projects") },
    { v: new Set(deck.map((d) => d.category)).size, l: t("pres.stat.disciplines") },
    { v: Math.max(...years) - Math.min(...years) + 1, l: t("pres.stat.years") },
  ]
  return (
    <div className="relative grid h-full place-items-center px-7 text-center">
      <div className="relative z-10">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-7 text-[13px] font-medium tracking-[0.16em] text-ink/45 uppercase"
        >
          {t("pres.endOfDeck")}
        </motion.p>
        <h2 className="font-display text-[clamp(2.4rem,7.5vw,6.5rem)] leading-[0.9] font-medium tracking-[-0.04em]">
          <SplitText text={t("pres.closing.1")} by="char" stagger={0.028} />
          <br />
          <span className="font-serif italic text-ink/60">
            <SplitText text={t("pres.closing.2")} by="char" stagger={0.028} delay={0.4} />
          </span>
        </h2>

        <div className="mt-14 flex flex-wrap items-start justify-center gap-x-14 gap-y-8">
          {stats.map((s, idx) => (
            <motion.div
              key={s.l}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 + idx * 0.12, type: "spring", stiffness: 200, damping: 24 }}
            >
              <p className="font-display text-5xl font-semibold tracking-tight">{s.v}</p>
              <p className="mt-2 text-[13px] font-medium tracking-[0.1em] text-ink/40 uppercase">
                {s.l}
              </p>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3 }}
          className="mt-16 text-[13px] text-ink/35"
        >
          {t("pres.closing.hint")}
        </motion.p>
      </div>
    </div>
  )
}
