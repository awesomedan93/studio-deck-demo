import { createContext } from "react"

export type Ctx = {
  t: (key: string, vars?: Record<string, string | number>) => string
}

/** Its own file so the provider exports nothing but a component. */
export const TextContext = createContext<Ctx | null>(null)
