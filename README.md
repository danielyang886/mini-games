# [▶ Try Foldscape online · 立即在线体验](https://danielyang886.github.io/Foldscape/)

[English](#english) · [简体中文](#简体中文)

# English

## Foldscape

[Download v1.0.0](https://github.com/danielyang886/Foldscape/releases/tag/v1.0.0) · [Open the studio](https://danielyang886.github.io/Foldscape/) · [Mirror](https://foldscape-studio.spicylemur32768.chatgpt.site/) · [Design notes](docs/调研与设计.md) · [Release checks](docs/发布与验证.md)

Make a picture that changes as you walk past it. Foldscape calculates individual pleat widths and prewarps two images for a pair of viewing positions. It includes three original image pairs and interfaces in English, Simplified Chinese and Brazilian Portuguese.

[![Foldscape with the Alpine Echo print](public/share.jpg)](https://danielyang886.github.io/Foldscape/)

### Make your first print

1. Choose a preset or drop two still JPEG, PNG or WebP images into the preview. Select a thumbnail to crop, zoom, rotate or mirror. Each file can be up to 24 MiB, 50 megapixels and 16,384 pixels on its longest side. Imports are resized to at most 4,096 pixels on that side and transparency becomes white.
2. Enter the **folded** width and height in millimetres. Set the number of pleats, the perpendicular distance from the backing and the angle from the centerline. Drag to rotate or press **A** and **B** for the two calibrated views.
3. Check **Print layout**. Export a PDF for A4, A3 or Letter and print single-sided at 100%. Check the 50 mm scale. Score between matching marks before trimming. Butt multiple panels together in order and tape from behind.
4. Fold red peaks toward you and blue valleys away. All panel joins are valleys. Stand the folds along the full-size zigzag. Keep your eye level with the center and follow the printed offsets. For the default 180 × 120 mm piece, step back 750 mm and then move 750 mm left or right.

### Files and privacy

The editor processes images locally and keeps one automatic draft in the browser when storage is available. Save a `.foldscape` project from the title menu before changing devices or clearing data. The project retains both imported images, including areas outside the crop. A new draft replaces the previous one. Tabs do not merge edits.

**Export** offers a print PDF, a flat PNG with density metadata, a 3D PNG snapshot and an interactive HTML card. The card contains the cropped artwork and opens offline. Share only files whose images you intend to disclose. The portable editor `Foldscape.html` also runs offline. Local file storage varies by browser, so keep project files.

### Run and verify

Use Node.js 24 and npm. The checks use installed Chrome by default. Firefox and WebKit are optional Playwright engines.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run portable
npm run verify:optics
npm run verify:browser
npx playwright install firefox webkit
npm run verify:browser -- firefox webkit
```

### Publish

Serve the contents of `dist/` over HTTPS with `index.html` at the site root. No application server, database or API keys are needed. Update the social preview URL in `index.html` before rebuilding for another domain. Use `npm run preview` for a local check. The build includes dependency notices in `THIRD-PARTY.md` and `FONT-LICENSE.txt`. The single-file build is written to `output/Foldscape.html`.

### Limits

The model assumes flat, zero-thickness faces and one eye at the chosen position. Paper springback, binocular vision and printer scaling can reveal parts of the other picture. Make a test print before a larger run. The release was checked digitally. Physical printing and folding were not tested.

---

# 简体中文

## Foldscape

[下载 v1.0.0](https://github.com/danielyang886/Foldscape/releases/tag/v1.0.0) · [在线体验](https://danielyang886.github.io/Foldscape/) · [备用站点](https://foldscape-studio.spicylemur32768.chatgpt.site/) · [调研与设计](docs/调研与设计.md) · [发布与验证](docs/发布与验证.md)

做一张走过时会变换画面的折纸画。Foldscape 根据左右两个观察位置计算每个折面的宽度，提前校正两张图的透视。内置三组原创图稿，提供英语、简体中文和巴西葡萄牙语界面。

[![Foldscape 中文工作室](docs/工作室.png)](https://danielyang886.github.io/Foldscape/)

### 制作第一幅作品

1. 选择一组预设，或把两张静态 JPEG、PNG、WebP 图片拖到预览区。点缩略图可裁剪、缩放、旋转和镜像。单个文件最大 24 MiB、5000 万像素，最长边不超过 16384 像素。导入后最长边最多保留 4096 像素，透明区域会变成白色。
2. 按毫米输入**折好后的**宽高，设置折峰数、垂直观看距离和单侧观看角度。拖动画面旋转，点 **A** 和 **B** 查看两个校准视角。
3. 检查**打印排版**。导出 A4、A3 或 Letter 的 PDF，按 100% 实际大小单面打印。核对 50 mm 标尺。先沿上下对应标记压出折痕，再裁切。多张画面依序对齐边缘，从背面用胶带拼接。
4. 红色山折朝自己凸起，蓝色谷折向后凹入。拼缝都是谷折。沿等比定位尺的锯齿线立好作品。眼睛与画心同高，按纸上标注的距离移动。默认成品为 180 × 120 mm，垂直后退 750 mm，再向左或右平移 750 mm。

### 文件与隐私

编辑器在本地处理图片。浏览器允许存储时，自动保留一份草稿。更换设备或清理数据前，从项目标题菜单保存 `.foldscape` 文件。项目含导入的两幅图片，包括裁剪框外的区域。新草稿会覆盖旧草稿，多个标签页之间不会合并修改。

**导出**支持打印 PDF、带分辨率信息的展开 PNG、3D 视图 PNG 快照和互动 HTML 卡片。卡片内嵌裁剪后的图稿，可离线打开。分享文件前请确认愿意公开其中的图片。单文件编辑器 `Foldscape.html` 也可离线运行。浏览器对本地文件存储的支持存在差异，请另存项目文件。

### 运行与验证

使用 Node.js 24 和 npm。测试默认使用已安装的 Chrome，Firefox 和 WebKit 为可选的 Playwright 引擎。

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run portable
npm run verify:optics
npm run verify:browser
npx playwright install firefox webkit
npm run verify:browser -- firefox webkit
```

### 发布

将 `dist/` 内的文件部署到支持 HTTPS 的静态站点，入口为站点根目录下的 `index.html`。无需应用服务器、数据库或 API 密钥。换域名时请先更新 `index.html` 中的分享预览图地址，再重新构建。可用 `npm run preview` 在本地检查。构建产物内的 `THIRD-PARTY.md` 和 `FONT-LICENSE.txt` 记录第三方依赖许可。单文件版输出到 `output/Foldscape.html`。

### 使用边界

模型假设纸张无厚度、折面平直，观察者以单眼位于设定位置。纸张回弹、双眼视差和打印缩放可能让另一幅画部分显现。批量制作前请先试印。本次发布进行了数字验证，尚未实际打印和折叠。
