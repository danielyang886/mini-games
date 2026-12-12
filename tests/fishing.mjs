import assert from 'node:assert/strict'
import { fishingRound, catchWeight } from '../games/fishing/rules.js'

const round = fishingRound(42)
assert.equal(round.length, 5)
assert.deepEqual(round, fishingRound(42))
assert.notDeepEqual(round, fishingRound(43))
for (const cast of round) {
  const { biteMs, grams } = cast
  assert.ok(biteMs >= 1500 && biteMs <= 4500)
  assert.ok(grams >= 200 && grams <= 3000)
  assert.equal(catchWeight(cast, biteMs - 1), 0)
  assert.equal(catchWeight(cast, biteMs), grams)
  assert.equal(catchWeight(cast, biteMs + 699), grams)
  assert.equal(catchWeight(cast, biteMs + 700), 0)
}
