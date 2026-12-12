export function fishingRound(seed) {
  let state = seed >>> 0
  function random(limit) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state / 2 ** 32 * limit)
  }
  return Array.from({ length: 5 }, () => ({
    biteMs: 1500 + random(3001),
    grams: 200 + random(2801)
  }))
}

export function catchWeight({ biteMs, grams }, elapsedMs) {
  return elapsedMs >= biteMs && elapsedMs < biteMs + 700 ? grams : 0
}
