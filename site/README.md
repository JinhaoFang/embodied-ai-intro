# 具身智能入门读本

## 直接阅读

首页从[新版第一章](../docs/chapters/pilot/ch01.md)开始，20 章保留最初的 `chapters/pilot/chNN/index.html` 路径。手册按问题选读的入口是 `roadmap/index.html`，技术路线是 `knowledge-map/index.html#同一个任务可以怎么做`。展开首页的原版目录可回查 15 章和三份附录。两版的页码、链接和阅读标记各自独立。

双击版整目录拷贝后，打开根目录的 `index.html`。首页、章节、公式、站内搜索、视频和交互均可断网使用。可在新版第 1 章切换相机与拖动录像，也可在原版第 12 章对照推积木的几个时刻。浏览器无法播放录像时可看截帧。

点“实验记录”进入脚本和数据清单。点击脚本或表格链接可另存文件，整套实验的原始目录结构也保留在读本旁的 `experiments/` 下。运行 Python、重做仿真或访问外部论文与项目仍需有关环境和资源。标记与阅读位置依赖浏览器的本地存储，隐私设置可能限制跨文件保留进度。

## 新版全书的检查

先按下节构建。预览运行时可用 `node site/check.mjs --only pilot,knowledge-map,roadmap`，默认一次检查一个页面，资源充足可指定 `--lanes 2`。对双击目录运行 `node site/test/pilot.cjs build/offline`，测试会断网进入学习路线，核对三处跳读、相机画面、九种任务与身体的组合、横向和纵向拖动、键盘、录像、绕罐和技术路线跳转，以及关闭脚本后的图文入口。`node site/test/edition.cjs build/offline` 在三种宽度逐章翻页，检查 23 处图文、VLM 与 VLA 的介绍、操作结果和复原，再关掉脚本走一遍。两项检查需要 Playwright，环境变量 `CHROME` 可指定已有浏览器。默认不使用硬件加速。

## 在仓库根目录构建

使用 Node.js 22 与 `site/package-lock.json` 对应的依赖。两种构建输出相互独立，每次构建会重新生成对应目录。

```bash
node site/build.mjs --offline
node site/build.mjs --serve
```

第一条命令生成 `build/offline/`，读者无须运行服务器。第二条命令构建 `build/site/` 并启动本地预览，默认地址为 `http://localhost:8000/`。单独运行 `node site/build.mjs` 可只生成用于 HTTP 的站点，预览正在自动重建时不要重复执行。

双击版会显式链接各页的 `index.html`。搜索索引、录像及下载文件的副本按需通过本地脚本装入，避免直接读取本地文件时的浏览器限制。复制读本时应保留完整目录，无需放宽浏览器的安全设置。离线附件取自正文和实验索引引用的公开文件，额外入口与文件范围在 `lib/offline.mjs`。

## 复查

普通模型和网页检查分别运行 `npm --prefix site test` 和 `node site/check.mjs`，后者需要预览已启动。双击版另有真实浏览器检查，使用已有的 Node.js Playwright 和 Chromium，浏览器路径可由 `CHROME` 指定。如果 Playwright 装在仓库外，可将 `NODE_PATH` 指向包含它的 `node_modules`。

```bash
node site/check-offline.mjs
node site/check-offline.mjs build/offline --http http://localhost:8000/
```

第一条命令断网打开双击版所有页面，检查站内链接、章节跳转、继续阅读、搜索与录像，并把另存的脚本、表格和 URDF 与包内原件逐字节核对。第二条命令还会检查本机 HTTP 预览的导航、搜索和录像。可将 `build/offline` 换成拷贝后的读本目录来检查实际交付版本。
