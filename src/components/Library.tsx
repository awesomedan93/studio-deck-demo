import { AnimatePresence, motion } from "motion/react"
import { ArrowDownUp, Search, Shuffle, Sparkles, X } from "lucide-react"
import { useMemo, useState } from "react"
import type { Category, Project } from "../data/projects"
import { ProjectCard } from "./ProjectCard"
import { SplitText } from "./SplitText"
import { useText } from "../i18n/useText"

export type SortKey = "recent" | "az" | "impact"

type Props = {
  projects: Project[]
  selected: string[]
  onToggle: (id: string) => void
  onPeek: (p: Project) => void
  onHover: (p: Project) => void
  onSelectMany: (ids: string[]) => void
}

const SORT_KEYS: SortKey[] = ["recent", "az", "impact"]

export function Library({
  projects,
  selected,
  onToggle,
  onPeek,
  onHover,
  onSelectMany,
}: Props) {
  const { t } = useText()
  const [query, setQuery] = useState("")
  const [cats, setCats] = useState<Category[]>([])
  const [sort, setSort] = useState<SortKey>("recent")
  const [featuredOnly, setFeaturedOnly] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let out = projects.filter((p) => {
      if (featuredOnly && !p.featured) return false
      if (cats.length && !cats.includes(p.category)) return false
      if (!q) return true
      return (
        p.client.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
    out = [...out].sort((a, b) => {
      if (sort === "az") return a.client.localeCompare(b.client)
      if (sort === "impact") return (b.metrics[0]?.value ?? -1) - (a.metrics[0]?.value ?? -1)
      return b.year - a.year || a.client.localeCompare(b.client)
    })
    return out
  }, [projects, query, cats, sort, featuredOnly])

  /* Chips come from the projects on hand, not a fixed list — a real taxonomy
     brings its own names, and the busiest categories deserve the first row. */
  const catCounts = useMemo(() => {
    const counts = new Map<Category, number>()
    for (const p of projects) counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [projects])

  function toggleCat(c: Category) {
    setCats((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
  }

  const activeFilters = cats.length + (featuredOnly ? 1 : 0) + (query ? 1 : 0)

  return (
    <div className="mx-auto max-w-[1680px] px-6 pb-56 md:px-10">
      {/* ——— Masthead ——— */}
      <header className="pt-20 pb-14 md:pt-28">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-7 flex items-center gap-3"
        >
          <span className="text-[13px] font-medium tracking-[0.12em] text-ink/50 uppercase">
            {t("lib.status", { n: projects.length })}
          </span>
        </motion.div>

        <h1 className="font-display text-[clamp(2.8rem,8vw,7.5rem)] leading-[0.88] font-medium tracking-[-0.04em]">
          <SplitText text={t("lib.title.1")} by="char" stagger={0.022} />
          <br />
          <span className="font-serif text-brand italic">
            <SplitText text={t("lib.title.2")} by="char" stagger={0.022} delay={0.35} />
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.7 }}
          className="mt-8 max-w-xl text-pretty text-ink/55 md:text-lg"
        >
          {t("lib.lede")}
        </motion.p>
      </header>

      {/* ——— Controls ——— */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.95, duration: 0.6 }}
        className="sticky top-4 z-40 mb-10"
      >
        <div className="glass flex flex-wrap items-center gap-3 rounded-2xl p-3">
          <div className="flex min-w-[220px] flex-1 items-center gap-3 rounded-xl bg-ink/5 px-4 py-2.5">
            <Search className="size-4 shrink-0 text-ink/40" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("lib.search")}
              className="w-full bg-transparent text-sm placeholder:text-ink/30 focus:outline-none"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                data-cursor
                className="cursor-none text-ink/40 hover:text-ink"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <button
            onClick={() => setFeaturedOnly((v) => !v)}
            data-cursor
            className={`flex cursor-none items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-medium tracking-[0.1em] uppercase transition-colors ${
              featuredOnly
                ? "bg-brand text-ink-950"
                : "bg-ink/5 text-ink/60 hover:bg-ink/10"
            }`}
          >
            <Sparkles className="size-3.5" /> {t("lib.featured")}
          </button>

          <button
            onClick={() =>
              setSort(SORT_KEYS[(SORT_KEYS.indexOf(sort) + 1) % SORT_KEYS.length])
            }
            data-cursor
            className="flex cursor-none items-center gap-2 rounded-xl bg-ink/5 px-4 py-2.5 text-[13px] font-medium tracking-[0.1em] text-ink/60 uppercase transition-colors hover:bg-ink/10"
          >
            <ArrowDownUp className="size-3.5" />
            {t(`sort.${sort}`)}
          </button>

          <button
            onClick={() =>
              onSelectMany(
                [...filtered]
                  .sort(() => Math.random() - 0.5)
                  .slice(0, 8)
                  .map((p) => p.id),
              )
            }
            data-cursor={t("lib.surprise")}
            className="flex cursor-none items-center gap-2 rounded-xl bg-ink/5 px-4 py-2.5 text-[13px] font-medium tracking-[0.1em] text-ink/60 uppercase transition-colors hover:bg-ink/10"
          >
            <Shuffle className="size-3.5" /> {t("lib.shortlist")}
          </button>

        </div>

        {/* Category chips */}
        <div className="mt-3 flex flex-wrap gap-2">
          {catCounts.map(([c, count]) => {
            const on = cats.includes(c)
            return (
              <motion.button
                key={c}
                onClick={() => toggleCat(c)}
                data-cursor
                whileTap={{ scale: 0.94 }}
                className={`cursor-none rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  on
                    ? "border-brand bg-brand text-ink-950"
                    : "border-ink/12 bg-ink-900/60 text-ink/60 backdrop-blur-md hover:border-ink/30 hover:text-ink"
                }`}
              >
                {c}
                <span className={on ? "ml-1.5 text-ink-950/60" : "ml-1.5 text-ink/30"}>
                  {count}
                </span>
              </motion.button>
            )
          })}
          <AnimatePresence>
            {activeFilters > 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => {
                  setCats([])
                  setQuery("")
                  setFeaturedOnly(false)
                }}
                data-cursor
                className="cursor-none rounded-full px-3 py-1.5 text-xs text-ink/40 underline decoration-ink/20 underline-offset-4 hover:text-ink"
              >
                {t("lib.clear", { n: activeFilters })}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* ——— Result count ——— */}
      <div className="mb-6 flex items-baseline justify-between">
        <motion.p
          key={filtered.length}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[13px] font-medium tracking-[0.12em] text-ink/40 uppercase"
        >
          {t("lib.showing", { n: filtered.length, total: projects.length })}
        </motion.p>
        {selected.length > 0 && (
          <p className="text-[13px] font-medium tracking-[0.12em] text-ink/40 uppercase">
            {t("dock.queued", { n: selected.length })}
          </p>
        )}
      </div>

      {/* ——— Grid ——— */}
      <motion.div
        layout
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        <AnimatePresence mode="popLayout">
          {filtered.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              selected={selected.includes(p.id)}
              order={selected.indexOf(p.id) + 1 || undefined}
              onToggle={onToggle}
              onPeek={onPeek}
              onHover={onHover}
            />
          ))}
        </AnimatePresence>
      </motion.div>

      {filtered.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid place-items-center rounded-3xl border border-dashed border-ink/10 py-32 text-center"
        >
          <p className="font-serif text-3xl italic text-ink/70">{t("lib.empty.title")}</p>
          <p className="mt-2 text-sm text-ink/40">
            {t("lib.empty.body")}
          </p>
        </motion.div>
      )}
    </div>
  )
}
