import { grid, shuffle, duo, say } from "../arcade.js";
import { t, onLanguage } from "../language.js";
const food = Array.from("🍒🥨🍐🍩🍇🥝🍓🥐");
const deck = shuffle([...food, ...food]),
  points = [0, 0];
let first = null,
  locked = false,
  turn = 0,
  tries = 0;
const cards = grid(4, open);
function cover(i) {
  const b = cards[i];
  b.textContent = "✿";
  b.style.background =
    "repeating-linear-gradient(45deg,#ff966f 0 10px,#ffa880 10px 20px)";
  b.disabled = false;
  b.setAttribute("aria-label", t("翻牌 ", "Flip card ") + (i + 1));
}
function open(i) {
  if (locked) return;
  const b = cards[i];
  b.textContent = deck[i];
  b.removeAttribute("aria-label");
  b.style.background = "#fff9ed";
  b.disabled = true;
  if (first === null) {
    first = i;
    return;
  }
  const j = first;
  first = null;
  tries++;
  if (deck[i] === deck[j]) {
    points[turn]++;
    b.style.background = cards[j].style.background = turn
      ? "#cbb4ff"
      : "#85e4cc";
    render();
  } else {
    locked = true;
    setTimeout(() => {
      cover(i);
      cover(j);
      if (duo()) turn = 1 - turn;
      locked = false;
      render();
    }, 850);
  }
}
function render() {
  const [a, b] = points,
    done = a + b === 8;
  say(
    duo()
      ? (done
          ? a === b
            ? "平手"
            : (a > b ? 1 : 2) + " 号胜！"
          : turn + 1 + " 号翻牌") +
          " · " +
          a +
          " : " +
          b
      : (done ? "野餐齐了！" : a + " / 8 对") + " · " + tries + " 次",
    duo()
      ? (done
          ? a === b
            ? "Tie"
            : "P" + (a > b ? 1 : 2) + " wins!"
          : "P" + (turn + 1) + " flip") +
          " · " +
          a +
          " : " +
          b
      : (done ? "Picnic complete!" : a + " / 8 pairs") + " · Tries " + tries,
  );
}
onLanguage(() =>
  cards.forEach((b, i) => {
    if (!b.disabled) cover(i);
  }),
);
render();
import { controls } from "../arcade.js";
controls(["方向键移动 · 回车翻牌", "Arrows Move · Enter Flip"], {}, cards, 4);
