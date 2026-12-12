import { t, onLanguage } from "../language.js";
const $ = (s) => document.querySelector(s),
  c = $("canvas").getContext("2d");
c.scale(2, 2);
const mint = "#67ffe2",
  gold = "#ffbf55",
  red = "#ff4764",
  white = "#f1fcff";
const maps = [
  ["共犯", [[440, 240, 200, 110]], []],
  [
    "逆流",
    [
      [310, 310, 150, 116],
      [685, 165, 495, 360],
    ],
    [810],
  ],
  [
    "三重锁",
    [
      [270, 180, 145, 365],
      [520, 310, 390, 110],
      [760, 200, 640, 365],
    ],
    [335, 864],
  ],
  [
    "倒带",
    [
      [350, 150, 190, 365],
      [675, 330, 570, 105],
    ],
    [500],
  ],
];
let pickup = 0,
  hold = 0;
function replayFrame(p, t) {
  return level === 3 && loot
    ? Math.max(0, p.length - 1 - Math.max(0, t - pickup))
    : t;
}
const keys = new Set(),
  steps = 720;
let level = 0,
  tracks = [],
  path,
  hero,
  tick,
  state,
  loot,
  open,
  dash,
  cool,
  dx,
  dy,
  stick = [0, 0],
  burst = false,
  muted = false,
  audio;
function tone(f, d = 0.12, end = f) {
  if (muted) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.value = 0.08;
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + d);
}
function best() {
  try {
    return localStorage.getItem("heist" + level);
  } catch {
    return null;
  }
}
function reset() {
  hero = [90, 240];
  path = [];
  hold = 0;
  tick = dash = cool = 0;
  loot = burst = false;
  state = "ready";
  open = [];
  keys.clear();
  stick = [0, 0];
  $("#pad i").style.transform = "";
  drawMaps();
  hud();
}
function drawMaps() {
  $("#maps").innerHTML = "";
  maps.forEach(([name], i) => {
    const button = document.createElement("button");
    button.textContent =
      "0" +
      (i + 1) +
      " " +
      t(name, ["Accomplice", "Undertow", "Triple Lock", "Rewind"][i]);
    button.className = i === level ? "on" : "";
    button.onclick = () => {
      if (i !== level) {
        level = i;
        tracks = [];
        reset();
      }
    };
    $("#maps").append(button);
  });
}
function hud() {
  const n = tracks.length,
    gates = maps[level][1],
    next = gates[n],
    record = best();
  const hint = next
    ? t("站上 ", "Stand on pad ") +
      "ABC"[n] +
      t(" 圆盘，按 E 留影", " and press E to record")
    : t(
        "穿过绿门，取回金色核心",
        "Pass the green gates and take the gold core",
      );
  const detail =
    level === 3
      ? t(
          "取芯后回声从留影点倒放。先在 A 等约 4 秒、B 等约 2 秒再留影。",
          "The core reverses your echoes. Wait 4s on A and 2s on B before recording.",
        )
      : next
        ? t(
            "留影会重走你的路线，并在终点停到第 12 秒。",
            "Your echo follows your path, then holds its position until the loop ends.",
          )
        : t(
            "碰到核心后，沿原路返回左侧撤离区。",
            "Grab the core and retrace your steps to the exit on the left.",
          );
  let [title, desc, label] = {
    ready: [
      hint,
      detail +
        (record ? t("　纪录 ", " \u00b7 Best ") + record + t(" 秒", "s") : ""),
      t("开始行动", "Start"),
    ],
    run: [
      loot
        ? t(
            "携带核心 · 返回左侧撤离区",
            "Core secured \u00b7 Return to the left exit",
          )
        : hint,
      level && level !== 3
        ? t(
            "移动时按空格冲过红线。冲刺只在白色尾迹亮起时有效。",
            "Press Space while moving to dash through red beams. The white trail marks your dash.",
          )
        : detail,
      next ? t("留影 E", "Record E") : t("暂停", "Pause"),
    ],
    paused: [
      t("时间冻结", "Time frozen"),
      t("继续后从当前帧恢复。", "Resume right where you left off."),
      t("继续", "Resume"),
    ],
    hit: [
      t("触碰红线", "Beam contact"),
      t(
        "已保留之前的回声。靠近红线再冲刺。",
        "Echoes saved. Get closer to the beam before dashing.",
      ),
      t("重试本轮", "Retry loop"),
    ],
    timeout: [
      t("循环结束", "Time is up"),
      t(
        "已保留之前的回声。按 E 可提前结束并留下回声。",
        "Echoes saved. Press E on a pad to record before time runs out.",
      ),
      t("重试本轮", "Retry loop"),
    ],
    win: [
      t("撤离成功　", "Escaped in ") + (tick / 60).toFixed(2) + t(" 秒", "s"),
      t("调用 ", "Echoes used \u00b7 ") +
        n +
        t(" 道回声 · 本关最快撤离 ", " \u00b7 Vault best ") +
        (best() || (tick / 60).toFixed(2)) +
        t(" 秒", "s"),
      level === maps.length - 1
        ? t("再次行动", "Play again")
        : t("下一座金库", "Next vault"),
    ],
  }[state];
  $("strong").textContent = title;
  $("p").textContent = desc;
  $("#action").textContent = label;
  $("#count").textContent = t("回声 ", "Echoes ") + n + " / " + gates.length;
  $("#pause").textContent =
    state === "paused" ? t("继续", "Resume") : t("暂停", "Pause");
}
function finish(s) {
  state = s;
  tone(s === "win" ? 390 : 220, 0.55, s === "win" ? 1200 : 40);
  hud();
}
function action() {
  if (state === "run") {
    if (tracks.length >= maps[level][1].length || loot) {
      pause();
      return;
    }
    if (!path.length) return;
    const [, , a, b] = maps[level][1][tracks.length];
    if (!near(hero, a, b, 32)) {
      $("strong").textContent =
        t("请先站上 ", "Move to pad ") +
        "ABC"[tracks.length] +
        t(" 圆盘再留影", " before recording");
      return;
    }
    path.hold = hold;
    tracks.push(path);
    tone(800, 0.4, 150);
    reset();
  } else if (state === "win") {
    if (level < maps.length - 1) level++;
    tracks = [];
    reset();
  } else if (state === "ready" || state === "paused") {
    state = "run";
    tone(300, 0.15, 600);
    hud();
  } else reset();
}
function pause() {
  if (state === "run") {
    keys.clear();
    stick = [0, 0];
    state = "paused";
    hud();
  } else if (state === "paused") action();
}
$("#action").onclick = action;
$("#retry").onclick = reset;
$("#pause").onclick = pause;
$("#undo").onclick = () => {
  tracks.pop();
  reset();
};
$("#sound").onclick = () => {
  muted = !muted;
  soundLabel();
  tone(600);
};
const movement = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
];
onkeydown = (e) => {
  const k = e.code;
  if (k === "Space" || movement.includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (movement.includes(k) && state === "ready") action();
  keys.add(k);
  if (k === "Space") burst = true;
  if (k === "KeyE" && state === "run") action();
  if (k === "KeyR") reset();
  if (k === "Escape") pause();
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  if (state === "run") pause();
};
const pad = $("#pad");
function steer(e) {
  const r = pad.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2,
    l = Math.max(32, Math.hypot(x, y));
  stick = [x / l, y / l];
  $("#pad i").style.transform =
    "translate(" + (32 * x) / l + "px," + (32 * y) / l + "px)";
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  if (state === "ready") action();
  steer(e);
};
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) steer(e);
};
pad.onlostpointercapture = () => {
  stick = [0, 0];
  $("#pad i").style.transform = "";
};
$("#dash").onpointerdown = () => (burst = true);
const near = ([x, y], a, b, r) => Math.hypot(x - a, y - b) <= r;
const ghost = (p, t) => p[Math.min(t, p.length - 1)];
const laser = (x) => x + 25 * Math.sin(tick / 55 + x);
function step() {
  const [, gates, beams] = maps[level];
  const held = (a, b) => Number(keys.has(a) || keys.has(b));
  let u = stick[0] + held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
    v = stick[1] + held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp"),
    l = Math.hypot(u, v);
  if (l < 0.18) u = v = 0;
  else {
    u /= l;
    v /= l;
  }
  if (cool) cool--;
  if (burst && !cool && (u || v)) {
    dash = 10;
    cool = 65;
    dx = u;
    dy = v;
    tone(150, 0.2, 940);
  }
  burst = false;
  const actors = tracks.map((p) => ghost(p, replayFrame(p, tick)));
  open = gates.map(([, , a, b], i) => {
    const on = actors.some((p) => near(p, a, b, 32)) || near(hero, a, b, 32);
    if (on && !open[i]) tone(400 + 120 * i);
    return on;
  });
  let [x, y] = hero;
  function free(a, b) {
    return (
      a >= 34 &&
      a <= 966 &&
      b >= 36 &&
      b <= 444 &&
      gates.every(
        ([gx, gy], i) =>
          Math.abs(a - gx) >= 26 ||
          (Math.abs(b - gy) < 54 && (open[i] || Math.abs(x - gx) < 26)),
      )
    );
  }
  const nx = x + (dash ? dx * 10 : u * 3.6),
    ny = y + (dash ? dy * 10 : v * 3.6);
  if (free(nx, y)) x = nx;
  if (free(x, ny)) y = ny;
  hero = [x, y, dash];
  path.push(hero);
  const padTarget = gates[tracks.length];
  if (padTarget)
    hold = near(hero, padTarget[2], padTarget[3], 32) ? hold + 1 : 0;
  if (!dash && beams.some((b) => Math.abs(x - laser(b)) < 12)) {
    finish("hit");
    return;
  }
  if (dash) dash--;
  tick++;
  if (!loot && near(hero, 913, 240, 32)) {
    pickup = tick;
    loot = true;
    tone(620, 0.45, 1380);
    hud();
  }
  if (loot && near(hero, 90, 240, 46)) {
    const time = (tick / 60).toFixed(2);
    try {
      if (!best() || +time < +best())
        localStorage.setItem("heist" + level, time);
    } catch {}
    finish("win");
  } else if (tick >= steps) finish("timeout");
  else if (tick > 540 && tick % 60 === 0) tone(170);
}
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function ring(x, y, r, color, width = 2, start = 0, end = 2 * Math.PI) {
  c.beginPath();
  c.arc(x, y, r, start, end);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function label(s, x, y, color, size = 15) {
  c.fillStyle = color;
  c.font = "bold " + size + "px Consolas,monospace";
  c.textAlign = "center";
  c.fillText(s, x, y + size * 0.34);
}
function glow(color) {
  c.shadowColor = color;
  c.shadowBlur = color ? 24 : 0;
}
function trail(p, t, color, width) {
  if (!p.length) return;
  c.beginPath();
  for (let j = Math.max(0, t - 32); j <= t; j++) {
    let [x, y] = ghost(p, j);
    c.lineTo(x, y);
  }
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function draw(ms) {
  const seconds = ms / 1000,
    [, gates, beams] = maps[level];
  box(0, 0, 1000, 480, "#080f17");
  for (let x = 20; x < 980; x += 40)
    for (let y = 20; y < 460; y += 40) {
      box(x, y, 39, 39, (x + y) % 120 ? "#101f2b" : "#12222f");
      box(x, y, 2, 2, "#395567");
    }
  for (let x = 20; x < 980; x += 80) {
    for (let y of [8, 463]) {
      box(x, y, 74, 9, "#243441");
      box(x + 7, y + 3, 29, 2, "#668997");
    }
  }
  for (let y = 32; y < 445; y += 12) {
    box(10, y, 5, 7, "#475666");
    box(985, y, 5, 7, "#475666");
  }
  const light = (x, y, color, r) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color + "50");
    g.addColorStop(1, color + "00");
    box(x - r, y - r, 2 * r, 2 * r, g);
  };
  light(90, 240, mint, 120);
  ring(90, 240, 46, mint);
  for (let i = 0; i < 8; i++)
    ring(90, 240, 51, mint, 4, i * 0.785 + seconds, i * 0.785 + seconds + 0.3);
  label(t("撤离", "EXIT"), 90, 311, mint, 18);
  gates.forEach(([x, y, a, b], i) => {
    const color = open[i] ? mint : "#fc886c",
      letter = "ABC"[i];
    c.setLineDash([4, 6]);
    c.strokeStyle = color + "99";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(x - 16, b);
    c.lineTo(x - 16, y);
    c.stroke();
    c.setLineDash([]);
    for (const [top, h] of [
      [20, y - 84],
      [y + 64, 396 - y],
    ]) {
      box(x - 16, top + 6, 40, h, "#050b12");
      box(x - 16, top, 32, h, "#394d5c");
      box(x - 13, top, 26, h - 4, "#233343");
      for (let j = top + 8; j < top + h - 6; j += 16)
        box(x - 9, j, 18, 5, "#101c27");
    }
    for (let d of [-1, 1]) {
      box(x - 21, y + d * 65 - 6, 42, 12, "#59717b");
      box(x - 17, y + d * 65 - 3, 34, 6, color);
    }
    if (!open[i]) {
      glow(color);
      box(x - 2, y - 61, 4, 122, color);
      glow();
      box(x - 13, y - 14, 26, 28, "#431f26");
      label(letter, x, y, white, 19);
    }
    light(a, b, mint, 80);
    ring(a, b, 32, mint, 2);
    if (level === 3) {
      const frames = tracks[i]?.hold ?? (i === tracks.length ? hold : 0);
      const left = Math.max(0, frames - (loot ? tick - pickup : 0));
      label((left / 60).toFixed(1) + "s", a, b + 49, left ? gold : white);
    }
    ring(a, b, 26, mint, open[i] ? 6 : 1);
    label(letter, a, b, mint, 24);
  });
  for (let b of beams) {
    const x = laser(b);
    glow(red);
    box(x - 2, 20, 4, 440, red);
    glow();
    box(x - 0.6, 20, 1.2, 440, "#ffcad1");
    for (let y of [20, 452]) box(x - 10, y, 20, 8, red);
  }
  if (!loot) {
    light(913, 240, gold, 130);
    label(t("核心", "CORE"), 913, 303, gold, 18);
    ring(913, 240, 34, gold, 2, seconds, seconds + 4.8);
    c.save();
    c.translate(913, 240);
    c.rotate(Math.PI / 4);
    glow(gold);
    box(-14, -14, 28, 28, gold);
    glow();
    box(-7, -7, 14, 14, "#fff9cf");
    c.restore();
  }
  tracks.forEach((p, i) => {
    c.setLineDash([5, 8]);
    trail(p, p.length - 1, mint + "55", 2);
    c.beginPath();
    for (const [x, y] of p) c.lineTo(x, y);
    c.stroke();
    c.setLineDash([]);
    const frame = replayFrame(p, Math.max(0, tick - 1)),
      [x, y] = ghost(p, frame);
    trail(p, frame, mint + "66", 7);
    ring(x, y, 11, mint, 3);
    label(i + 1, x, y - 22, mint);
    if (state === "ready") {
      let [a, b] = p.at(-1);
      ring(a, b, 14, mint, 3);
    }
  });
  const [x, y] = hero,
    color = loot ? gold : white;
  trail(path, Math.max(0, tick - 1), dash ? white : "#ffffff44", dash ? 12 : 4);
  glow(color);
  ring(x, y, 6, color, 10);
  glow();
  ring(
    x,
    y,
    17,
    cool ? "#768999" : mint,
    2,
    -1.57,
    -1.57 + 6.28 * (1 - cool / 65),
  );
  if (state === "ready") label(t("你", "YOU"), x, y - 29, white);
  box(20, 476, 960 * (1 - tick / steps), 4, tick > 540 ? red : mint);
  $("time").textContent = ((steps - tick) / 60).toFixed(2).padStart(5, "0");
  if (!["ready", "run"].includes(state)) {
    box(0, 0, 1000, 480, "#02070c99");
    label(
      $("strong").textContent,
      500,
      240,
      state === "win" ? gold : white,
      34,
    );
  }
}
let prev = 0,
  acc = 0;
function frame(now) {
  acc += Math.min(100, now - prev);
  prev = now;
  while (acc >= 1000 / 60) {
    if (state === "run") step();
    acc -= 1000 / 60;
  }
  draw(now);
  requestAnimationFrame(frame);
}
function soundLabel() {
  $("#sound").textContent = t(
    muted ? "声音 · 关" : "声音 · 开",
    muted ? "Sound · Off" : "Sound · On",
  );
}
reset();
onLanguage(() => {
  drawMaps();
  hud();
  soundLabel();
});
requestAnimationFrame(frame);
