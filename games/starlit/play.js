import {
  grid,
  neighbors,
  shuffle,
  draw,
  button,
  bar,
  say,
  record,
} from "../arcade.js";
import { show, t, onLanguage } from "../language.js";
const off = new Set(),
  history = [];
function flip(i) {
  for (const j of [i, ...neighbors(i, 5)]) off.delete(j) || off.add(j);
}
const solution = new Set(
  shuffle(Array.from({ length: 25 }, (_, i) => i)).slice(0, 5 + draw(6)),
);
solution.forEach(flip);
if (!off.size) {
  flip(0);
  solution.delete(0) || solution.add(0);
}
const cells = grid(5, (i) => {
  if (off.size) {
    history.push(i);
    move(i);
  }
});
const undo = button(bar, "撤销", () => move(history.pop()));
const hint = button(bar, "提示", () => {
  const i = solution.values().next().value;
  cells[i].style.outline = "4px solid #ff805f";
  cells[i].style.outlineOffset = "-5px";
});
show(undo, "撤销", "Undo");
show(hint, "提示", "Hint");
function move(i) {
  flip(i);
  solution.delete(i) || solution.add(i);
  render();
}
function render() {
  cells.forEach((b, i) => {
    b.style.outline = "";
    b.style.background = off.has(i) ? "#453968" : "#ffdf83";
    b.style.color = off.has(i) ? "#aca3cc" : "#543558";
    b.textContent = off.has(i) ? "·" : "✦";
    b.setAttribute(
      "aria-label",
      i + 1 + (off.has(i) ? t(" 暗", " off") : t(" 亮", " on")),
    );
  });
  undo.disabled = !history.length || !off.size;
  hint.disabled = !off.size;
  say(
    (off.size ? 25 - off.size + " / 25 颗" : "星空全亮！") +
      " · " +
      history.length +
      " 步",
    (off.size ? 25 - off.size + " / 25 stars" : "All lit!") +
      " · Moves " +
      history.length,
  );
  if (!off.size) record(history.length);
}
onLanguage(render);
import { controls } from "../arcade.js";
controls(
  [
    "方向键移动 · 回车翻转 · H 提示 · Z 撤销",
    "Arrows Move · Enter Flip · H Hint · Z Undo",
  ],
  { KeyH: hint, KeyZ: undo },
  cells,
  5,
);
