import { mulberry32 } from "../lib/random"
import { MOTIFS, PALETTES, type Metric, type Project } from "./schema"

/**
 * Turns loose records into complete Projects.
 *
 * Everything is optional except a title. Whatever is missing is filled in
 * deterministically from the record's own id, so a project keeps the same
 * palette and artwork on every reload and across re-imports — which matters,
 * because the client will see the same deck twice.
 *
 * Field names are matched leniently (`client` / `customer`, `summary` /
 * `excerpt` / `description`, …) so a hand-written JSON file or a CMS export
 * usually needs no reshaping at all.
 */

type Loose = Record<string, unknown>

const str = (v: unknown): string | undefined => {
  if (typeof v === "string") {
    const s = stripHtml(v)
    return s ? s : undefined
  }
  if (typeof v === "number") return String(v)
  // WordPress wraps rendered fields as { rendered: "…" }
  if (v && typeof v === "object" && "rendered" in v) return str((v as Loose).rendered)
  return undefined
}

/** First present key wins, so callers list aliases in order of preference. */
const first = (o: Loose, ...keys: string[]): string | undefined => {
  for (const k of keys) {
    const v = str(o[k])
    if (v) return v
  }
  return undefined
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8217;|&rsquo;/g, "’")
    .replace(/&#8216;|&lsquo;/g, "‘")
    .replace(/&#8220;|&ldquo;/g, "“")
    .replace(/&#8221;|&rdquo;/g, "”")
    .replace(/&#8211;|&ndash;/g, "–")
    .replace(/&#8212;|&mdash;/g, "—")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/\s+/g, " ")
    .trim()
}

/** Accepts a real array, a comma-separated string, or a single value. */
function toList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => str(x)).filter((x): x is string => !!x)
  const s = str(v)
  if (!s) return []
  return s
    .split(/\s*[,|·]\s*/)
    .map((x) => x.trim())
    .filter(Boolean)
}

function list(o: Loose, ...keys: string[]): string[] {
  for (const k of keys) {
    const out = toList(o[k])
    if (out.length) return out
  }
  return []
}

/** "+38% conversion lift" and { label, value, suffix } both land here. */
function toMetric(v: unknown): Metric | undefined {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const o = v as Loose
    const raw = o.value ?? o.number ?? o.figure
    const value = typeof raw === "number" ? raw : Number(String(raw ?? "").replace(/[^\d.-]/g, ""))
    const label = first(o, "label", "name", "title", "caption")
    if (!Number.isFinite(value) || !label) return undefined
    return {
      value,
      suffix: first(o, "suffix", "unit") ?? "",
      prefix: first(o, "prefix"),
      label,
    }
  }
  const s = str(v)
  if (!s) return undefined
  // Leading sign, digits, a unit, then the label: "+38% conversion lift"
  const m = s.match(/^\s*([+-])?\s*([\d.,]+)\s*([%x×kKmM€$£]*)\s*(.*)$/)
  if (!m || !m[2]) return undefined
  const value = Number(m[2].replace(/,/g, ""))
  if (!Number.isFinite(value)) return undefined
  const label = m[4]?.trim()
  if (!label) return undefined
  return { value, suffix: m[3] ?? "", prefix: m[1] ?? undefined, label }
}

function metrics(o: Loose): Metric[] {
  // Not `results`: in a CMS that is usually a paragraph, and it has its own
  // field below. Numbers belong in `metrics`.
  const raw = o.metrics ?? o.stats ?? o.kpis
  const out = (Array.isArray(raw) ? raw : raw ? [raw] : [])
    .map(toMetric)
    .filter((m): m is Metric => !!m)
    .slice(0, 3)
  // Deliberately no fallback: an invented statistic on a real client slide is
  // a lie told to a room. A project with no figures simply shows none.
  return out
}

/**
 * Resolve an asset path against the deployed base.
 *
 * The data files carry root-absolute paths like `/projects/x.jpg`, which are
 * right when the app is served from the domain root and wrong under a GitHub
 * project page at `/<repo>/`. Vite knows the base; this applies it so the
 * data does not have to care where the app is mounted.
 */
function asset(path: string | undefined): string | undefined {
  if (!path || !path.startsWith("/")) return path
  const base = import.meta.env.BASE_URL || "/"
  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`
}

/** Stable 32-bit hash of the id, so generated choices survive a re-import. */
function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function normalizeOne(raw: Loose, i: number): Project | undefined {
  const title = first(raw, "title", "name", "project", "post_title", "heading")
  if (!title) return undefined

  const id = first(raw, "id", "slug", "ID", "post_name") ?? `prj-${i + 1}`
  const rand = mulberry32(hash(id) || i * 7919 + 13)

  const dateish = first(raw, "year", "date", "completed", "post_date", "modified")
  const yearMatch = dateish?.match(/(19|20)\d{2}/)
  const year = yearMatch ? Number(yearMatch[0]) : new Date().getFullYear()

  const tags = list(raw, "tags", "tag", "keywords", "services")
  const category =
    first(raw, "category", "categories", "type", "sector", "discipline") ??
    list(raw, "categories", "category")[0] ??
    "Selected Work"

  const summary =
    first(raw, "summary", "excerpt", "subtitle", "description", "intro") ?? `${category} for ${title}.`
  const blurb = first(raw, "blurb", "content", "body", "story", "detail") ?? summary

  // Palette and motif are design choices the source will not have an opinion
  // about; derive them so the grid stays varied but never changes under you.
  const namedPalette = first(raw, "palette", "colour", "color")
  const palette =
    PALETTES.find((p) => p.name.toLowerCase() === namedPalette?.toLowerCase()) ??
    PALETTES[Math.floor(rand() * PALETTES.length)]
  const namedMotif = first(raw, "motif", "pattern")?.toLowerCase()
  const motif =
    MOTIFS.find((m) => m === namedMotif) ?? MOTIFS[Math.floor(rand() * MOTIFS.length)]

  return {
    id: String(id),
    index: i + 1,
    title,
    client: first(raw, "client", "customer", "company", "brand") ?? title,
    category,
    discipline: list(raw, "discipline", "disciplines", "services", "roles").slice(0, 4),
    year,
    // Like metrics, not invented: an imaginary timeline on a client slide is
    // a claim, not decoration. Absent means the slide omits the line.
    duration: first(raw, "duration", "timeline", "length") ?? "",
    location: first(raw, "location", "city", "place", "country") ?? "",
    summary,
    blurb: blurb.length > 420 ? `${blurb.slice(0, 417).trimEnd()}…` : blurb,
    tags: tags.slice(0, 5),
    metrics: metrics(raw),
    palette,
    motif,
    award: first(raw, "award", "awards", "recognition"),
    featured: raw.featured === true || raw.featured === 1 || raw.sticky === true,
    image: asset(first(raw, "image", "thumbnail", "featured_image", "cover", "photo")),
    thumb: asset(first(raw, "thumb", "thumbnail_small")),
    video: asset(first(raw, "video", "mp4", "clip")),
    gallery: list(raw, "gallery", "images", "screenshots", "photos")
      .map((g) => asset(g))
      .filter((g): g is string => !!g),
    solution: first(raw, "solution", "approach"),
    results: first(raw, "results", "outcome", "impact"),
    price: first(raw, "price", "budget", "value"),
    url: first(raw, "url", "link", "permalink", "href"),
  }
}

/**
 * Accepts the parsed contents of a projects JSON file: either a bare array or
 * `{ projects: [...] }`. Records without a title are dropped rather than
 * rendered as blanks — the count in the header tells you if any went missing.
 */
export function normalizeProjects(input: unknown): Project[] {
  const arr = Array.isArray(input)
    ? input
    : input && typeof input === "object" && Array.isArray((input as Loose).projects)
      ? ((input as Loose).projects as unknown[])
      : []

  const out: Project[] = []
  for (const raw of arr) {
    if (!raw || typeof raw !== "object") continue
    const p = normalizeOne(raw as Loose, out.length)
    if (p) out.push(p)
  }
  return out
}
