import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const base = process.env.SITE || server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 360, height: 740 },
  });
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const desk = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  desk.on("pageerror", (e) => errors.push(e.message));
  for (const id of ["starlit", "reef", "picnic", "rooftop", "comet"]) {
    await desk.goto(base + "games/" + id + "/?round=42&two=1");
    await desk.waitForSelector("main>*");
    assert(
      await desk.evaluate(() => {
        const rect = document.querySelector("main").getBoundingClientRect();
        return (
          rect.width > 500 &&
          rect.bottom <= innerHeight &&
          rect.left > document.querySelector("h1").getBoundingClientRect().right
        );
      }),
    );
    const press = (k) => desk.keyboard.press(k);
    if (id === "reef") {
      await press("3");
      assert.match(await desk.innerText("#status"), /2 号/);
    } else if (id === "picnic" || id === "starlit") {
      await press("ArrowRight");
      await press("Enter");
      if (id === "picnic")
        assert.equal(await desk.locator("main button:disabled").count(), 1);
      else assert.match(await desk.innerText("#status"), /1 步/);
    } else {
      await press("Space");
      assert.match(await desk.innerText("#status"), /得分/);
      await press("Space");
    }
    await desk.screenshot({ path: "output/" + id + "-desktop.png" });
  }
  await desk.close();
  await p.goto(base);
  assert.equal(await p.locator("main a").count(), 8);
  const status = () => p.locator("#status").innerText();
  for (const id of ["starlit", "reef", "picnic", "rooftop", "comet"]) {
    await p.goto(base + "games/" + id + "/?round=42&two=1");
    await p.waitForSelector("main>*");
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const tiles = p.locator("main button");
    if (id === "starlit") {
      const before = await status();
      await tiles.first().tap();
      await p.locator("aside").getByText("撤销").tap();
      assert.equal(await status(), before);
      for (let i = 0; i < 12 && !(await status()).includes("全亮"); i++) {
        await p.locator("aside").getByText("提示").tap();
        await p.locator('main button[style*="solid"]').tap();
      }
      assert.match(await status(), /全亮/);
    }
    if (id === "reef") {
      await p.evaluate(() => {
        for (let i = 0; i < 300; i++) {
          const options = document.querySelectorAll("aside button:enabled");
          if (!options.length) break;
          options[(i * 13 + Math.floor(i / 4)) % options.length].click();
        }
      });
      assert.match(await status(), /胜|平局/);
    }
    if (id === "picnic") {
      await tiles.first().tap();
      await tiles.nth(1).tap();
      await p.waitForFunction(
        () =>
          document.querySelector("#status").textContent.includes("2 号") ||
          document.querySelector("#status").textContent.includes("1 : 0"),
      );
    }
    if (id === "rooftop" || id === "comet") {
      await p.tap("canvas");
      await p.tap("canvas");
      await p.tap("canvas");
      await p.waitForFunction(() =>
        /滑落|撞上/.test(document.querySelector("#status").textContent),
      );
      await p.tap("canvas");
      await p.waitForSelector("canvas");
    }
    console.log(id, await status());
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
