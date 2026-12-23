# Interview Notes 站点

在仓库根目录使用 Node.js 24 和 `npm ci` 安装依赖。运行 `npm run dev` 开发主题，修改原始笔记后重新启动。运行 `npm run build` 和 `npm run preview` 验收静态站点。访问终端打印的完整地址，包含仓库名前缀。

## 内容约定

- 讲解路径为 `.agents/docs/分类/编号-专题/编号-文章.md`。同一专题内编号唯一，按编号排序。
- 题库在 `.agents/questions/分类/编号-专题/` 下按优先级分为 `P0.md` 和 `P1.md`。仅含一级标题的文件不会出现在网站中。切换讲解和题库时进入对应专题目录。
- 一级标题写文章名，网站根据题库文件名显示优先级。每道题以 `#### 问题？` 开头，答案依次写核心要点引用、有序问答和指向具体讲解的 Markdown 相对链接。网站自动折叠答案。
- 图片使用同级 `images/` 目录。生成器保留原稿，在 `site/content/` 生成页面、目录和搜索索引。这个目录会在每次生成时重建，请勿手工编辑。

## 发布

在 GitHub 仓库的 Settings → Pages 中将 Source 设为 GitHub Actions。`main` 分支收到推送后会构建并发布，也可在 Actions 中手动运行。线上路径和 GitHub 图标链接使用 `GITHUB_REPOSITORY`，本地默认值在 `site/.vitepress/config.mjs`。
