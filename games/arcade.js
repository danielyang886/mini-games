import "./arcade.css";
import { t, show, onLanguage } from "./language.js";
export const $ = (s) => document.querySelector(s),
  board = $("main"),
  bar = $("aside");
export const say = (zh, en) => show($("#status"), zh, en);
export const duo = () => $("select")?.selectedIndex === 1;
const url = new URL(location.href);
let seed =
  Number(url.searchParams.get("round")) >>> 0 ||
  Math.floor(Math.random() * 2147483646) + 1;
url.searchParams.set("round", seed);
history.replaceState(null, "", url);
export function draw(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * n);
}
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function neighbors(i, n) {
  return [i - n, i + n, i - 1, i + 1].filter(
    (j) => j >= 0 && j < n * n && Math.abs((j % n) - (i % n)) <= 1,
  );
}
export function button(parent, label, click) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = click;
  parent.append(b);
  return b;
}
export function grid(n, click) {
  board.style.gridTemplateColumns = "repeat(" + n + ",1fr)";
  return Array.from({ length: n * n }, (_, i) =>
    button(board, "", () => click(i)),
  );
}
$("#reset").onclick = () => location.reload();
$("#next").onclick = () => location.assign(location.pathname);
const mode = $("select");
if (mode) {
  mode.selectedIndex = url.searchParams.get("two") === "1" ? 1 : 0;
  mode.onchange = () => {
    url.searchParams.set("two", mode.selectedIndex);
    location.assign(url);
  };
  $("#next").onclick = () => {
    url.searchParams.delete("round");
    location.assign(url);
  };
}
$("#share").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    show($("#share"), "链接已复制", "Copied");
  } catch {
    prompt(t("复制同局链接", "Copy round link"), location.href);
  }
};
export function record(score) {
  const el = $("#best"),
    key = "record:" + location.pathname;
  if (!el) return;
  try {
    let old = Number(localStorage.getItem(key));
    if (
      score &&
      (!old || (key.includes("starlit") ? score < old : score > old))
    )
      localStorage.setItem(key, (old = score));
    show(el, "最佳 " + (old || "—"), "Best " + (old || "—"));
  } catch {
    el.hidden = true;
  }
}
record();
export function arcade(start) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 800;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  board.append(canvas);
  board.tabIndex = 0;
  board.setAttribute("role", "button");
  onLanguage(() =>
    board.setAttribute(
      "aria-label",
      t("点击开始或操作", "Tap to start or play"),
    ),
  );
  let active = false,
    last,
    score = 0;
  const action = start(
    ctx,
    (s) => {
      score = s;
      say("得分 " + s, "Score " + s);
    },
    (msg, en) => {
      active = false;
      record(score);
      say(msg + " · " + score + " 分", en + " · Score " + score);
      overlay(t("再玩一次 ↻", "Play again ↻"));
    },
  );
  function overlay(text) {
    ctx.fillStyle = "#29203edd";
    ctx.fillRect(85, 168, 230, 64);
    ctx.fillStyle = "white";
    ctx.font = "bold 21px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(text, 200, 207);
  }
  onLanguage(() => {
    if (active) return;
    action.paint();
    overlay(
      last === undefined
        ? t("点击开始", "Tap to start")
        : t("再玩一次 ↻", "Play again ↻"),
    );
  });
  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    action.paint();
    action.tick(dt);
    if (active) requestAnimationFrame(loop);
  }
  board.onclick = () => {
    if (last !== undefined && !active) return location.reload();
    if (active) return action.move();
    active = true;
    last = performance.now();
    say("得分 0", "Score 0");
    requestAnimationFrame(loop);
  };
  document.onkeydown = (e) => {
    if (e.code === "Space" && !e.target.closest("button,a")) {
      e.preventDefault();
      if (!e.repeat) board.click();
    }
  };
}

const keys = document.createElement("div");
keys.className = "keys";
$("nav").before(keys);
show(keys, "空格 开始 / 操作 · R 重玩", "Space Start / Play · R Replay");
export function controls(label, shortcuts = {}, cells = [], n = 0) {
  show(keys, label[0] + " · R 重玩", label[1] + " · R Replay");
  let index = 0;
  cells.forEach((b, i) => (b.onfocus = () => (index = i)));
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("select"))
      return;
    if (!e.repeat) shortcuts[e.code]?.click();
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[
      e.key
    ];
    if (!delta || !n) return;
    e.preventDefault();
    if (!board.contains(document.activeElement) && !cells[index].disabled) {
      cells[index].focus();
      return;
    }
    for (let i = 0; i < cells.length; i++) {
      index = (index + delta + cells.length) % cells.length;
      if (!cells[index].disabled) {
        cells[index].focus();
        return;
      }
    }
    cells.find((b) => !b.disabled)?.focus();
  });
}
document.addEventListener("keydown", (e) => {
  if (e.code === "KeyR" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat)
    $("#reset").click();
});
