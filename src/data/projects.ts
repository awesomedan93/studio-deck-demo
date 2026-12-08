/**
 * The library the app renders.
 *
 * Drop a `projects.json` next to this file and it takes over; without one, the
 * seeded dummy library is used. That file is matched with `import.meta.glob`
 * rather than imported directly, so the build still works when it is absent —
 * which is also why adding or removing it needs a dev-server restart.
 *
 * To fill it from WordPress:  npm run import:wp -- --site https://example.com
 */
import { GENERATED } from "./generated"
import { normalizeProjects } from "./normalize"
import type { Project } from "./schema"

export * from "./schema"

const found = import.meta.glob<{ default: unknown }>("./projects.json", { eager: true })
const file = Object.values(found)[0]?.default

const imported = file ? normalizeProjects(file) : []

export const PROJECTS: Project[] = imported.length ? imported : GENERATED

/** True when the deck is running on real data — the header says which. */
export const IS_LIVE_DATA = imported.length > 0
