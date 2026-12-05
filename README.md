# 墨排 · 公众号排版工作台

在左侧写 Markdown，在右侧看文章的微信排版。点击「复制到公众号」，在公众号后台的正文编辑区粘贴即可。手机上用「编辑」和「预览」切换视图。

[打开在线编辑器](https://ykkk-dev.github.io/md-wechat/)

![桌面端 Markdown 编辑与公众号文章实时预览](docs/desktop.png)

<details>
<summary>查看手机预览</summary>

<img src="docs/mobile.png" width="320" alt="手机端公众号文章预览">

</details>

## 本地运行

安装 Bun 和 Node.js 24 后，在项目目录执行以下命令。

```sh
bun install --frozen-lockfile
bun run dev
```

打开 <http://localhost:3000>。项目使用 Next.js App Router、React 和 TypeScript。Markdown 由 markdown-it 解析，highlight.js 按需注册语言。转换、主题设置和草稿保存都在浏览器中完成。

## 使用细节

- 「松石」「朱砂」「靛青」提供三套配色，「自定义」可选择自己的主题色。桌面端可切换到手机阅读宽度。
- 复制内容同时包含带行内样式的 HTML 和纯文本。若浏览器限制剪贴板，可以选中预览正文手动复制。
- 围栏代码支持 JavaScript、TypeScript、JSON、Shell、CSS 和 HTML。其他语言会保留原始缩进。
- 图片使用 Markdown 中的地址。发布前请在公众号后台预览图片、链接和表格，必要时将图片重新上传至公众号素材库。
- 当前文稿、配色和暗色模式会保存在本浏览器的 localStorage。清理站点数据会删除草稿；需要长期留存的原稿请另存一份。

## 检查与构建

```sh
bun test
bun run typecheck
bun run build
```

静态站点输出到 `out/`。本地构建默认部署在根路径；部署至项目子路径时可设置 `PAGES_BASE_PATH=/md-wechat`。

## GitHub Pages

本仓库已通过 gh-pages 分支启用 GitHub Pages。新仓库复用时，可在 Settings → Pages → Build and deployment 中选择 **GitHub Actions** 作为发布来源。推送到 main 会执行测试、类型检查、构建及部署；拉取请求仅执行检查。

提交历史按照 2026 年 9 月至 12 月的开发计划回溯整理，日期用于呈现各阶段的实现顺序。
