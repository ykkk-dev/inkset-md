# 墨排 · 公众号排版工作台

在左侧写 Markdown，在右侧看文章的微信排版。点击「复制到公众号」，在公众号后台的正文编辑区粘贴即可。手机上用「编辑」和「预览」切换视图。

[打开墨排 Inkset](https://inkset-md.vercel.app/)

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
- 围栏代码支持 JavaScript、TypeScript、JSON、Shell、CSS、HTML、Python、Go、Java、SQL、YAML 和 Markdown（可用 py、yml、md 等简写）。其他语言会保留原始缩进。
- 正文里的外部链接（http、https 及 // 开头的地址）会去掉跳转，改为上标序号如 [1]，并在文末「参考链接」中列出完整地址；相同地址共用一个序号。文内锚点和邮件链接保持原样。
- 单独成段的图片会把 alt 文本作为图注显示在图片下方，如 `![清晨的路口](photo.jpg)`；行内图片和没有 alt 的图片不加图注。图片使用 Markdown 中的地址。发布前请在公众号后台预览图片、链接和表格，必要时将图片重新上传至公众号素材库。
- 任务列表写作 `- [ ] 待办` 或 `- [x] 已完成`，预览和复制结果中显示为 ☐ / ☑，并自动隐藏该项的列表符号。
- 表格外层带横向滚动容器，正文偶数行有浅色斑马纹；五列及以上的宽表按内容撑开、表头不换行，手机上可左右滑动查看。
- 滚动左侧编辑器时，右侧预览按相同比例跟随滚动，长文对照修改更方便；单独滚动预览不会反过来带动编辑器。
- 当前文稿、配色和暗色模式会保存在本浏览器的 localStorage。输入停顿约 0.4 秒后写入，切换标签页或关闭页面时会立即补存；长文输入时预览会稍后跟上，编辑器保持流畅。清理站点数据会删除草稿；需要长期留存的原稿请另存一份。

## 检查与构建

```sh
bun test
bun run typecheck
bun run build
```

静态站点输出到 `out/`，使用站点根路径。
