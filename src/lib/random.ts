/** Deterministic PRNG so the dummy library is identical on every reload. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function makePicker(rand: () => number) {
  return {
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)],
    int: (min: number, max: number) => min + Math.floor(rand() * (max - min + 1)),
    some: <T,>(arr: readonly T[], n: number): T[] => {
      const pool = [...arr]
      const out: T[] = []
      for (let i = 0; i < n && pool.length; i++) {
        out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0])
      }
      return out
    },
  }
}
