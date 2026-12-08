import { AnimatePresence, Reorder, motion } from "motion/react"
import { GripVertical, Play, Trash2, X } from "lucide-react"
import type { Project } from "../data/projects"
import { ProjectArt } from "./ProjectArt"
import { useText } from "../i18n/useText"

type Props = {
  deck: Project[]
  onReorder: (ids: string[]) => void
  onRemove: (id: string) => void
  onClear: () => void
  onPresent: () => void
}

/**
 * Floating deck tray. It only exists once something is picked, and it carries
 * the running order — drag a chip to change where that project lands.
 */
export function SelectionDock({ deck, onReorder, onRemove, onClear, onPresent }: Props) {
  const { t } = useText()
  return (
    <AnimatePresence>
      {deck.length > 0 && (
        <motion.div
          initial={{ y: 140, opacity: 0, filter: "blur(14px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: 140, opacity: 0, filter: "blur(14px)" }}
          transition={{ type: "spring", stiffness: 240, damping: 28 }}
          className="fixed inset-x-0 bottom-0 z-50 px-4 pb-5"
        >
          <div className="glass mx-auto flex max-w-[1400px] flex-col gap-4 rounded-[26px] p-4 shadow-[0_40px_120px_-30px_#000] md:flex-row md:items-center">
            <div className="flex shrink-0 items-center gap-3 px-1">
              <motion.div
                key={deck.length}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 24 }}
                className="grid size-11 place-items-center rounded-2xl bg-ink font-display text-lg font-semibold text-ink-950"
              >
                {deck.length}
              </motion.div>
              <div className="leading-tight">
                <p className="text-sm font-medium">{t("dock.title")}</p>
                <p className="text-[13px] text-ink/40">
                  {t("dock.reorder")}
                </p>
              </div>
            </div>

            <Reorder.Group
              axis="x"
              values={deck.map((d) => d.id)}
              onReorder={onReorder}
              className="flex flex-1 items-center gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {deck.map((p, i) => (
                <Reorder.Item
                  key={p.id}
                  value={p.id}
                  whileDrag={{ scale: 1.08, zIndex: 5 }}
                  className="group/chip relative flex shrink-0 cursor-grab items-center gap-2 rounded-2xl border border-ink/10 bg-ink-900/70 py-1.5 pr-2 pl-1.5 active:cursor-grabbing"
                >
                  <span className="size-9 overflow-hidden rounded-xl">
                    <ProjectArt
                      seed={p.index}
                      palette={p.palette}
                      motif={p.motif}
                      image={p.image}
                      dense
                      className="h-full w-full"
                    />
                  </span>
                  <span className="max-w-[9rem] truncate text-xs text-ink/80">
                    {p.client}
                  </span>
                  <span className="text-[13px] text-ink/30 tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <GripVertical className="size-3.5 text-ink/20" />
                  <button
                    onClick={() => onRemove(p.id)}
                    data-cursor
                    aria-label={t("dock.removeOne", { name: p.client })}
                    className="absolute -top-1.5 -right-1.5 grid size-5 cursor-none place-items-center rounded-full bg-ink text-ink-950 opacity-0 transition-opacity group-hover/chip:opacity-100"
                  >
                    <X className="size-3" strokeWidth={3} />
                  </button>
                </Reorder.Item>
              ))}
            </Reorder.Group>

            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={onClear}
                data-cursor
                className="grid size-11 cursor-none place-items-center rounded-2xl bg-ink/5 text-ink/50 transition-colors hover:bg-ink/10 hover:text-ink"
                aria-label={t("dock.clear")}
              >
                <Trash2 className="size-4" />
              </button>
              <motion.button
                onClick={onPresent}
                data-cursor="Present"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="group/cta relative flex cursor-none items-center gap-2.5 overflow-hidden rounded-2xl bg-ink px-6 py-3.5 font-display text-sm font-semibold text-ink-950"
              >
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-black/10 to-transparent transition-transform duration-700 group-hover/cta:translate-x-full" />
                <Play className="size-4 fill-ink-950" />
                {t("dock.present", { n: deck.length })}
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
