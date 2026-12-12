import assert from "node:assert/strict";
import { start, resolveRound } from "../games/grid-duel/rules.js";

const initial = start();
const first = resolveRound(initial, 4, 0);
assert.equal(initial.board[4], 0);
const second = resolveRound(first, 5, 1);
assert.deepEqual(second.scores, [0, 1]);
const third = resolveRound(second, 10, 6);
assert.deepEqual(third.scores, [1, 2]);
for (const cell of [0, 6, -1, 25, 2.5, "8"])
  assert.throws(() => resolveRound(third, 7, cell));
let state = start();
for (let i = 0; i < 8; i++) {
  state = resolveRound(state, i, i);
  assert.equal(state.board[i], 3);
}
assert.deepEqual(state.scores, [0, 0]);
assert.throws(() => resolveRound(state, 8, 9));
