import { use } from "react"
import { TextContext, type Ctx } from "./context"

/** Lives apart from the provider so that file only exports a component. */
export function useText(): Ctx {
  const ctx = use(TextContext)
  if (!ctx) throw new Error("useText must be used inside <TextProvider>")
  return ctx
}
