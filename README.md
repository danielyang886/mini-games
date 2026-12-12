[English](#english) · [简体中文](#简体中文)

# English

## Mini Games

## [🎮 Open the Arcade →](https://danielyang886.github.io/mini-games/)

A collection of short browser games for solo play and friendly competition. Switch between English and Simplified Chinese in the header. Your browser remembers the choice across all games.

### Games

- [Echo Heist](https://danielyang886.github.io/mini-games/games/echo/) · Record 12-second loops and team up with your past selves to escape four vaults.
- [Halfies](https://danielyang886.github.io/mini-games/games/halfies/) · Cut five shapes in half for up to 500 points. Play daily or share the same challenge with a friend. Scores are unverified.
- [Grid Duel](https://danielyang886.github.io/mini-games/games/grid-duel/) · Connect tiles over eight rounds against the computer or a friend on one device. After building, run `npm run rooms` for private rooms at http://127.0.0.1:4174/ and `npm run verify:duel` for tests.
- [Float Fishing](https://danielyang886.github.io/mini-games/games/fishing/) · Strike when the float dips and compare total catch weight over five casts. Play solo or send a friend the same five casts. Shared scores are unverified.
- [Star Map](https://danielyang886.github.io/mini-games/games/starlit/) · Light all 25 stars with cross-shaped switches.
- [Reef Race](https://danielyang886.github.io/mini-games/games/reef/) · Change colors to claim 33 tiles before your rival.
- [Picnic Pairs](https://danielyang886.github.io/mini-games/games/picnic/) · Match snacks solo or take turns on one device.
- [Cloud Tower](https://danielyang886.github.io/mini-games/games/rooftop/) · Stack floors and earn extra width with three perfect drops.
- [Comet Switch](https://danielyang886.github.io/mini-games/games/comet/) · Swap orbits to dodge rocks and collect stars.

### Development

Use Node.js 24. Run `npm ci` and `npm run dev`. The lobby lives in `index.html`, each game in `games/<slug>/`, and shared static assets in `public/`.

Run `npm test` and `npm run build`. With Chrome and Playwright’s Firefox and WebKit installed, run `npm run verify:browser`, `npm run verify:mobile` and `npm run verify:languages`. Publish the contents of `dist/` to `gh-pages`.

---

# 简体中文

## Mini Games

## [🎮 进入游戏大厅 →](https://danielyang886.github.io/mini-games/)

在浏览器里玩一局小游戏，独自挑战或与好友比拼。可在页顶切换简体中文和英文，浏览器会为大厅和所有游戏记住选择。

### 游戏

- [回声劫案](https://danielyang886.github.io/mini-games/games/echo/) · 录下 12 秒的行动，与过去的自己联手，从四座金库带回核心。
- [Halfies](https://danielyang886.github.io/mini-games/games/halfies/) · 将五个图形对半切开，满分 500 分。可参加每日挑战或分享同一组题目给好友。分享分数未经验证。
- [格子对决](https://danielyang886.github.io/mini-games/games/grid-duel/) · 与电脑或同屏好友下八轮棋，连接格子得分。构建后运行 `npm run rooms`，在 http://127.0.0.1:4174/ 使用私人房间，运行 `npm run verify:duel` 测试。
- [浮漂小钓](https://danielyang886.github.io/mini-games/games/fishing/) · 浮漂下沉时提竿，五竿比总重量。可单人练习或分享同一组五竿给好友，分享成绩未经验证。
- [点亮星图](https://danielyang886.github.io/mini-games/games/starlit/) · 翻转十字星阵，让整片夜空亮起来。
- [珊瑚争海](https://danielyang886.github.io/mini-games/games/reef/) · 从两角出发，变色吞并相邻海域。
- [野餐翻翻乐](https://danielyang886.github.io/mini-games/games/picnic/) · 记住点心位置，配对成功再翻一次。
- [云端叠楼](https://danielyang886.github.io/mini-games/games/rooftop/) · 看准时机落楼，悬空的部分会掉落。
- [彗星换轨](https://danielyang886.github.io/mini-games/games/comet/) · 切换内外轨道，躲开陨石收集星光。

### 开发

使用 Node.js 24，运行 `npm ci` 和 `npm run dev`。大厅入口为 `index.html`，每款游戏位于 `games/<slug>/`，共享静态资源位于 `public/`。

运行 `npm test` 和 `npm run build`。安装 Chrome 及 Playwright 的 Firefox 和 WebKit 后，运行 `npm run verify:browser`、`npm run verify:mobile` 和 `npm run verify:languages`。将 `dist/` 的内容发布到 `gh-pages`。
