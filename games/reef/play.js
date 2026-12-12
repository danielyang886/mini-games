import { grid, draw, duo, say, neighbors, button, bar } from "../arcade.js";
const colors = [
  "#ff8668",
  "#ffdb64",
  "#75e5c2",
  "#aa9aff",
  "#81ceff",
  "#ffa6ce",
];
const marks = Array.from("●▲◆✦■♥");
const tiles = Array.from({ length: 64 }, () => draw(6)),
  owner = Array(64).fill(0);
tiles[0] = 0;
tiles[63] = 1;
owner[0] = 1;
owner[63] = 2;
let turn = 1;
function capture(player, color, map) {
  const queue = map.flatMap((p, i) => (p === player ? [i] : []));
  for (const i of queue)
    for (const j of neighbors(i, 8)) {
      if (!map[j] && tiles[j] === color) {
        map[j] = player;
        queue.push(j);
      }
    }
  return queue;
}
capture(1, 0, owner);
capture(2, 1, owner);
const cells = grid(8, () => {});
const choices = colors.map((c, i) => {
  const b = button(bar, marks[i], () => play(i));
  b.style.background = c;
  return b;
});
function play(i) {
  for (const j of capture(turn, i, owner)) tiles[j] = i;
  turn = 3 - turn;
  render();
}
function render() {
  const a = owner.filter((p) => p === 1).length,
    b = owner.filter((p) => p === 2).length;
  const end = Math.max(a, b) >= 33 || a + b === 64,
    ai = !duo() && turn === 2;
  cells.forEach((el, i) => {
    el.disabled = true;
    el.style.cssText =
      "border-radius:5px;font-size:17px;background:" + colors[tiles[i]];
    el.textContent = owner[i] || marks[tiles[i]];
    if (owner[i]) el.style.boxShadow = "inset 0 0 0 3px #29203e";
  });
  say(
    (end
      ? a === b
        ? "平局"
        : (a > b ? 1 : 2) + " 号胜！"
      : ai
        ? "电脑选色"
        : turn + " 号选色") +
      " · " +
      a +
      " : " +
      b,
    (end
      ? a === b
        ? "Tie"
        : "P" + (a > b ? 1 : 2) + " wins!"
      : ai
        ? "CPU choosing"
        : "P" + turn + " pick a color") +
      " · " +
      a +
      " : " +
      b,
  );
  let best = -1,
    next;
  choices.forEach((el, i) => {
    const legal = i !== tiles[0] && i !== tiles[63];
    el.disabled = !legal || ai || end;
    if (legal && ai && !end) {
      const gain = capture(2, i, owner.slice()).length;
      if (gain > best) {
        best = gain;
        next = i;
      }
    }
  });
  if (ai && !end) setTimeout(() => play(next), 550);
}
render();
import { controls } from "../arcade.js";
controls(
  ["数字键 1–6 从左到右选色", "1–6 Pick a color from left to right"],
  Object.fromEntries(choices.map((b, i) => ["Digit" + (i + 1), b])),
);
