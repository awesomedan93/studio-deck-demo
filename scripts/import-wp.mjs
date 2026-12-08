#!/usr/bin/env node
/**
 * Pull projects out of a WordPress site into src/data/projects.json.
 *
 *   node scripts/import-wp.mjs --site https://example.com --list
 *   node scripts/import-wp.mjs --site https://example.com --type project
 *
 * Everything goes through the WordPress REST API, which is on by default since
 * WP 4.7. Custom post types only appear there if they were registered with
 * `show_in_rest: true` — `--list` tells you which ones made it, and the README
 * has the snippet to add for the ones that did not.
 *
 * The output is deliberately loose: src/data/normalize.ts fills in anything
 * missing, so a field this script cannot find is not a failure.
 */
import { writeFile } from "node:fs/promises"
import { argv, exit } from "node:process"

/* ——— arguments ——— */

function parseArgs(args) {
  const out = { map: {}, _: [] }
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (!a.startsWith("--")) {
      out._.push(a)
      continue
    }
    const [key, inline] = a.slice(2).split("=")
    if (key === "list" || key === "dry" || key === "drafts") {
      out[key] = true
      continue
    }
    const value = inline ?? args[++i]
    if (key === "map") {
      const [field, path] = String(value).split("=")
      out.map[field] = path
    } else {
      out[key] = value
    }
  }
  return out
}

const args = parseArgs(argv.slice(2))
const SITE = (args.site ?? args._[0] ?? "").replace(/\/+$/, "")
const OUT = args.out ?? "src/data/projects.json"
const LIMIT = args.limit ? Number(args.limit) : Infinity

if (!SITE) {
  console.error(`
Usage
  node scripts/import-wp.mjs --site https://example.com --list
  node scripts/import-wp.mjs --site https://example.com --type project [options]

Options
  --site <url>        WordPress site root (required)
  --list              show the post types and taxonomies the REST API exposes
  --type <slug>       post type to import; defaults to a projects-like one
  --out <path>        output file (default src/data/projects.json)
  --limit <n>         stop after n projects
  --auth user:pass    WordPress username + application password, for private
                      sites or draft posts (Users > Profile > Application Passwords)
  --drafts            include drafts and private posts (needs --auth)
  --map f=path        override a field, e.g. --map client=acf.client_name
  --dry               print what would be written, write nothing
`)
  exit(1)
}

const headers = { accept: "application/json", "user-agent": "studio-deck-importer" }
if (args.auth) {
  headers.authorization = `Basic ${Buffer.from(args.auth).toString("base64")}`
}

/* ——— fetching ——— */

async function api(path, params = {}) {
  const url = new URL(`${SITE}/wp-json/${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))

  const res = await fetch(url, { headers, redirect: "follow" })
  const text = await res.text()

  if (!res.ok) {
    let detail = text.slice(0, 300)
    try {
      detail = JSON.parse(text).message ?? detail
    } catch {
      /* not JSON — keep the raw snippet */
    }
    throw new Error(`${res.status} ${url.pathname}${url.search}\n  ${detail}`)
  }
  try {
    return { body: JSON.parse(text), res }
  } catch {
    // A login wall or a caching layer serving HTML is the usual cause here.
    throw new Error(`${url} did not return JSON. Is the REST API reachable?`)
  }
}

/* ——— discovery ——— */

/** Post types whose name hints at a portfolio, best guess first. */
const TYPE_HINTS = [
  "project", "projects", "portfolio", "portfolio_item", "portfolio-item",
  "work", "works", "case-study", "case_study", "casestudy", "reference", "post",
]

async function listTypes() {
  const { body: types } = await api("wp/v2/types")
  const rows = []
  for (const [slug, t] of Object.entries(types)) {
    if (!t.rest_base) continue
    let total = "?"
    try {
      const { res } = await api(`wp/v2/${t.rest_base}`, { per_page: 1, _fields: "id" })
      total = res.headers.get("x-wp-total") ?? "?"
    } catch {
      total = "n/a"
    }
    rows.push({ slug, rest_base: t.rest_base, name: t.name, total })
  }
  return rows
}

function pickType(rows) {
  for (const hint of TYPE_HINTS) {
    const hit = rows.find((r) => r.slug === hint || r.rest_base === hint)
    if (hit && hit.total !== "0") return hit
  }
  return rows.find((r) => Number(r.total) > 0)
}

/* ——— mapping ——— */

function at(obj, path) {
  return String(path)
    .split(".")
    .reduce((o, k) => (o == null ? undefined : o[k]), obj)
}

/** First non-empty value among several dot-paths. */
function pick(post, paths) {
  for (const p of paths) {
    const v = at(post, p)
    if (v == null) continue
    if (typeof v === "string" && !v.trim()) continue
    if (Array.isArray(v) && !v.length) continue
    if (typeof v === "object" && !Array.isArray(v)) {
      const r = v.rendered ?? v.url ?? v.name
      if (r) return r
      continue
    }
    return v
  }
  return undefined
}

/**
 * Custom fields live in different places depending on the plugin: ACF exposes
 * an `acf` object, Meta Box and plain register_meta use `meta`. Try both, plus
 * the post itself for themes that registered top-level REST fields.
 */
function fieldPaths(...names) {
  const out = []
  for (const n of names) out.push(n, `acf.${n}`, `meta.${n}`, `meta._${n}`)
  return out
}

/** Pull the embedded taxonomy terms apart into one category and many tags. */
function terms(post) {
  const groups = post._embedded?.["wp:term"] ?? []
  const all = groups.flat().filter((t) => t && t.name)
  const isTagLike = (t) => /tag|skill|service|technolog/i.test(t.taxonomy ?? "")
  const cats = all.filter((t) => !isTagLike(t))
  const tags = all.filter(isTagLike)
  return {
    category: cats[0]?.name,
    // Everything not chosen as the category is useful as a tag.
    tags: [...tags, ...cats.slice(1)].map((t) => t.name),
  }
}

/** Prefer a mid-size rendition — full-size hero images are often 4000px wide. */
function image(post) {
  const media = post._embedded?.["wp:featuredmedia"]?.[0]
  if (!media || media.code) return undefined
  const sizes = media.media_details?.sizes ?? {}
  for (const name of ["large", "medium_large", "full", "medium"]) {
    if (sizes[name]?.source_url) return sizes[name].source_url
  }
  return media.source_url
}

/**
 * WordPress hands back rendered HTML. normalize.ts strips it again at load
 * time, but doing it here as well is what keeps projects.json a file you can
 * open and edit by hand — which is how the last 10% of a deck gets fixed.
 */
function text(v, max) {
  if (v == null) return undefined
  const s = String(v)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&hellip;/g, "\u2026")
    .replace(/&#8217;|&rsquo;/g, "\u2019")
    .replace(/&#8220;|&ldquo;/g, "\u201c")
    .replace(/&#8221;|&rdquo;/g, "\u201d")
    .replace(/&#8211;|&ndash;/g, "\u2013")
    .replace(/&#8212;|&mdash;/g, "\u2014")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/\s+/g, " ")
    .trim()
  if (!s) return undefined
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}\u2026` : s
}

/** Just the year — the slide shows a year, not a timestamp. */
function year(v) {
  const m = String(v ?? "").match(/(19|20)\d{2}/)
  return m ? Number(m[0]) : undefined
}

function toRecord(post) {
  const { category, tags } = terms(post)
  const raw = {
    id: post.slug || `wp-${post.id}`,
    title: text(pick(post, ["title.rendered", "title"]), 120),
    client: pick(post, fieldPaths("client", "client_name", "customer", "brand", "company")),
    category: pick(post, fieldPaths("project_category", "sector")) ?? category,
    tags,
    discipline: pick(post, fieldPaths("discipline", "disciplines", "services", "role")),
    year: year(pick(post, fieldPaths("year", "project_year", "completed")) ?? post.date),
    duration: pick(post, fieldPaths("duration", "timeline", "project_length")),
    location: pick(post, fieldPaths("location", "city", "country")),
    summary: text(pick(post, [...fieldPaths("subtitle", "tagline", "summary"), "excerpt.rendered"]), 180),
    blurb: text(pick(post, [...fieldPaths("challenge", "description", "intro"), "content.rendered"]), 420),
    award: pick(post, fieldPaths("award", "awards", "recognition")),
    metrics: pick(post, fieldPaths("metrics", "stats", "results", "kpis")),
    image: image(post),
    url: post.link,
    featured: post.sticky === true || !!pick(post, fieldPaths("featured")),
  }

  // Explicit --map overrides win over everything guessed above.
  for (const [field, path] of Object.entries(args.map)) {
    const v = at(post, path)
    if (v !== undefined) raw[field] = v?.rendered ?? v
  }

  // Drop empties so normalize.ts can apply its own defaults.
  return Object.fromEntries(
    Object.entries(raw).filter(([, v]) => {
      if (v == null || v === "" || v === false) return false
      return !(Array.isArray(v) && v.length === 0)
    }),
  )
}

/* ——— run ——— */

async function main() {
  console.log(`→ ${SITE}`)

  const rows = await listTypes()

  if (args.list) {
    console.log("\nPost types exposed to the REST API:\n")
    const w = Math.max(...rows.map((r) => r.rest_base.length), 10)
    for (const r of rows) {
      console.log(`  ${r.rest_base.padEnd(w)}  ${String(r.total).padStart(6)}  ${r.name}`)
    }
    const { body: tax } = await api("wp/v2/taxonomies")
    const names = Object.values(tax).map((t) => t.slug ?? t.rest_base)
    console.log(`\nTaxonomies: ${names.join(", ")}`)
    console.log(`\nNext:  node scripts/import-wp.mjs --site ${SITE} --type <rest_base>`)
    return
  }

  const chosen = args.type
    ? (rows.find((r) => r.rest_base === args.type || r.slug === args.type) ?? {
        rest_base: args.type,
        name: args.type,
      })
    : pickType(rows)

  if (!chosen) {
    throw new Error("No post type with any content. Run with --list to see what is there.")
  }
  console.log(`→ importing "${chosen.rest_base}"${args.type ? "" : " (guessed; override with --type)"}`)

  const posts = []
  let page = 1
  let pages = 1
  do {
    const params = {
      per_page: Math.min(100, LIMIT === Infinity ? 100 : LIMIT),
      page,
      _embed: 1,
      orderby: "date",
      order: "desc",
    }
    if (args.drafts) params.status = "publish,draft,private,pending"
    const { body, res } = await api(`wp/v2/${chosen.rest_base}`, params)
    posts.push(...body)
    pages = Number(res.headers.get("x-wp-totalpages") ?? 1)
    process.stdout.write(`\r  page ${page}/${pages} — ${posts.length} posts`)
    page++
  } while (page <= pages && posts.length < LIMIT)
  console.log("")

  const records = posts.slice(0, LIMIT).map(toRecord).filter((r) => r.title)

  // Say which fields actually came through: that is what tells you whether the
  // site's custom fields are reaching the REST API at all.
  const interesting = ["client", "category", "tags", "summary", "metrics", "image", "location", "duration", "award"]
  console.log(`\n  ${records.length} projects mapped. Field coverage:`)
  for (const f of interesting) {
    const n = records.filter((r) => r[f] != null).length
    const bar = "█".repeat(Math.round((n / Math.max(records.length, 1)) * 20)).padEnd(20, "·")
    console.log(`    ${f.padEnd(10)} ${bar} ${n}/${records.length}`)
  }

  if (args.dry) {
    console.log("\n  --dry, nothing written. First record:\n")
    console.log(JSON.stringify(records[0], null, 2))
    return
  }

  await writeFile(OUT, `${JSON.stringify(records, null, 2)}\n`, "utf8")
  console.log(`\n✓ wrote ${OUT}`)
  console.log("  Restart the dev server to pick it up: the file is matched at build time.")
}

main().catch((err) => {
  console.error(`\n✗ ${err.message}`)
  console.error(`
  Things worth checking:
    · ${SITE}/wp-json/ opens in a browser and returns JSON
    · the post type was registered with show_in_rest: true  (see README)
    · for a private site or drafts, pass --auth user:application-password
`)
  exit(1)
})
