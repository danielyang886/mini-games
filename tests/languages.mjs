import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const site = process.env.SITE || server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
const games = (await readdir("games", { withFileTypes: true }))
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();
try {
  for (const width of [1280, 320]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 640 : 800 },
      locale: width === 320 ? "zh-CN" : "en-US",
      hasTouch: width === 320,
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    async function check(lang) {
      await p.waitForSelector("#lang");
      const data = await p.evaluate(() => {
        const copy = document.body.cloneNode(true);
        copy
          .querySelectorAll("script,style,#lang")
          .forEach((el) => el.remove());
        return {
          lang: document.documentElement.lang,
          text: [
            document.title,
            copy.textContent,
            ...Array.from(copy.querySelectorAll("[aria-label]"), (el) =>
              el.getAttribute("aria-label"),
            ),
          ]
            .join(" ")
            .replace(/\s+/g, " "),
          overflow: document.documentElement.scrollWidth - innerWidth,
        };
      });
      assert.equal(data.lang, lang, p.url());
      if (lang === "en") assert.doesNotMatch(data.text, /\p{Script=Han}/u);
      else assert.match(data.text, /\p{Script=Han}/u);
      assert.ok(
        data.overflow <= 1,
        p.url() + " " + lang + " overflow " + data.overflow,
      );
      assert.deepEqual(errors, []);
    }
    await p.goto(site);
    await check(width === 320 ? "zh-CN" : "en");
    if (width === 320) await p.click("#lang");
    await check("en");
    const cards = await p
      .locator("main a")
      .evaluateAll((links) =>
        links.map((a) => a.getAttribute("href").split("/")[2]),
      );
    assert.deepEqual(cards.sort(), games);
    assert.ok(cards.includes("echo"));
    await p.click("#lang");
    await check("zh-CN");
    for (const game of games) {
      await p.click('a[href="./games/' + game + '/"]');
      await p.waitForURL("**/games/" + game + "/**");
      await check("zh-CN");
      const url = p.url();
      if (game === "echo") {
        await p.click("#action");
        await p.click("#pause");
      }
      if (game === "grid-duel") await p.click("#board button:first-child");
      if (game === "starlit" || game === "picnic")
        await p.click("main button:first-child");
      if (game === "fishing") await p.click("#play");
      if (game === "comet" || game === "rooftop") await p.click("canvas");
      await p.click("#lang");
      await check("en");
      assert.equal(p.url(), url);
      if (game === "echo")
        assert.equal(await p.innerText("strong"), "Time frozen");
      if (game === "grid-duel") assert.ok(await p.isEnabled("#lock"));
      if (game === "picnic")
        assert.ok(await p.isDisabled("main button:first-child"));
      if (game === "fishing")
        assert.equal(await p.innerText("#play"), "Strike");
      if (game === "starlit")
        assert.match(await p.innerText("#status"), /Moves 1/);
      await p.reload();
      await check("en");
      await p.click("header a");
      await p.waitForURL(site);
      await check("en");
      await p.click("#lang");
      await check("zh-CN");
      console.log(width, game, "双语切换、刷新与返回大厅通过");
    }
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}
