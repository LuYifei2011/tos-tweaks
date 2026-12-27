# TOS Tweaks

**[在线预览](https://luyifei2011.github.io/tos-tweaks/)** · [移到回收站前后对比](https://luyifei2011.github.io/tos-tweaks/#move-to-trash) · [构建和安装](#构建和安装)

改善铁威马 TOS 网页桌面的触摸板、键盘和窗口交互。开发基线为 **TOS 7.0.1720 简体中文**，使用 macOS 上的 Chrome 检查。脚本复用页面中的控件，不直接调用 NAS API。正式版无需额外的用户脚本权限。

## 设置

在 TOS 桌面空白处右键，选择 **用户设置 → TOS Tweaks**。入口在左侧的「显示」下方。设置面板沿用 TOS 的主题色，切换补丁后立即生效，无需点「应用」。

- 按分类逐个切换补丁。「全部开启」和「全部关闭」仅影响当前分类，底部的「全部恢复默认」会重置所有分类。
- 在「搜索所有补丁」中查找名称、说明、快捷键或补丁 ID。搜索跨越所有分类，搜索期间隐藏批量操作。悬停在补丁说明上可查看开发时的 TOS 版本。
- 偏好保存在当前浏览器的站点存储中。同协议、主机和端口的标签页自动同步，同一浏览器配置内的不同 TOS 账号也会共用。清除站点数据会恢复默认。无法保存时，面板会提示更改仅在当前页面生效。
- 在本地预览的「用户设置」中可以试用开关、搜索和明暗主题。这里的更改只作用于该示例，刷新即重置。

## 功能与验证范围

| 场景 | 用法 |
| --- | --- |
| [所有应用](tests/fixtures/app-launcher-swipe.html) | 在应用网格内双指横滑翻页。打开后直接搜索，唯一匹配时按回车启动。左右键翻页，上下键进入网格，方向键选择，Esc 关闭。 |
| [窗口](tests/fixtures/window-snap.html) | 把标题栏拖到左右边缘分屏，再次拖动退出。至少有两个可见窗口时，用程序坞右侧的概览按钮或 Option 加反引号切换窗口。 |
| [文件管理](tests/fixtures/file-navigation-swipe.html) | 双指横滑后退或前进。⌘↑ 进入上级目录，⌘↓ 打开单选文件夹。右键单个文件或文件夹，在「复制」下方选择「复制路径」。 |
| [Mac 文件操作快捷键](tests/fixtures/mac-file-shortcuts.html) | 选中文件或文件夹后，按 ⌘⌫（Command + Delete）调用 TOS 的「删除」，按 ⌘I 查看属性。菜单同时标出新旧按键。原有 fn + Delete 和 Alt + I 仍可用。 |
| [文件显示](tests/fixtures/file-size-format.html) | 精简大小列和状态栏的小数零，统一状态栏标点与间距，提亮深色侧栏分组标题。 |
| [移到回收站](tests/fixtures/move-to-trash.html) | 可恢复的删除提示显示文件名或项目数，说明恢复方法，使用回收站图标和具体的操作名称。 |
| [其他确认框](tests/fixtures/permanent-delete.html) | 永久删除、清空回收站、恢复、替换、重新启动、关机、退出登录共用一个可切换场景的 HTML 示例。只匹配列出的完整文案、窗口范围和按钮组合。 |
| 易用性 | 突出程序坞和文件工具栏的键盘焦点，按系统偏好缩短窗口动画，合并同时存在的[重复成功提示](tests/fixtures/success-messages.html)。 |

**实机检查**覆盖启动器横滑、键盘、搜索与回车、分屏、窗口概览、目录前进后退、右键复制路径、JPEG 和 PNG 空格预览、⌘↑ / ⌘↓、状态栏、侧栏和可恢复删除提示。实机滚动验证使用浏览器模拟输入。横滑会避开可横向滚动的表格，识别反向运动和惯性衰减后重新加速的手势。保留 TOS 自带的纵向翻页、程序坞最小化、分栏视图、长文件名悬停提示和 Option＋左右键导航。

**使用限制**

- Mac 文件操作快捷键仅在前台文件管理器的普通列表生效。选区数量、完整路径和菜单命令必须同时吻合。输入、重命名、回收站、弹窗及选中项未全部渲染时跳过。⌘I 和 ⌘⌫ 均已实机验证，后者覆盖单选和多选。是否放入回收站取决于 TOS，补丁不会自动确认。

- 列表中单选匹配的 JPEG 或 PNG 时，空格复用 TOS 双击打开方式。重命名只在普通文件的名称被全选时调整选区。实测 TOS 7.0.1720 的 F2 已保留测试文本文件的扩展名，补丁不会重复调整。全名被选中时的兼容逻辑仅用模拟示例验证。浏览器可能占用 ⌘⇧N，页面收到时只展开新建菜单。
- 仅在右键目标、选区及路径一致时提供「复制路径」，点击时再次核对后才写入剪贴板。提示使用 TOS 自带的消息样式，已有消息时显示在下方。HTTP 页面使用浏览器的复制命令，受浏览器权限限制。
- 实机核对了重新启动、关机、退出登录、清空回收站和永久删除的确认框，均只检查提示并取消。补丁保留原焦点、按钮和事件，不会自动确认。连续两次右键复制时，重复的成功提示只显示一条，含操作的消息、警告和错误保留原样。
- 实测个人回收站直接恢复文件，上传、复制、移动和恢复遇到同名文件时自动改名，重命名冲突时只提示名称已存在。恢复和替换补丁仅匹配已有的双按钮确认框，仍标为「仅模拟验证」，不会额外弹窗或改变冲突处理方式。

## 本地预览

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

运行 `npm run dev`，打开终端显示的本机地址（通常为 http://127.0.0.1:5173/）。首页按类别列出补丁，并排显示原始界面和应用补丁的界面，保存源码后由 Vite 更新预览。无需安装扩展或连接 NAS。

### TOS 实机开发

在本机预览页顶部点击「安装开发版用户脚本」，在 Tampermonkey 更新 `server:TOS Tweaks`，停用重复的正式版。首次安装后在新标签页打开 TOS。此后保持开发服务器运行即可，使用 Ctrl+C 停止服务。改动开发加载器、目标地址或本机端口后需要重新安装开发版。

TOS 的 CSP 阻止页面直接加载 Vite 模块。开发版通过 Tampermonkey 的 `GM_xmlhttpRequest` 每 1.5 秒向固定的 127.0.0.1 端口检查版本，只传构建版本号，不发送文件名或 NAS 凭据。修改 src 下的代码和样式后，本地 Vite 服务按需生成签名包。加载器验证签名后撤销旧补丁、移除旧样式并重新挂载。服务离线时保留当前页面已应用的补丁并稍后重试。此模式会在 TOS 中运行本地项目代码，仅在开发可信代码时启用。

首次运行开发服务生成本地签名密钥 `.env.tos-signing.local`，已排除在 Git 之外。不要分享该文件。密钥变化后需重新安装开发脚本以更新公钥。正式版 `dist/tos-tweaks.user.js` 不含开发加载器、轮询和密钥。

### 补丁元数据与版本记录

[注册表](src/main.ts)供实际脚本和 HTML 预览共同使用。每个模块遵循 [PatchMetadata](src/patch.ts)，提供稳定的 `id`、`title`、`description`、`category` 和开发时的 `developedOn`。注册表补齐 `defaultEnabled`（默认开启）。`preview` 可指向共享示例，`fixtureOnly` 标明仅在模拟页面验证的规则。

开发加载器每次挂载时从资源面板中读取「TOS 版本」，在浏览器控制台记录版本号。未能在 15 秒内识别时报告未知。版本仅用于本机排查，不发送给开发服务器。升级 TOS 后，新增补丁记录新的开发版本，保留已有补丁的历史基线。

支持通过 `start({ 'window-snap': false })` 按 ID 覆盖默认开关，调用返回的清理函数后可重新挂载。[设置面板](src/settings/index.ts)直接读取注册表，按 ID 存储与默认值不同的布尔选项。切换补丁时只更新受影响的模块。弹窗补丁共用同一套监听器，其他模块用 `start()` 注册交互并返回清理函数。

### 自动生成预览

把脱敏示例放在 `tests/fixtures/<id>.html`，用 `<title>` 命名示例。首页按注册表分类，自动扫描 HTML，分别加载原始页面与带 `?patched` 的页面。只有后者启动补丁。每个补丁都有自己的 `#<id>` 锚点。共享示例的「试用此补丁」链接会跳到对应示例。

多状态示例可在 `<template data-controls>` 中声明带辅助功能名称的 `<select>`，在文档上监听 `scenario` 事件，从 `event.detail` 获取选项值。选项值使用补丁 ID 时，点击试用链接会自动切到对应状态。

### 文件管理器选区（实测记录）

当前列表视图可从弹窗的 `closest('.x-dialog-filemanage')` 限定同一个窗口。在可见文件列表中查找 `.file-list-view .virtual-list-item.selected[data-path]`，读取 `data-path` 的最后一段，与首列 `.virtualListItem_content:first-child .ellipsis` 核对。状态栏 `#fileListFooter > span` 中有「已选择的项目」计数。

列表使用虚拟滚动，DOM 中只有一行选中不代表只选了一项。仅当窗口、可见列表和选中行均唯一，状态栏确认单选且两个名称一致时，才展示文件名。多选计数以状态栏为准。若移到回收站或永久删除的原文包含数量，只有该数量与状态栏一致时才改写，否则保留原弹窗。存在多个可见列表、计数冲突或名称不一致时回退到「所选文件」。图标视图和右键菜单目标未实机验证。

### 验证

```sh
npx playwright install chromium
npm test
```

测试会构建独立用户脚本和静态站点，并使用 Chromium 验证场景匹配、焦点保留、开发热更新和 Pages 子路径加载。测试使用本地示例，不连接 NAS。

- [补丁注册](src/main.ts) 由[用户脚本](src/userscript.ts)和 [HTML 预览](src/preview.ts)共用。
- [弹窗监听](src/dialogs.ts) 处理初次加载、新增节点、文本更新和弹窗复用。
- [补丁目录](src/patches) 每个场景独立成文件。新增补丁时参照 [开发约定](AGENTS.md)。
