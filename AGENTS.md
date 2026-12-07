# 项目协作指南

## 长期目标

这是 cevalokas 的个人技术写作站，目前部署在 https://cevalokas.github.io/ 。长期目标是：**恢复并持续写作，打造个人品牌，扩大技术影响力**。个人身份和内容不依附于 GitHub；未来可能更换域名、框架和托管平台。

后续决策优先服务于写作便利、内容质量、阅读体验、内容发现与传播，以及清晰可信的个人介绍。保留作者的表达与技术积累，避免为升级而增加维护负担。

## 设计方向

以 [Gwern](https://gwern.net/) 的阅读与长期积累理念为参考：克制的灰阶视觉、清晰的文字层级、主题导航、代表作入口，以及可持续修订、互相引用的文章。适配中文长文和手机阅读，不照搬英文排版与复杂交互。

- 首页：简短介绍、精选阅读入口、主题、最近文章；GitHub 是可选外链。
- 文章：摘要、真实的首发 / 更新日期、目录、正文、参考资料与相关阅读。逐步把有价值的笔记整理成专题。
- 核心阅读和导航不依赖 JavaScript；搜索、主题切换和数学排版是增强功能。
- 优先完成基本阅读与写作流程。旁注、链接预览、自动反向链接等按实际需要逐步加入。

## 当前架构

- Jekyll + Liquid + Markdown 静态站点，无独立后端、数据库或 Node.js 构建依赖。
- `Gemfile.lock` 锁定 Jekyll 3.8.5、Bundler 1.16.1。已用隔离的 Ruby 2.7 容器验证构建；这是旧依赖的兼容环境，依赖现代化仍待单独处理。
- `_config.yml`：站点身份、域名、子目录、导航、分页和插件；文章 permalink 保持 `/:year/:month/:title/`。
- `_posts/` 与 `images/`：文章和素材；`_data/featured.yml` 与 `_data/topics.yml`：精选文章和首页主题。
- `_layouts/` 与 `_includes/`：公共外壳、文章、普通页面及组件。部分旧主题组件仍保留，但已不在主渲染链路中。
- `css/notebook.css` 与 `js/notebook.js`：当前样式与原生 JavaScript；旧 `css/main.css`、`css/post.css`、jQuery / highlight.js 已不被主模板加载。
- `index.html`、`archive.html`、`tags.html`、`about.md`、`search.html`、`404.html`：页面；`search.json` 是构建生成的全文搜索索引；`feed.xml` 是 RSS。
- `scripts/build.rb`：与平台无关的构建入口；`scripts/check_site.py`：构建产物检查。
- `tools/`、`Rakefile`：历史导入和管理工具，不是标准发布流程。

## 可迁移发布约定

内容文件 → Jekyll 构建 → `_site/` 静态产物 → 任意支持静态文件的托管平台。

- 构建与上传分离；不要把平台 SDK、账户、远程构建服务或专属函数引入核心阅读流程。
- 生产域名和部署子目录集中配置，通过 `SITE_URL` / `SITE_BASEURL` 覆盖；模板链接使用 `relative_url` / `absolute_url`，不硬编码 GitHub Pages 域名。
- 部署只上传 `_site/`，不上传源仓库。AGENTS、README、脚本和依赖缓存必须排除在站点产物之外。
- 保留旧文章路径。迁移域名时制定旧域名重定向计划，并检查 canonical、RSS、sitemap、图片和搜索索引。
- 当前 GitHub Pages 的线上发布分支和设置尚未核实；本地构建通过不代表已发布。

## 内容与修改约定

- 默认用中文沟通，按任务做小步、可验证的修改。
- 新文章用 `_posts/YYYY-MM-DD-slug.md`，包含 `layout: post`、`title`、`date`、`tags`。推荐写 `description`；实质修订才填写 `updated`。
- 新图片放在 `images/<文章 slug>/`，文章引用 `/images/...`；模板会补充部署子目录。使用正斜杠，避免本机路径。
- 修改旧文日期、文件名、slug 或 permalink 前检查 URL 影响；不做无关的批量规范化。
- 尊重旧文发布状态；不要批量重命名或发布 `__` 前缀文件。
- 保留引用、适用条件和可复现步骤；不编造作者经历、项目成果、实验数据或技术结论。
- 运行 `tools/` 前检查路径和副作用：部分脚本原地改写 Markdown，`move_trashs.py` 会删除超链接。
- 不提交构建产物或凭据。依赖升级与内容、视觉改动分开说明。

## 验证

环境准备、写作和发布方法见 README。常用命令：

```sh
bundle install
bundle exec ruby scripts/build.rb
python scripts/check_site.py
bundle exec jekyll serve
```

- 模板或构建变更：检查根路径构建；涉及发布可移植性时，再以另一域名和 `/blog` 子目录构建并检查。
- 页面变更：预览首页、文章、归档、主题、搜索及移动端，检查公式、代码和图片。浏览器不可用时明确验证限制。
- 纯说明修改检查差异即可。完成时说明改动、验证和仍待处理的问题。
