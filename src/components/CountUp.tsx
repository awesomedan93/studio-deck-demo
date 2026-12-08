import { useEffect, useRef, useState } from "react"
import { animate } from "motion"

type Props = {
  to: number
  prefix?: string
  suffix?: string
  decimals?: number
  duration?: number
  delay?: number
  className?: string
}

/** Metric odometer. Decimals are inferred from the value unless overridden. */
export function CountUp({
  to,
  prefix = "",
  suffix = "",
  decimals,
  duration = 1.5,
  delay = 0,
  className = "",
}: Props) {
  const dp = decimals ?? (Number.isInteger(to) ? 0 : 1)
  const [shown, setShown] = useState(0)
  const node = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const controls = animate(0, to, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(v),
    })
    return () => controls.stop()
  }, [to, duration, delay])

  return (
    <span ref={node} className={className}>
      {prefix}
      {shown.toFixed(dp)}
      {suffix}
    </span>
  )
}
