# TOS Tweaks

**[在线预览](https://luyifei2011.github.io/tos-tweaks/)** · [移到回收站前后对比](https://luyifei2011.github.io/tos-tweaks/#move-to-trash) · [构建和安装](#构建和安装)

按场景改善铁威马 TOS 网页桌面的用户脚本。当前版本支持简体中文文件管理器。脚本只在浏览器里调整文字和图标，不调用 NAS API，正式版不需要额外的用户脚本权限。

## 文件管理器 · 移到回收站

仅匹配文件管理器中已核实的可恢复删除提示。单选时标题显示文件名，多选时显示状态栏中的项目数，无法核对时使用「所选文件」，正文说明恢复方式，回收站图标替换红色警告图标，操作按钮改为「移到回收站」。同步更新弹窗及关闭按钮的辅助功能名称。保留原有焦点、点击事件和确认流程。永久删除、清空回收站和不认识的提示保持原样。

[打开本地 HTML 对比预览](http://127.0.0.1:5173/#move-to-trash) · [查看示例](tests/fixtures/move-to-trash.html) · [查看补丁](src/patches/move-to-trash.ts)

在线预览无需安装。首次在本地运行需要 Node.js 24。运行以下命令后打开终端给出的地址，在「移到回收站」下切换单选、多选和无法确定选区三种场景。两栏使用同一个脱敏示例，只有右栏运行补丁。预览不需要扩展或 NAS，也不会执行文件操作。

```sh
cp -n target.example.json target.json
npm ci
npm run dev
```

## GitHub Pages 部署

1. 在 GitHub 仓库的 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions**。
2. 将[部署工作流](.github/workflows/pages.yml)及项目推送到 `main`。之后每次推送到该分支都会触发构建，也可以在 **Actions → Deploy HTML previews** 手动运行。
3. 在成功的部署任务中打开站点地址。项目站点通常为 `https://<owner>.github.io/<repo>/`，在末尾加上 `#move-to-trash` 可直接定位示例。

工作流验证静态站后只上传 `dist-pages/`。页面使用相对路径，支持仓库子路径和独立域名。公开站点不提供开发脚本安装入口，不读取 NAS 地址或签名密钥。部署设置详见 [GitHub Pages 官方文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

完成上方的本地初始化后，可运行以下命令检查待发布的站点。

```sh
npm run build:pages
npm run preview:pages
```

## 构建和安装

使用 Node.js 24 和 npm。首次使用时将 [target.example.json](target.example.json) 复制为本地的 `target.json`，再将 `origin` 改为自己的 TOS 协议、主机及端口。该文件已被 Git 忽略。更换地址后重新构建。

```sh
npm ci
npm run build
```

在 Tampermonkey 中新建脚本，用 `dist/tos-tweaks.user.js` 的完整内容替换模板，保存后刷新 TOS。若已有待处理的对话框，请先处理完再刷新。停用脚本并刷新即可恢复。元数据按主机和 /tos/ 路径匹配，脚本启动时再核对完整来源，包含端口。

## 开发

运行 `npm run dev`，打开终端显示的本机地址（通常为 http://127.0.0.1:5173/）。首页并排显示原始弹窗和应用补丁的弹窗，保存源码后由 Vite 更新预览。无需安装扩展或连接 NAS。

### TOS 实机开发

在本机预览页顶部点击「安装开发版用户脚本」，在 Tampermonkey 更新 `server:TOS Tweaks`，停用重复的正式版。首次安装后在新标签页打开 TOS。此后保持开发服务器运行即可，使用 Ctrl+C 停止服务。改动开发加载器、目标地址或本机端口后需要重新安装开发版。

TOS 的 CSP 阻止页面直接加载 Vite 模块。开发版通过 Tampermonkey 的 `GM_xmlhttpRequest` 每 1.5 秒向固定的 127.0.0.1 端口检查版本，只传构建版本号，不发送文件名或 NAS 凭据。修改 src 下的代码和样式后，本地 Vite 服务按需生成签名包。加载器验证签名后撤销旧补丁、移除旧样式并重新挂载。服务离线时保留当前页面已应用的补丁并稍后重试。此模式会在 TOS 中运行本地项目代码，仅在开发可信代码时启用。

首次运行开发服务生成本地签名密钥 `.env.tos-signing.local`，已排除在 Git 之外。不要分享该文件。密钥变化后需重新安装开发脚本以更新公钥。正式版 `dist/tos-tweaks.user.js` 不含开发加载器、轮询和密钥。

### 自动生成预览

在 `tests/fixtures/<id>.html` 中放置脱敏页面，使用 `<title>` 设置场景名称（缺省用文件名）。首页自动扫描所有 HTML 示例，按文件名排序，分别加载原始页面和带 `?patched` 的页面。只有后者加载补丁。示例无需手动引入补丁脚本，也不用修改预览清单。多个状态可在示例内用 `<template data-controls>` 声明一个带辅助功能名称的 `<select>`，在文档上监听 `scenario` 事件，从 `event.detail` 获取选项值。补丁仍需在 `src/main.ts` 中注册。

### 文件管理器选区（实测记录）

当前列表视图可从弹窗的 `closest('.x-dialog-filemanage')` 限定同一个窗口。在可见文件列表中查找 `.file-list-view .virtual-list-item.selected[data-path]`，读取 `data-path` 的最后一段，与首列 `.virtualListItem_content:first-child .ellipsis` 核对。状态栏 `#fileListFooter > span` 中有「已选择的项目」计数。

列表使用虚拟滚动，DOM 中只有一行选中不代表只选了一项。仅当窗口、可见列表和选中行均唯一，状态栏确认单选且两个名称一致时，才展示文件名。多选计数以状态栏为准。存在多个可见列表、计数冲突或名称不一致时回退到「所选文件」。图标视图和右键菜单目标未实机验证。

### 验证

```sh
npx playwright install chromium
npm test
```

测试会构建独立用户脚本和静态站点，并使用 Chromium 验证场景匹配、焦点保留、开发热更新和 Pages 子路径加载。测试使用本地示例，不连接 NAS。

- [补丁注册](src/main.ts) 由[用户脚本](src/userscript.ts)和 [HTML 预览](src/preview.ts)共用。
- [弹窗监听](src/dialogs.ts) 处理初次加载、新增节点、文本更新和弹窗复用。
- [补丁目录](src/patches) 每个场景独立成文件。新增补丁时参照 [开发约定](AGENTS.md)。
