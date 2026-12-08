/**
 * The dummy library: 147 seeded projects, identical on every reload.
 *
 * This is the fallback shown until `projects.json` exists. Nothing here is
 * needed once real data is imported — see the README.
 */
import { makePicker, mulberry32 } from "../lib/random"
import {
  CATEGORIES,
  MOTIFS,
  PALETTES,
  type Category,
  type Metric,
  type Project,
} from "./schema"


const CLIENT_A = [
  "Northwind", "Lumen", "Alder", "Kestrel", "Solstice", "Aperture", "Monolith",
  "Halcyon", "Pioneer", "Quartz", "Meridian", "Arcadia", "Nimbus", "Obsidian",
  "Pulse", "Cobalt", "Juniper", "Atlas", "Zenith", "Foundry", "Sable", "Ridge",
  "Helix", "Terra", "Orbit", "Candela", "Basalt", "Crane", "Harbor", "Ion",
]
const CLIENT_B = [
  "Labs", "Collective", "& Co", "Studio", "Group", "Works", "Industries",
  "Clinic", "Capital", "Supply", "Robotics", "Foods", "Athletics", "Bank",
  "Interactive", "Botanics", "Motors", "Power", "Air", "Lodging",
]

const TITLE_SHAPES: Record<Category, string[]> = {
  "Brand Identity": [
    "Full Rebrand", "Identity System", "Visual Language", "Brand Architecture",
    "Naming & Identity", "Design System Rollout",
  ],
  "Web Platform": [
    "Marketing Site", "Customer Portal", "Design System", "Docs Platform",
    "Booking Experience", "Headless Replatform",
  ],
  "Mobile App": [
    "iOS Companion", "Super App", "Onboarding Redesign", "Loyalty App",
    "Field Operations App", "Wearable Experience",
  ],
  "E-Commerce": [
    "Storefront Rebuild", "Checkout Overhaul", "Subscription Flow",
    "Marketplace Launch", "Omnichannel Retail Stack", "Product Configurator",
  ],
  "Motion & Film": [
    "Launch Film", "Brand Sizzle", "Title Sequence", "Motion Toolkit",
    "Product Reveal", "Documentary Series",
  ],
  "Product Design": [
    "Dashboard Reimagined", "Workflow Builder", "Pricing Experience",
    "Admin Console", "Design Tokens Pipeline", "Zero-State Overhaul",
  ],
  Campaign: [
    "Global Launch", "Out-of-Home Blitz", "Social Takeover", "Rebrand Campaign",
    "Seasonal Push", "Brand Partnership",
  ],
  "Data & AI": [
    "Forecasting Suite", "Recommendation Engine", "Copilot Interface",
    "Insights Platform", "Anomaly Monitor", "Semantic Search",
  ],
}

const TAGS = [
  "Strategy", "Art Direction", "UX Research", "Prototyping", "Design System",
  "Motion", "3D", "Copywriting", "Accessibility", "Front-end", "Webflow",
  "React", "Figma", "Illustration", "Photography", "Type Design", "Naming",
  "Packaging", "Environmental", "Sonic Branding", "Workshops", "Analytics",
  "Personalization", "Localisation", "Performance", "Design Ops",
]

const DISCIPLINES = [
  "Strategy", "Design", "Engineering", "Motion", "Content", "Research",
]

const LOCATIONS = [
  "London", "Berlin", "New York", "Lisbon", "Tokyo", "Copenhagen", "Amsterdam",
  "Toronto", "Singapore", "Melbourne", "Barcelona", "Stockholm", "Remote",
]

const AWARDS = [
  "Awwwards SOTD", "D&AD Wood Pencil", "Webby Nominee", "FWA of the Day",
  "Red Dot: Best of Best", "Cannes Lions Shortlist", "Type Directors Club",
]

const SUMMARY_OPENERS = [
  "A ground-up rethink of",
  "A twelve-week sprint to reshape",
  "An end-to-end rebuild of",
  "A quiet, surgical redesign of",
  "A flagship launch built around",
  "A systems-first approach to",
  "A brand-defining push into",
]

const SUMMARY_SUBJECTS = [
  "how customers first meet the brand",
  "a decade-old product surface",
  "the entire purchase journey",
  "an identity that had stopped scaling",
  "the team's design-to-code pipeline",
  "a category that had grown invisible",
  "the moment of activation",
]

const BLURBS = [
  "We started with the hard questions: what the business actually needed to prove, and what the audience was willing to believe. Everything after that was craft.",
  "The old experience worked, technically. It just never felt like anything. We rebuilt it around a single idea and let that idea set every decision.",
  "Three audiences, one surface, zero appetite for compromise. The answer was a modular system that flexes without ever losing its voice.",
  "Research first, pixels second. Fourteen interviews reframed the brief entirely — and made the build dramatically simpler.",
  "A launch with an immovable date. We shipped in phases, held the line on quality, and let the motion language carry the emotion.",
  "Legacy constraints everywhere. We treated them as the grid rather than the enemy, and the work got sharper for it.",
  "The brand had scale but no center. We defined the center, then gave every team the tools to extend it on their own.",
]

const METRIC_LABELS = [
  "conversion lift", "engagement", "faster load", "retention", "sign-ups",
  "impressions", "app rating", "support tickets", "NPS", "revenue growth",
  "time on task", "design debt closed",
]

function metricFor(label: string, p: ReturnType<typeof makePicker>): Metric {
  switch (label) {
    case "app rating":
      return { value: p.int(44, 50) / 10, suffix: "", label: "App Store rating" }
    case "impressions":
      return { value: p.int(3, 180), suffix: "M", label: "impressions" }
    case "support tickets":
      return { value: p.int(18, 64), suffix: "%", prefix: "−", label: "support tickets" }
    case "NPS":
      return { value: p.int(32, 78), suffix: "", prefix: "+", label: "NPS shift" }
    case "faster load":
      return { value: p.int(2, 9) / 1, suffix: "×", label: "faster first paint" }
    case "design debt closed":
      return { value: p.int(40, 95), suffix: "%", label: "design debt closed" }
    case "time on task":
      return { value: p.int(22, 61), suffix: "%", prefix: "−", label: "time on task" }
    default:
      return { value: p.int(14, 320), suffix: "%", prefix: "+", label }
  }
}

function build(): Project[] {
  const out: Project[] = []
  for (let i = 0; i < 147; i++) {
    const rand = mulberry32(i * 7919 + 13)
    const p = makePicker(rand)

    const category = CATEGORIES[i % CATEGORIES.length]
    const client = `${p.pick(CLIENT_A)} ${p.pick(CLIENT_B)}`
    const title = p.pick(TITLE_SHAPES[category])
    const metricLabels = p.some(METRIC_LABELS, 3)

    out.push({
      id: `prj-${String(i + 1).padStart(3, "0")}`,
      index: i + 1,
      title,
      client,
      category,
      discipline: p.some(DISCIPLINES, p.int(2, 4)),
      year: p.int(2019, 2026),
      duration: `${p.int(3, 28)} weeks`,
      location: p.pick(LOCATIONS),
      summary: `${p.pick(SUMMARY_OPENERS)} ${p.pick(SUMMARY_SUBJECTS)}.`,
      blurb: p.pick(BLURBS),
      tags: p.some(TAGS, p.int(3, 5)),
      metrics: metricLabels.map((l) => metricFor(l, p)),
      palette: p.pick(PALETTES),
      motif: p.pick(MOTIFS),
      award: rand() > 0.72 ? p.pick(AWARDS) : undefined,
      featured: rand() > 0.82,
    })
  }
  return out
}

export const GENERATED: Project[] = build()
