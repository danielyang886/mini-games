import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    hasTouch: true,
    isMobile: true,
    locale: "en-US",
  });
  p.setDefaultTimeout(7000);
  await p.goto(
    (process.env.SITE || server.resolvedUrls.local[0]) + "?s=1234567",
  );
  await p.waitForSelector("#board");
  await p.evaluate(() => document.fonts.ready);
  if (!process.env.SITE) {
    const css = await p.addStyleTag({
      content: `header{position:absolute;left:6%;top:30%;padding:0}.logo{font-size:112px}.logo img{width:108px}nav,footer,#actions,#meter{display:none}main{position:absolute;right:4%;height:630px;width:590px;padding:0}h1,#hint{position:fixed;left:7%;top:49%;font-size:57px}#hint{top:64%;font-size:29px}`,
    });
    await p.screenshot({ path: "output/halfies.jpg", quality: 90 });
    await css.evaluate((el) => el.remove());
  }
  await p.evaluate(() =>
    Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, fail) => setTimeout(() => fail("SW"), 12000)),
    ]),
  );
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector("#board");
  await p.setViewportSize({ width: 320, height: 568 });
  const c = await p.context().newCDPSession(p);
  for (let i = 0; i < 5; i++) {
    const { x, y, width, height } = await p.locator("#board").boundingBox();
    for (const [type, pos] of [
      ["touchStart", 0.1],
      ["touchMove", 0.55],
      ["touchEnd", 0],
    ]) {
      await c.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: pos ? [{ x: x + width * pos, y: y + height / 2 }] : [],
      });
    }
    await p.waitForSelector(".piece");
    await p.waitForTimeout(200);
    await p.tap("#actions button");
    await p.waitForSelector(".piece", { state: "detached" });
  }
  await p.screenshot({ path: "output/result.jpg" });
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  await p.tap("#actions button:nth-child(2)");
  await p.setViewportSize({ width: 740, height: 360 });
  await p.screenshot({ path: "output/wide.jpg" });
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollHeight),
    360,
  );
  console.log("离线触控、重玩、横屏通过");
} finally {
  await browser.close();
  server.httpServer.close();
}
