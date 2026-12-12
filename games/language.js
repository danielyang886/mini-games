import { english } from "./messages.js";
const key = "mini-games.language";
function preference() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export let language =
  preference() || (navigator.language.startsWith("zh") ? "zh" : "en");
export const t = (zh, en) => (language === "zh" ? zh : en);
const listeners = new Set();
export function onLanguage(fn) {
  listeners.add(fn);
  fn();
}
function apply(value) {
  language = value;
  document.documentElement.lang = t("zh-CN", "en");
  listeners.forEach((fn) => fn());
}
export function choose(value) {
  try {
    localStorage.setItem(key, value);
    localStorage.removeItem("halfies.lang");
  } catch {}
  apply(value);
}
window.addEventListener("pageshow", (e) => {
  const value = preference();
  if (e.persisted && value && value !== language) apply(value);
});
apply(language);

// 静态文案只绑定一次。动态文案由各游戏按当前状态重绘，避免重开对局。
const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  if (node.parentElement?.matches("style,script")) continue;
  const zh = node.data.trim().replace(/\s+/g, " ");
  if (!Object.hasOwn(english, zh)) continue;
  const original = node.data;
  onLanguage(
    () =>
      (node.data = t(original, original.replace(original.trim(), english[zh]))),
  );
}
for (const el of document.querySelectorAll("[aria-label]")) {
  const zh = el.getAttribute("aria-label");
  if (english[zh])
    onLanguage(() => el.setAttribute("aria-label", t(zh, english[zh])));
}
if (!document.querySelector("#lang")) {
  const button = document.createElement("button");
  button.id = "lang";
  document.querySelector("header").append(button);
  button.onclick = () => choose(t("en", "zh"));
  onLanguage(() => {
    button.textContent = t("English", "中文");
    button.lang = t("en", "zh-CN");
    button.title = t("切换至英文", "Switch to Chinese");
  });
}

const messages = new Map();
export function show(el, zh, en) {
  messages.set(el, [zh, en]);
  el.textContent = t(zh, en);
}
onLanguage(() => {
  for (const [el, pair] of messages) el.textContent = t(...pair);
});
