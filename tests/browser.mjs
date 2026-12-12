import { chromium, firefox, webkit } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const url = process.env.SITE || server.resolvedUrls.local[0];
try {
  for (const type of [chromium, webkit, firefox]) {
    const name = type.name(),
      desktop = type === chromium;
    const b = await type.launch(desktop ? { channel: "chrome" } : {});
    try {
      const p = await b.newPage({
        viewport: desktop
          ? { width: 1200, height: 800 }
          : { width: 375, height: 700 },
        hasTouch: true,
        locale: "en-US",
      });
      p.setDefaultTimeout(4500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(url);
      await p.locator('a[href="./games/halfies/"]').click();
      await p.waitForSelector("#board");
      await p.locator("a.logo").click();
      await p.locator('a[href="./games/fishing/"]').click();
      await p.waitForSelector("#play");
      await p.screenshot({ path: "output/fishing-" + name + ".jpg" });
      await p.tap("#play");
      await p.waitForSelector("#lake.bite", { timeout: 6000 });
      await p.keyboard.press("Space");
      await p.waitForSelector("li.hit");
      await p.locator("header a").click();
      await p.waitForSelector("a.fishing");
      await p.goto(url + "?s=1234567");
      await p.waitForSelector("#pal", { state: "attached" });
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: "output/" + name + ".jpg" });
      const original = await p
        .locator("#pal polygon")
        .first()
        .getAttribute("points");
      for (let i = 0; i < 5; i++) {
        const { x, y, width, height } = await p.locator("#board").boundingBox();
        if (i === 1) {
          await p.tap("#actions button");
          await p.tap("#actions button:last-child");
        } else if (i === 2) {
          await p.focus("#board");
          for (const key of ["ArrowDown", "ArrowLeft", "Enter"])
            await p.keyboard.press(key);
        } else {
          await p.mouse.move(x + 40, y + height * 0.4);
          await p.mouse.down();
          await p.mouse.move(x + width - 40, y + height * 0.55, { steps: 5 });
          await p.mouse.up();
        }
        await p.waitForSelector(".piece");
        if (!i) {
          await p.waitForTimeout(500);
          await p.screenshot({ path: "output/" + name + "-cut.jpg" });
        }
        await p.click("#actions button");
      }
      assert.match(await p.innerText("h1"), /500/);
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: (data) => (window.shared = data.url),
        }),
      );
      await p.click("#actions button");
      const shared = await p.evaluate(() => window.shared);
      assert.ok(shared.includes("s=1234567&p="));
      await p.goto(shared);
      await p.reload();
      assert.equal(
        await p.locator("#pal polygon").first().getAttribute("points"),
        original,
      );
      await p.click("#daily");
      await p.click("#lang");
      assert.match(await p.innerText("h1"), /两半/);
      assert.deepEqual(errors, []);
      console.log(name, shared);
    } finally {
      await b.close();
    }
  }
} finally {
  server.httpServer.close();
}
