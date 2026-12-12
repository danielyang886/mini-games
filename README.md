[English](#english) · [简体中文](#简体中文)

# English

## Mini Games

[Open the arcade](https://danielyang886.github.io/mini-games/)

A collection of short browser games for solo play and friendly competition.

### Games

- [Halfies](https://danielyang886.github.io/mini-games/games/halfies/) · Cut five shapes in half for up to 500 points. Play daily or share the same challenge with a friend. Scores are unverified.
- Grid Duel · In preparation. Two players will pick cells simultaneously and score by connecting their tiles. Online rooms are planned.

### Development

Use Node.js 24. Run `npm ci` and `npm run dev`. The lobby lives in `index.html`, each game in `games/<slug>/`, and shared static assets in `public/`.

Run `npm test` and `npm run build`. With Chrome and Playwright’s Firefox and WebKit installed, run `npm run verify:browser` and `npm run verify:mobile`. Publish the contents of `dist/` to `gh-pages`.

---

# 简体中文

## Mini Games

[进入小游戏厅](https://danielyang886.github.io/mini-games/)

在浏览器里玩一局小游戏，独自挑战或与好友比拼。

### 游戏

- [Halfies](https://danielyang886.github.io/mini-games/games/halfies/) · 将五个图形对半切开，满分 500 分。可参加每日挑战或分享同一组题目给好友。分享分数未经验证。
- 格子对决 · 筹备中。两名玩家同时选格，连接己方格子得分。计划支持在线房间。

### 开发

使用 Node.js 24，运行 `npm ci` 和 `npm run dev`。大厅入口为 `index.html`，每款游戏位于 `games/<slug>/`，共享静态资源位于 `public/`。

运行 `npm test` 和 `npm run build`。安装 Chrome 及 Playwright 的 Firefox 和 WebKit 后，运行 `npm run verify:browser` 和 `npm run verify:mobile`。将 `dist/` 的内容发布到 `gh-pages`。
