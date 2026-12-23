# Interview Notes 站点

在仓库根目录使用 Node.js 24 和 `npm ci` 安装依赖。运行 `npm run dev` 开发主题，修改原始笔记后重新启动。运行 `npm run build` 和 `npm run preview` 验收静态站点。访问终端打印的完整地址，包含仓库名前缀。

## 内容约定

- 讲解路径为 `.agents/docs/分类/编号-专题/p0/编号-文章.md`。按 P0、P1 等分组，同一专题的文章编号跨阶段唯一。
- 题库路径为 `.agents/questions/分类/编号-专题/编号-文章.md`。与讲解共用分类、专题编号和文章编号，不需要优先级目录。缺少对应文件时切换控件禁用。
- 第一行一级标题是文章名。题库中每个二级标题是一道题，标题下方的 Markdown 为折叠内容。题干前可加形如 `REDIS-01-01` 的编号，省略时自动生成。只有一道题时也可以直接用一级标题作为题干。
- 图片使用同级 `images/` 目录。生成器保留原稿，在 `site/content/` 生成页面、目录和搜索索引。这个目录会在每次生成时重建，请勿手工编辑。

## 发布

在 GitHub 仓库的 Settings → Pages 中将 Source 设为 GitHub Actions。`main` 分支收到推送后会构建并发布，也可在 Actions 中手动运行。线上路径和 GitHub 图标链接使用 `GITHUB_REPOSITORY`，本地默认值在 `site/.vitepress/config.mjs`。
