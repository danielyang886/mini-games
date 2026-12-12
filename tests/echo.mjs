import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    locale: "zh-CN",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(
    (process.env.SITE || server.resolvedUrls.local[0]) + "games/echo/",
  );
  await p.waitForSelector("#maps button", { timeout: 5000 });
  await p.keyboard.down("d");
  await p.waitForFunction(
    () => document.querySelector("time").textContent !== "12.00",
  );
  await p.keyboard.up("d");
  await p.keyboard.press("Escape");
  assert.equal(await p.innerText("strong"), "时间冻结");
  await p.setViewportSize({ width: 375, height: 740 });
  await p.tap("#retry");
  await p.tap("#pad");
  await p.tap("#pause");
  assert.equal(await p.innerText("strong"), "时间冻结");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= 375),
  );
  assert.deepEqual(errors, []);
  console.log("键盘、触控与暂停通过", p.url());
  const html = await readFile("games/echo/index.html", "utf8");
  await p.goto("about:blank");
  await p.setContent(html.replace(/<script.*?<\/script>/s, ""));
  const code = await readFile("games/echo/main.js", "utf8");
  await p.addScriptTag({
    type: "module",
    content:
      code
        .replace(
          /^import .*language.js.*$/m,
          "const t=zh=>zh,onLanguage=fn=>fn();",
        )
        .replaceAll("requestAnimationFrame(frame)", "void 0") +
      `
muted=true
window.runVault=(i)=>{
 level=i;tracks=[];reset()
 function go(a,b){
 for(let j=0;j<240&&state==="run";j++){
 const [x,y]=hero,l=Math.hypot(a-x,b-y)
 if(l<4)return
 stick=[(a-x)/l,(b-y)/l]
 const danger=maps[i][2].some(z=>Math.abs(laser(z)-x)<36)
 if(danger&&!dash){
 if(cool)stick=[0,0]
 else burst=true
 }
 step()
 }
 if(state!=="win")throw Error(JSON.stringify({i,state,tick,hero,a,b,open}))
 }
 const lanes=[[0],[0,1],[0,1,2],[0,1]][i]
 function cross(j,back=false){
 const [x,y]=maps[i][1][j]
 go(x+(back?38:-38),y)
 go(x+(back?-38:38),y)
 }
 for(let j=0;j<lanes.length;j++){
 action()
 for(let k=0;k<j;k++)cross(k)
 const [,,a,b]=maps[i][1][j]
 go(a,b);if(i===3){stick=[0,0];for(let k=0;k<(j?120:240);k++)step()}action()
 }
 action()
 for(let j=0;j<lanes.length;j++)cross(j)
 go(913,240)
 for(let j=lanes.length-1;j>=0;j--)cross(j,true)
 go(90,240)
 return [state,tick/60]
}`,
  });
  for (let i = 0; i < 4; i++) {
    const result = await p.evaluate((i) => window.runVault(i), i);
    console.log(i + 1, result);
    assert.equal(result[0], "win");
  }
} finally {
  await browser.close();
  await server.close();
}
