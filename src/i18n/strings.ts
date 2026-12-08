/**
 * Interface copy.
 *
 * Flat keys, because the surface is small enough that nesting would only add
 * ceremony. `{n}`-style placeholders are filled by `t()`, which also picks
 * between a `.one` and `.other` key when it is given a count.
 */
export type Dict = Record<string, string>

/** English plural category for a count: a key may define `key.one` and
 * `key.other`, and plain keys are used as-is. */
export function plural(n: number): "one" | "other" {
  return n === 1 ? "one" : "other"
}

const en: Dict = {
  /* Library */
  "lib.status.one": "{n} project in library · studio deck v1",
  "lib.status.other": "{n} projects in library · studio deck v1",
  "lib.title.1": "Build the deck",
  "lib.title.2": "they remember.",
  "lib.lede":
    "The work is already here. Pick it, put it in order, and put it on screen.",
  "lib.search": "Search clients, tags, disciplines…",
  "lib.featured": "Featured",
  "lib.shortlist": "Shortlist 8",
  "lib.surprise": "Surprise me",
  "lib.showing": "Showing {n} / {total}",
  "lib.clear": "Clear {n}",
  "lib.empty.title": "Nothing matches.",
  "lib.empty.body": "Loosen a filter and the library comes back.",
  "sort.recent": "Newest",
  "sort.az": "Client A–Z",
  "sort.impact": "Impact",

  /* Card */
  "card.preview": "Preview",
  "card.add": "Add",
  "card.remove": "Remove",
  "card.slide": "SLIDE {n}",

  /* Deck tray */
  "dock.title": "In the deck",
  "dock.reorder": "drag to reorder",
  "dock.queued": "{n} queued",
  "dock.clear": "Clear deck",
  "dock.present.one": "Present {n} slide",
  "dock.present.other": "Present {n} slides",
  "dock.removeOne": "Remove {name}",

  /* Preview sheet */
  "peek.challenge": "Challenge",
  "peek.solution": "Solution",
  "peek.results": "Results",
  "peek.add": "Add to deck",
  "peek.inDeck": "In the deck — remove",
  "peek.close": "Close preview",

  /* Presentation */
  "pres.cover": "Cover",
  "pres.thankYou": "Thank you",
  "pres.coverTitle.1": "Selected",
  "pres.coverTitle.2": "Work",
  "pres.eyebrow.one": "Selected work · {n} project",
  "pres.eyebrow.other": "Selected work · {n} projects",
  "pres.coverLede":
    "A short tour of the projects closest to what you're building — the thinking, the craft, and what moved after launch.",
  "pres.endOfDeck": "End of deck",
  "pres.closing.1": "Let's build",
  "pres.closing.2": "yours next.",
  "pres.closing.hint": "press esc to return to the library",
  "pres.stat.projects": "projects shown",
  "pres.stat.disciplines": "disciplines",
  "pres.stat.years": "years of work",
  "pres.overview": "Slide overview",
  "pres.jump": "Jump to slide",
  "pres.goToSlide": "Go to slide {n}",
  "pres.exit": "Exit presentation",
  "pres.autoplay": "Toggle autoplay",
  "pres.fullscreen": "Toggle fullscreen",
  "pres.shortcuts": "Keyboard shortcuts",
  "pres.shortcutsTitle": "Shortcuts",
  "pres.prev": "Previous slide",
  "pres.next": "Next slide",
  "pres.photo": "Photo {n} of {total}",
  "key.next": "Next slide",
  "key.prev": "Previous",
  "key.photos": "Step photos",
  "key.overview": "Overview",
  "key.autoplay": "Autoplay",
  "key.fullscreen": "Fullscreen",
  "key.exit": "Exit",
}

export const STRINGS: Dict = en
