/**
 * The shape of a project, plus the fixed design vocabulary (palettes, motifs).
 *
 * This file holds no data of its own — it is what both the dummy generator and
 * the WordPress importer target. Re-exported from `./projects`, so components
 * keep importing from there.
 */

export type Palette = {
  name: string
  from: string
  via: string
  to: string
}

export type Metric = { value: number; suffix: string; prefix?: string; label: string }

/**
 * Categories are free text: the dummy set below is only a default. Real data
 * brings whatever taxonomy the CMS uses, and the filter chips are derived from
 * the projects actually loaded.
 */
export type Category = string

export type Project = {
  id: string
  index: number
  title: string
  client: string
  category: Category
  discipline: string[]
  year: number
  duration: string
  location: string
  summary: string
  blurb: string
  tags: string[]
  metrics: Metric[]
  palette: Palette
  motif: Motif
  award?: string
  featured: boolean
  /** Featured image, when the source has one. Sits under the procedural art. */
  image?: string
  /** Small rendition for the card grid. Falls back to `image` when absent. */
  thumb?: string
  /** Looping clip for the key art, muted and without controls. */
  video?: string
  /** Everything else shot for the project; the key art cycles through it. */
  gallery?: string[]
  /** The middle and last act, where the source keeps them apart from the brief. */
  solution?: string
  results?: string
  /** Budget band, as the CMS words it. */
  price?: string
  /** Link back to the project's own page, shown on the slide. */
  url?: string
}

/** The dummy taxonomy. Real imports are not limited to these. */
export const CATEGORIES = [
  "Brand Identity",
  "Web Platform",
  "Mobile App",
  "E-Commerce",
  "Motion & Film",
  "Product Design",
  "Campaign",
  "Data & AI",
] as const

export const MOTIFS = ["rings", "grid", "arcs", "bars", "waves", "orbit", "mesh"] as const
export type Motif = (typeof MOTIFS)[number]

/* Built around the one brand orange rather than a spectrum: every palette
   either leads with it, sits beside it, or stands back as a warm neutral so
   the orange ones keep their force. A rainbow would read as somebody else's
   deck. */
export const PALETTES: Palette[] = [
  { name: "Signal", from: "#ff4e1d", via: "#e2380c", to: "#8f2405" },
  { name: "Ember", from: "#ff6a2b", via: "#d93c0f", to: "#5c1904" },
  { name: "Scorch", from: "#ff7a3d", via: "#ff4e1d", to: "#2a1208" },
  { name: "Marmalade", from: "#ff9b2e", via: "#f0590f", to: "#8a2f06" },
  { name: "Terracotta", from: "#d9663f", via: "#a8401f", to: "#4a1a0c" },
  { name: "Rust", from: "#b8512c", via: "#7d3118", to: "#2e1208" },
  { name: "Umber", from: "#8a5f3a", via: "#4f331c", to: "#1c1109" },
  { name: "Ink", from: "#3a3a3a", via: "#0a0a0a", to: "#000000" },
  { name: "Graphite", from: "#6b6765", via: "#2b2927", to: "#0f0f0f" },
  { name: "Carbon", from: "#2e2e2e", via: "#ff4e1d", to: "#0a0a0a" },
  { name: "Slate Rust", from: "#4a4f55", via: "#8a4a2c", to: "#d93c0f" },
  { name: "Oxide", from: "#ff4e1d", via: "#5a5654", to: "#141414" },
  { name: "Lucden", from: "#0a0a0a", via: "#ff4e1d", to: "#a8401f" },
  { name: "Dusk", from: "#7a3b2e", via: "#ff4e1d", to: "#2a1410" },
]


/**
 * The second line under a project's headline.
 *
 * Sources without a separate client field leave `client` and `title`
 * identical — showing the summary there instead keeps the layout intact and
 * says something the headline has not already said.
 */
export function subline(p: Project): string {
  return p.title === p.client ? p.summary : p.title
}
