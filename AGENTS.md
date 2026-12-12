# 小游戏网站协作规则

- 每次开工先检查 git status -sb，运行 git fetch origin --prune，核对 main 和 gh-pages。工作区干净且可快进时运行 git merge --ff-only origin/main，发布工作树同步 origin/gh-pages。分叉时保留双方改动，禁止强推。
- 每个可验证的小阶段完成后检查差异，按功能提交并推送 GitHub，再核对远端提交。不要提交缓存、密钥或无关改动。
- 所有游戏共用一个大厅和网站。每款游戏使用 games/<slug>/ 独立目录，加入构建入口，提供返回大厅的链接。优先多人联机，可提供单人模式。未完成的游戏标明状态。
- 提交前运行 npm test 和 npm run build。页面变更还要运行 npm run verify:browser 与 npm run verify:mobile。发布时将 dist 内容同步到发布工作树，保留 .git 和 .nojekyll，检查差异后推送 HEAD:gh-pages，并在正式网址验证。
- 管理文档统一用中文。根 README.md 顶部链接到两版，先英文后简体中文，用水平线分隔。每次同时更新并核对章节、事实及链接。产品界面长期保持简体中文和英文双语。

- 大厅和每款游戏（包括今后新增的游戏）必须使用 games/language.js 的全站语言偏好，提供可见的中英文切换入口。首次访问按浏览器语言选择，切换保留对局和分享参数。标题、说明、按钮、动态提示、对局结果、画布、弹窗和无障碍标签必须同步维护两种语言。静态译文见 games/messages.js，动态文案用 t、show 或 onLanguage。保留已有额外语言。
- 每次发布前另运行 npm run verify:languages，核对全部入口和桌面、移动端双语显示，补测新增的交互状态。发布后以正式网址设置 SITE 重跑双语测试。

- 后续以电脑浏览器里的网页小游戏为主。优先设计桌面布局、鼠标和键盘操作，并在游戏中标明按键。
