import { motion } from "motion/react"

type Props = {
  text: string
  className?: string
  /** Seconds before the first word starts moving. */
  delay?: number
  stagger?: number
  /** `char` is for short, loud headlines; `word` keeps long lines readable. */
  by?: "word" | "char"
  blur?: boolean
}

/**
 * Headline reveal: each unit rises from below a clipped line with a spring,
 * so long titles feel typeset rather than animated one letter at a time.
 */
export function SplitText({
  text,
  className = "",
  delay = 0,
  stagger = 0.045,
  by = "word",
  blur = true,
}: Props) {
  const units = by === "word" ? text.split(" ") : [...text]

  return (
    <span className={className} aria-label={text}>
      {units.map((unit, i) => (
        <span
          key={`${unit}-${i}`}
          aria-hidden
          className="inline-block overflow-hidden align-bottom"
          style={{ paddingBottom: "0.12em", marginBottom: "-0.12em" }}
        >
          <motion.span
            className="inline-block"
            initial={{ y: "115%", opacity: 0, filter: blur ? "blur(10px)" : "none" }}
            animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
            transition={{
              delay: delay + i * stagger,
              type: "spring",
              stiffness: 190,
              damping: 22,
              mass: 0.8,
            }}
          >
            {unit === " " ? " " : unit}
            {by === "word" && i < units.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
