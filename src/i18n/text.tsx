import { useMemo, type ReactNode } from "react"
import { STRINGS, plural } from "./strings"
import { TextContext, type Ctx } from "./context"

/**
 * Interface copy, looked up by key.
 *
 * A table rather than literals in the components, so the wording lives in one
 * file and a count can pick its own plural form without the call site caring.
 */
export function TextProvider({ children }: { children: ReactNode }) {
  const value = useMemo<Ctx>(
    () => ({
      t: (key, vars) => {
        const n = vars?.n
        const form = typeof n === "number" ? `${key}.${plural(n)}` : undefined
        const s = (form && STRINGS[form]) ?? STRINGS[key] ?? key
        return vars ? s.replace(/\{(\w+)\}/g, (m, k) => String(vars[k] ?? m)) : s
      },
    }),
    [],
  )
  return <TextContext value={value}>{children}</TextContext>
}
