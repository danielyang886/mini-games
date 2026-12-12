import "./style.css";
import { language, choose, onLanguage } from "../../language.js";
import { area, clip, shape } from "./math.js";
const $ = (s) => document.querySelector(s),
  board = $("#board"),
  actions = $("#actions"),
  dialog = $("dialog");
const get = (k) => {
  try {
    return localStorage.getItem("halfies." + k);
  } catch {}
};
const save = (k, v) => {
  try {
    localStorage.setItem("halfies." + k, v);
  } catch {}
};

let lang = language === "zh" ? 1 : 0;
const t = (...a) => a[lang];
const ink = "#29203e";
const icon = (d) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  d +
  '"/></svg>';
const trophy = icon(
  "M6 4H18V9Q18 16 12 16Q6 16 6 9ZM6 6H2Q2 12 7 12M18 6H22Q22 12 17 12M12 16V21M8 21H16",
);
const calendar = icon("M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M9 15L11 17L15 13");
let muted = get("mute") === "1",
  ctx;
function tone(f) {
  if (muted || !window.AudioContext) return;
  ctx ??= new AudioContext();
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.frequency.value = f;
  g.gain.value = 0.08;
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.23);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 0.24);
}
const params = new URLSearchParams(location.search);
const today = Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""));
const random = () => Math.floor(Math.random() * 1e9) + 1;
let seed = Number(params.get("s")) >>> 0 || random(),
  daily = params.get("d") === "1" && seed === today;
let rival = Math.min(500, Math.max(0, Number(params.get("p")) || 0));
let cuts = [],
  scores = [],
  poly,
  start,
  pointer,
  cut,
  finished = false,
  angle = 0,
  offset = 0;
const sum = () => scores.reduce((a, b) => a + b, 0) / 10;
const colors = [
  ["#ffc53e", "#f59828", "#fff091"],
  ["#ff94ac", "#f55c89", "#ffd1d9"],
  ["#6de3c2", "#27bcaa", "#ccffdb"],
  ["#a993ff", "#8360ee", "#e0ccff"],
  ["#ff9261", "#fa6553", "#ffd89e"],
];
function pal(i) {
  const [base, dark, light] = colors[i];
  const points = poly.join(" ");
  const eye = i === 1 ? "M-10 4Q0 -12 10 4" : i === 3 ? "M-9 -5L8 1L-9 6" : "";
  const eyes = [-42, 42]
    .map(
      (x) =>
        '<g transform="translate(' +
        x +
        ' 0)">' +
        (eye
          ? '<path d="' +
            eye +
            '" fill="none" stroke="' +
            ink +
            '" stroke-width="6" stroke-linecap="round"/>'
          : '<ellipse rx="10" ry="15"/><circle cx="-3" cy="-6" r="3" fill="white"/>') +
        "</g>",
    )
    .join("");
  return `<defs><clipPath id="skin"><polygon points="${points}"/></clipPath>
 <g id="pal"><polygon points="${points}" fill="${dark}"/>
 <g clip-path="url(#skin)"><polygon points="${points}" transform="translate(-4 -16)" fill="${base}"/>
 <polygon points="${points}" transform="translate(2 9)" fill="none" stroke="${light}" stroke-width="11"/>
 <g fill="${light}" transform="translate(-63 -76) rotate(-32)"><ellipse rx="23" ry="9"/><circle cx="33" r="6"/></g>
 <g fill="${ink}" transform="translate(0 -8)"><g class="face">${eyes}</g>
 <g fill="#ff6079" opacity=".68"><ellipse cx="-59" cy="21" rx="17" ry="9"/><ellipse cx="59" cy="21" rx="17" ry="9"/></g>
 ${i % 2 ? '<path d="M-13 10Q0 35 13 10" stroke="#29203e" fill="none" stroke-width="5" stroke-linecap="round"/>' : '<path d="M-15 10Q0 14 15 10Q14 34 0 33Q-14 33 -15 10"/><path fill="#ff7382" d="M-9 24Q0 17 9 24Q0 36 -9 24"/>'}
 </g></g><polygon points="${points}" stroke="${ink}" stroke-width="5" fill="none"/></g></defs>`;
}
const stars = `<g class="wink" stroke="${ink}" stroke-width="3" stroke-linejoin="round">
 <path fill="#c7a4ff" d="M-188 -131q2 21 18 23q-17 3 -18 23q-3 -19 -19 -23q17 -4 19 -23Z"/>
 <path fill="#ffca43" d="M181 67q3 23 21 26q-18 2 -21 25q-4 -22 -21 -25q17 -3 21 -26Z"/>
 <circle cx="154" cy="-129" r="7" fill="#fe91ac"/><circle cx="-165" cy="121" r="6" fill="#7ce1ce"/>
 <path d="M-190 26l-19 7m22 5l-11 9M190 -45l14 -10m-9 21l18 -3" stroke-linecap="round" stroke-width="5"/></g>`;
const box = [
  [-500, -500],
  [500, -500],
  [500, 500],
  [-500, 500],
];
function draw() {
  const i = scores.length - (cut ? 1 : 0);
  board.innerHTML =
    stars +
    '<ellipse cy="164" rx="119" ry="11" fill="#372841" opacity=".11"/>' +
    pal(i) +
    '<use href="#pal"/><g id="line"></g>';
  if (!cut) return;
  const { n, d, p } = cut;
  board.querySelector("use").remove();
  for (const sign of [1, -1]) {
    const k = n.map((x) => x * sign),
      v = d * sign;
    const edge = [-1, 1].map((r) => [
      v * k[0] + r * 400 * k[1],
      v * k[1] - r * 400 * k[0],
    ]);
    board.insertAdjacentHTML(
      "beforeend",
      `<clipPath id="half${sign}"><polygon points="${clip(box, k, v).join(" ")}"/></clipPath>
   <g class="piece" style="transform:translate(${k[0] * 19}px,${k[1] * 19}px)"><g clip-path="url(#half${sign})"><use href="#pal"/>
   <polyline points="${edge.join(" ")}" stroke="${ink}" stroke-width="8" clip-path="url(#skin)"/></g></g>`,
    );
  }
  const horizontal = Math.abs(n[0]) > 0.68;
  for (const s of [1, -1]) {
    const side = s * (horizontal ? n[0] : n[1]) >= 0;
    board.insertAdjacentHTML(
      "beforeend",
      `<g transform="translate(${horizontal ? s * 178 : 0} ${horizontal ? 0 : s * 163})"><rect x="-57" y="-22" width="114" height="44" rx="22" fill="white" stroke="${ink}" stroke-width="3"/><text y="9" text-anchor="middle" font-size="24" font-weight="900" fill="${ink}">${(side ? p : 100 - p).toFixed(2)}%</text></g>`,
    );
  }
}
function controls() {
  $("#lang").textContent = lang === 0 ? "中文" : "EN";
  document.title = t(
    "Halfies — Can you cut a perfect 50/50?",
    "Halfies · 挑战完美对半分",
    "Halfies — Corte ao meio",
  );
  $('meta[name="description"]').content = t(
    "Split five shapes as close to 50/50 as possible.",
    "用五刀挑战完美对半分。",
    "Divida cinco formas ao meio.",
  );
  $(".logo").ariaLabel = t("Back to arcade", "返回大厅", "Voltar aos jogos");
  $("dialog button").textContent = t("OK", "知道了", "OK");
  document.documentElement.lang = ["en", "zh-CN", "pt-BR"][lang];
  $("#lang").ariaLabel = t("Language", "语言", "Idioma");
  $("#help").ariaLabel = t("How to play", "玩法", "Como jogar");
  $("#sound").ariaLabel = t("Sound", "声音", "Som");
  $("#sound").setAttribute("aria-pressed", String(!muted));
  $("#sound").innerHTML = icon(
    "M3 9H7L12 4V20L7 15H3Z " +
      (muted ? "M16 9L22 15M22 9L16 15" : "M16 8Q20 12 16 16M19 5Q26 12 19 19"),
  );
}
function button(label, fn, primary = false) {
  const b = document.createElement("button");
  b.innerHTML = label;
  b.onclick = fn;
  if (primary) b.className = "primary";
  if (fn === next) {
    b.addEventListener("touchstart", (e) => e.preventDefault(), {
      passive: false,
    });
    b.onpointerup = (e) => {
      if (
        e.pointerType === "touch" &&
        b.contains(document.elementFromPoint(e.clientX, e.clientY))
      ) {
        b.onclick = null;
        fn();
      }
    };
  }
  actions.append(b);
}
function render() {
  controls();
  const i = scores.length;
  $("#round").textContent =
    (daily
      ? t("Daily", "每日", "Diário")
      : rival
        ? t("Duel", "对战", "Duelo")
        : t("Round", "回合", "Rodada")) +
    " " +
    (cut ? i : i + 1) +
    "/5";
  $("#dots").innerHTML = Array.from(
    { length: 5 },
    (_, j) =>
      '<i class="' + (j < i ? "done" : j === i ? "current" : "") + '"></i>',
  ).join("");
  $("#total").textContent = "★ " + sum().toFixed(1);
  $("#best").innerHTML =
    trophy +
    t("Best", "最高分", "Recorde") +
    " " +
    Number(get("best") || 0).toFixed(1);
  $("#daily").innerHTML =
    calendar +
    (daily
      ? t("Free play", "自由玩", "Livre")
      : t("Daily challenge", "每日挑战", "Desafio diário"));
  const score = scores.at(-1) / 10;
  $("#title").textContent = finished
    ? sum().toFixed(1) + " / 500"
    : !cut
      ? t("Cut me in half!", "把我分成两半！", "Corte ao meio!")
      : score === 100
        ? t("Perfect!", "完美对半！", "Perfeito!")
        : score >= 97
          ? t("So close!", "就差一点！", "Quase lá!")
          : score >= 90
            ? t("Nice slice!", "漂亮！", "Mandou bem!")
            : score >= 75
              ? t("Not bad!", "还不错！", "Muito bem!")
              : t("Oops!", "切偏啦！", "Ops!");
  const drag = t(
    "Drag a line to split me 50/50",
    "划一条直线，让两边各占 50%",
    "Arraste para dividir em 50/50",
  );
  $("#hint").textContent = finished
    ? rival
      ? (sum() > rival
          ? t("You win!", "你赢了！", "Você venceu!")
          : sum() === rival
            ? t("Tie!", "平局！", "Empate!")
            : t("Try again!", "再试一次！", "Tente de novo!")) +
        " vs " +
        rival
      : t("Best slice", "最佳一刀", "Melhor corte") +
        " · " +
        Math.max(...scores) / 10 +
        "/100"
    : cut
      ? "+" + score.toFixed(1) + t(" points", " 分", " pontos")
      : rival
        ? t("Beat ", "目标超过 ", "Supere ") + rival + " · " + drag
        : drag;
  board.ariaLabel = drag;
  actions.replaceChildren();
  if (finished) {
    board.innerHTML =
      stars +
      scores
        .map((v, j) => {
          const [x, y] = [
            [-118, -75],
            [0, -75],
            [118, -75],
            [-60, 72],
            [60, 72],
          ][j];
          const { n, d } = cuts[j],
            outline = shape(seed, j);
          return `<g transform="translate(${x} ${y})"><g transform="scale(.29)">
   <polygon points="${outline.join(" ")}" fill="${colors[j][0]}"/>
   <polygon points="${clip(outline, n, d).join(" ")}" fill="${colors[j][2]}" stroke="${ink}" stroke-width="8"/>
   <polygon points="${outline.join(" ")}" fill="none" stroke="${ink}" stroke-width="11"/></g>
   <text text-anchor="middle" y="65" font-size="23" font-weight="900" fill="${ink}">${(v / 10).toFixed(1)}</text></g>`;
        })
        .join("");
    button(t("Share", "分享", "Enviar"), share, true);
    button(t("Retry", "重玩", "Repetir"), () => reset(seed, daily, rival));
    button(t("New", "新一局", "Novo"), () => reset(random()));
  } else {
    draw();
    if (cut)
      button(
        (i === 5
          ? t("Results", "查看成绩", "Resultado")
          : t("Next slice", "下一刀", "Próximo")) + " →",
        next,
        true,
      );
    else
      button(
        icon("M4 20L20 4M3 10L10 3M14 21L21 14") +
          t("Aim & slice", "瞄准切线", "Mirar e cortar"),
        aim,
        true,
      );
  }
}
function reset(s, d = false, r = 0) {
  seed = s;
  daily = d;
  rival = r;
  scores = [];
  cuts = [];
  cut = null;
  finished = false;
  start = null;
  angle = offset = 0;
  history.replaceState(
    null,
    "",
    location.pathname +
      (d ? "?d=1&s=" + seed : r ? "?s=" + seed + "&p=" + r : ""),
  );
  poly = shape(seed, 0);
  render();
}
function next(e) {
  if (scores.length === 5) finished = true;
  else {
    cut = null;
    angle = offset = 0;
    poly = shape(seed, scores.length);
  }
  render();
  if (!finished && e?.detail === 0) board.focus({ preventScroll: true });
}
function slice(n, d) {
  if (cut) return;
  start = null;
  const p = (100 * area(clip(poly, n, d))) / area(poly);
  if (p < 0.05 || p > 99.95) {
    if ($("input")) line(normal(), offset);
    else $("#line").innerHTML = "";
    $("#hint").textContent = t(
      "Missed! Try crossing the shape.",
      "没切到，再划一次吧！",
      "Tente cruzar a forma!",
    );
    return;
  }
  cut = { p, n, d };
  const value = Math.round(Math.min(p, 100 - p) * 20);
  scores.push(value);
  cuts.push(cut);
  if (scores.length === 5)
    save("best", Math.max(sum(), Number(get("best") || 0)));
  tone(260 + value * 0.4);
  if (value >= 970) setTimeout(() => tone(880), 115);
  render();
  if (value >= 970 && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    for (let j = 0; j < 26; j++) {
      const a = j * 2.4,
        r = 145 + Math.random() * 95;
      const bit = document.createElementNS(board.namespaceURI, "rect");
      for (const [key, v] of Object.entries({
        x: -4,
        y: -7,
        width: 8,
        height: 14,
        rx: 2,
        fill: colors[j % 5][0],
      }))
        bit.setAttribute(key, v);
      board.append(bit);
      bit.animate(
        [
          { transform: "scale(.5)" },
          { opacity: 1, offset: 0.5 },
          {
            transform:
              "translate(" +
              Math.cos(a) * r +
              "px," +
              Math.sin(a) * r +
              "px) rotate(300deg)",
            opacity: 0,
          },
        ],
        { duration: 740, easing: "ease-out" },
      ).onfinish = () => bit.remove();
    }
  }
  board.querySelectorAll(".piece").forEach((el) => {
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
      el.animate([{ transform: "none" }, { transform: el.style.transform }], {
        duration: 420,
        easing: "cubic-bezier(.15,1.5,.4,1)",
      });
  });
}
async function share() {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("s", seed);
  url.searchParams.set("p", sum());
  if (daily) url.searchParams.set("d", 1);
  const text =
    "Halfies · " +
    sum().toFixed(1) +
    "/500 " +
    scores.map((x) => (x >= 970 ? "🟩" : x >= 900 ? "🟨" : "🟧")).join("") +
    " " +
    t("Beat my score!", "来挑战我的分数！", "Supere minha pontuação!");
  try {
    if (navigator.share) {
      await navigator.share({ title: "Halfies", text, url: url.href });
      return;
    }
    await navigator.clipboard.writeText(text + " " + url.href);
    $("#hint").textContent = t(
      "Challenge copied!",
      "挑战链接已复制！",
      "Link copiado!",
    );
  } catch (e) {
    if (e.name !== "AbortError") prompt(text, url.href);
  }
}
function line(n, d) {
  const pts = [-1, 1].map((s) => [
    d * n[0] + s * 430 * n[1],
    d * n[1] - s * 430 * n[0],
  ]);
  $("#line").innerHTML =
    `<g clip-path="url(#guide)"><polyline points="${pts.join(" ")}" stroke="white" stroke-width="7"/><polyline points="${pts.join(" ")}" stroke="${ink}" stroke-width="4" stroke-dasharray="10 6"/></g><clipPath id="guide"><rect x="-245" y="-199" width="490" height="398"/></clipPath>`;
}
function point(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    board.getScreenCTM().inverse(),
  );
  return [p.x, p.y];
}
function move(e, end) {
  if (!start || pointer !== e.pointerId) return;
  const [x, y] = point(e),
    a = x - start[0],
    b = y - start[1],
    l = Math.hypot(a, b);
  if (end) start = null;
  if (l < 12) {
    $("#line").innerHTML = "";
    return;
  }
  const n = [-b / l, a / l],
    d = n[0] * x + n[1] * y;
  if (end) slice(n, d);
  else line(n, d);
}
board.onpointerdown = (e) => {
  if (cut || start || e.button !== 0) return;
  pointer = e.pointerId;
  board.setPointerCapture(pointer);
  start = point(e);
};
board.onpointermove = (e) => move(e, false);
board.onpointerup = (e) => move(e, true);
board.onlostpointercapture = (e) => {
  if (start && pointer === e.pointerId) {
    start = null;
    $("#line").innerHTML = "";
  }
};
const normal = () => [Math.sin(angle), Math.cos(angle)];
function aim() {
  if (cut || start) return;
  if (!$("#line").children.length) offset = 50;
  actions.replaceChildren();
  const range = document.createElement("input");
  range.type = "range";
  range.min = -120;
  range.max = 120;
  range.value = offset;
  range.style.cssText = "width:35%;accent-color:#7545eb;height:40px";
  range.ariaLabel = t("Position", "位置", "Posição");
  range.oninput = () => {
    offset = Number(range.value);
    line(normal(), offset);
  };
  actions.append(range);
  button("↻", () => {
    angle += Math.PI / 12;
    line(normal(), offset);
  });
  actions.lastChild.ariaLabel = t("Rotate", "旋转", "Girar");
  button(t("Slice!", "切！", "Cortar!"), () => slice(normal(), offset), true);
  line(normal(), offset);
}
board.onkeydown = (e) => {
  if (
    cut ||
    start ||
    !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "].includes(
      e.key,
    )
  )
    return;
  e.preventDefault();
  if (!$("#line").children.length) aim();
  else if (e.key === "Enter" || e.key === " ") slice(normal(), offset);
  else {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      angle += (e.key === "ArrowLeft" ? -1 : 1) * 0.06;
    else
      offset = Math.max(
        -120,
        Math.min(120, offset + (e.key === "ArrowUp" ? -2 : 2)),
      );
    line(normal(), offset);
    if ($("input")) $("input").value = offset;
  }
};
$("#lang").onclick = () => {
  choose(lang === 0 ? "zh" : "en");
};
$("#portuguese").onclick = () => {
  save("lang", 2);
  lang = 2;
  render();
};
$("#sound").onclick = () => {
  muted = !muted;
  save("mute", +muted);
  tone(540);
  controls();
};
$("#daily").onclick = () => {
  if (
    scores.length &&
    !finished &&
    !confirm(t("Leave this game?", "放弃当前进度？", "Sair desta partida?"))
  )
    return;
  if (daily) reset(random());
  else
    reset(
      Number(new Date().toISOString().slice(0, 10).replaceAll("-", "")),
      true,
    );
};
$("#help").onclick = () => {
  $("h2").textContent = $("#help").ariaLabel;
  $("p").textContent = t(
    "Drag anywhere to aim a straight line. Release to slice, or use Aim & slice for fine control.\n\nYour score is twice the smaller percentage. Get 50/50 for 100 points! After five cuts, share the same shapes with friends. Daily shapes change at midnight UTC.\n\nKeyboard: focus the shape, use arrows to move and rotate, then Enter.",
    "按住拖动来瞄准，松手切开。也可以用下方按钮微调位置和角度。\n\n较小一边的百分数乘二就是得分。完美对半得 100 分！五刀后可分享同一组题。每日挑战在 UTC 零点更新。\n\n键盘操作时选中团子，用方向键移动和旋转，回车切开。",
    "Arraste para mirar e solte para cortar. Use o botão abaixo para ajustar.\n\nA pontuação é o dobro da porcentagem menor. Divida ao meio para ganhar 100 pontos! Após cinco cortes, envie as mesmas formas aos amigos. O desafio muda à meia-noite UTC.\n\nCom a forma em foco, use as setas e Enter.",
  );
  dialog.showModal();
};
$("#hint").setAttribute("aria-live", "polite");
poly = shape(seed, 0);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("../../sw.js").catch(() => {});

onLanguage(() => {
  lang = get("lang") === "2" ? 2 : language === "zh" ? 1 : 0;
  render();
});
