import { shape, clip, area } from "../games/halfies/src/math.js";
import assert from "node:assert/strict";
const square = [
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
];
assert.equal(area(clip(square, [1, 0], 1)), 2);
assert.equal(area(clip(square, [1, 1], 1)), 3.5);
for (let seed = 1; seed <= 1000; seed++) {
  const p = shape(seed, seed % 5),
    n = [Math.sin(seed), Math.cos(seed)],
    d = (seed % 300) - 150;
  assert.ok(
    Math.abs(
      area(p) -
        area(clip(p, n, d)) -
        area(
          clip(
            p,
            n.map((x) => -x),
            -d,
          ),
        ),
    ) < 1e-7,
  );
}
