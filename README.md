# Studio Deck

A project library you can turn into a client presentation in two clicks. Browse
the work, pick what fits the room, drag it into order, then present it
full-screen.

```bash
npm install
npm run dev
```

## How it works

**Library** — every project is a card with procedurally generated key art.
Hovering a card tilts it in 3D and re-tints the whole page; clicking it adds the
project to the deck. Search, category chips, a sort toggle and a "Shortlist 8"
shuffle narrow 147 projects down fast. The *Preview* button on a card opens a
quick-look sheet without disturbing the selection.

**Deck tray** — appears at the bottom as soon as something is picked. Chips can
be dragged left and right to set the running order, and each shows its slide
number.

**Presentation** — a cover slide, one slide per project, and a closing card.
Each project slide animates its headline, counts its metrics up, parallaxes the
art against the pointer and carries the project's palette into the ambient
background.

### Presenter keys

| Key | Action |
| --- | --- |
| `→` / `Space` | Next slide |
| `←` | Previous slide |
| `↑` / `↓` | Step through the project's photos |
| `G` | Slide overview — click any thumbnail to jump |
| `P` | Toggle autoplay (7s per slide) |
| `F` | Fullscreen |
| `Home` / `End` | Jump to cover / closing slide |
| `?` | Shortcut sheet |
| `Esc` | Back to the library |

Slides also respond to horizontal swipe/drag.

A project with more than one photo cycles through them every 4.2s, with dots
along the bottom of the art. Stepping with `↑`/`↓` or clicking a dot stops the
timer for that slide — once you have taken control it will not pull the picture
out from under you mid-sentence. Moving to the next project starts it again.

## Type

Two faces, no monospace.

- **Switzer** (Fontshare) — everything structural: headlines, running copy, and
  the small uppercase labels. A neo-grotesque with more warmth than the usual
  Inter default.
- **Fraunces** (Google) — the italic accents only, running on its `SOFT` and
  `WONK` axes for the slightly off-kilter italics.

Both are set in the `@theme` block at the top of `src/index.css`:
`--font-display`, `--font-text`, `--font-serif`. Swap a face there and the whole
app follows.

**On the missing monospace.** Counters, project indices and the year used to be
mono for fixed-width digits. Switzer's figures are already uniform (every digit
measures the same, with or without `tnum`), so the alignment holds without it.
Those spots still carry `tabular-nums` — a no-op for Switzer, but it states the
intent and protects the alignment if the face is ever swapped for one with
proportional figures.

The small labels are uppercase `font-medium`, tracked between `0.08em` and
`0.16em`. Resist going wider: tiny, widely-tracked uppercase on *every* piece of
metadata is the house style of a thousand generated portfolio sites, and it was
the main thing making this page read as one.

Two Fontshare gotchas are baked into `index.html`, worth knowing if you add a
family: the API returns only the **first** family when several are combined in
one request, so give each its own `<link>`; and italics are encoded as
weight **+1**, so `401` means 400 italic. Both fail silently into a fallback
face rather than erroring.

## Data

Everything the deck shows comes from `src/data/projects.json` — a plain array,
24 sample projects here. It is matched at build time, so **adding or changing
it needs a dev-server restart**; delete it and the app falls back to the seeded
generator in `src/data/generated.ts`.

Only `title` is required. A record looks like this:

```json
{
  "id": "harrow-pike-wayfinding",
  "title": "Museum Wayfinding System",
  "client": "Harrow & Pike",
  "category": "Wayfinding",
  "discipline": ["Wayfinding"],
  "tags": ["Culture"],
  "price": "£50k – £100k",
  "year": 2025,
  "summary": "One line, the italic lead on the slide",
  "blurb": "The challenge",
  "solution": "What was built",
  "results": "What changed",
  "metrics": [{ "value": 94, "suffix": "%", "label": "gallery coverage" }]
}
```

`src/data/normalize.ts` fills in whatever is missing, so sparse records are
fine. Field names are matched leniently — `client` / `customer` / `company`,
`summary` / `excerpt` / `description` — which means an export from most sources
needs little reshaping.

### Artwork

These sample projects carry no images, so every card and slide draws its own
procedural key art: a composition seeded from the project's id, so it is varied
across the library and identical on every reload.

Add an `image` path and it renders underneath the palette wash with the drawn
marks stepped back over it. Add a `video` and it plays in place of the still —
on hover in the library, immediately on a slide. A `gallery` array cycles
through every shot, with dots along the bottom of the slide art and `↑`/`↓` to
step it by hand.

### Importing from a CMS

`scripts/` holds two importers, kept generic:

```bash
# Any reachable WordPress, over the REST API. --list writes nothing.
npm run import:wp -- --site https://example.com --list
npm run import:wp -- --site https://example.com --type project
```

`scripts/export-from-wp.php` is the wp-cli route for a site you have shell
access to — it resolves custom fields natively and transcodes featured media
(animated GIFs become MP4s with poster frames) instead of fetching it over
HTTP.

### Nothing is invented

`duration` and `metrics` are left empty when a source has none, and the slide
drops those rows rather than filling them. A made-up statistic on a client
slide is a claim, not decoration.

`palette` and `motif` are the exception, because they are design choices no CMS
has an opinion about. They are derived from a hash of the project's `id`, so a
project keeps the same look across re-imports and the deck does not reshuffle
between the rehearsal and the meeting.

## Stack

Vite · React 19 · TypeScript · Tailwind v4 · Motion · lucide-react.
Type from Google Fonts + Fontshare.
Motion respects `prefers-reduced-motion` globally via `MotionConfig`.
