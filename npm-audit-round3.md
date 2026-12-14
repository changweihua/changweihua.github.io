# npm 瘦身第三轮 · 依赖清理与 markmap 渲染排查

> 2026-12-03 · 基线为会话开始时的工作区状态（含未提交的版本号调整）
> 原则：**先审计真实引用，再动刀**；间接依赖、peer 依赖、演示代码里的 import 一律保留。
> 本轮所有改动均未提交，未跑全量构建（约 38 分钟），由 CI 兜底验证。

---

## 1. 结果总览

| 指标 | 会话开始 | 现在 | 变化 |
|---|---:|---:|---:|
| 直接依赖（dependencies + devDependencies） | 157 | 130 | **-27** |
| lock 包数 | 2969 | 2750 | **-219**（零新增、零版本变动） |
| 已改文件 | — | 8 个 | package.json / package-lock.json / vite.config.ts / .vitepress/config.ts / .vitepress/src/markdown.ts / .vitepress/theme/index.ts / Markmap.vue / 删除 node-modules-inspector.config.ts |

分五步完成：

1. 第三轮瘦身：删 18 个死依赖，直接依赖 157 → 139，lock 2969 → 2885
2. 移除 `@vitejs/devtools`：直接依赖 139 → 138，lock 2885 → 2866
3. 清 markmap 弃用告警：删 2 个旧插件，直接依赖 138 → 136；恢复严格 lock 解析后为 2882（legacy 解析会误删 `eslint` / `vitest`，见 §6）
4. 移除 `node-modules-inspector`：直接依赖 136 → 135，lock 2882 → 2843（-39，零新增、零版本变动）
5. 执行 S1 死依赖清理：删 5 个包，直接依赖 135 → 130，lock 2843 → 2750（-93，零新增、零版本变动，见 §2.5 和 §11）

---

## 2. 删除清单

### 2.1 未使用依赖（18 个）

**dependencies（6 个）**

- `@tombcato/smart-ticker`
- `@zumer/snapdom`
- `vitepress-plugin-image-preview`
- `vitepress-plugin-sponsor`
- `vue3-signature`
- `vue3-simple-icons`

**devDependencies（12 个）**

- `@commitlint/cz-commitlint`
- `@vitest/coverage-v8`
- `oxc-minify`
- `oxc-parser`
- `simple-git`
- `svgo`
- `ts-morph`
- `vite-plugin-checker`
- `vite-plugin-compression2`
- `vitepress-demo-plugin`
- `vitepress-i18n`
- `vitepress-plugin-setfrontmatter`

顺手清掉 `vite.config.ts` → `optimizeDeps.include` 里的 `random`（早前已卸载但残留）和 `@tombcato/smart-ticker/vue`（只剩预构建缓存里的幽灵引用）。

### 2.2 devtools（1 个）

删 `@vitejs/devtools` + `vite.config.ts` 末尾的 `devtools: { enabled: true }` 配置块。**必须两个一起删**，只删一个会让每次 dev/build 报 "Failed to load Vite DevTools"。

### 2.3 markmap 旧插件（2 个）

删 `@vitepress-plugin/markmap`、`vitepress-markmap-preview`。`markmap-common` / `markmap-lib` / `markmap-toolbar` / `markmap-view` / `markmap-html-parser` 在 lock 中全部清空。

### 2.4 依赖分析工具（1 个）

删 `node-modules-inspector` 及其 `nmi` script、`node-modules-inspector.config.ts`。**理由**：全仓唯一的实际入口就是手动 `npm run nmi`，CI、构建、文档均未引用；它并不是构建/运行时依赖。

lock 连带清掉 39 个包，包括 `@devframes/agentic` / `@devframes/service-open` / `devframe`、`@modelcontextprotocol/*`、`node-modules-tools`、`publint`、`unstorage`、`valibot`、`fast-npm-meta`、`h3`（嵌套）等。项目未直接使用其中任何一个。

### 2.5 剩余死依赖 S1（5 个）

按 §11 的分级清单执行，删除 `commitizen`、`archiver`、`sitemap`、`vue-qrcode-scanner`、`@types/markdown-it`。lock 释放 93 个包（2843 → 2750），零新增、零版本变动；`eslint` / `vitest` / `cz-customizable` / `jszip` 均保留。

同时清理 `package.json` 中随 commitizen 一起失效的 `config.commitizen` 配置键，保留 `config.cz-customizable`（`npm run commit` 仍走 `cz-customizable`）。

注意：`@types/markdown-it` 虽从 manifest 移除，但 VitePress 把它列为运行依赖，因此 lock 中仍有该包，这是预期行为。

---

## 3. 明确没碰的坑

| 包 / 配置 | 为什么保留 |
|---|---|
| `@iconify-json/solar` | 组件里真用了 `solar:tag-bold` / `icon-solar-*` |
| `@vitejs/devtools`（调查阶段） | `vite.config.ts` 曾开启 `devtools.enabled`，Vite 8 要求独立安装；后来按方案整体移除 |
| 各 `@types/*` | 对应真实 TS 导入 |
| `svgo` / `prettier` | 虽删了直接声明，仍是 `@svgfmt/core` 的传递依赖 |
| `@devframes/agentic` / `@devframes/service-open` | 调查阶段确认来源是 `node-modules-inspector`，不是 devtools；现已随 inspector 一起移除 |
| `@vue/devtools-*` | Vue 自带，与 Vite DevTools 无关 |

---

## 4. devtools peer 冲突调查

**冲突**：`vite@8.4.1` 把 `@vitejs/devtools` 列为 optional peer，范围 `^0.7.1 || ^0.8.0`；项目装的是 `0.9.1`，超范围。两者都是各自最新，中间没有 0.9.0，升级 Vite 也解决不了。

**实测**：0.9.1 完整导出了 Vite 调用的全部 API（`isDevToolsEnabled`、`normalizeDevToolsConfig`、`DevToolsIntegration`、`runDevTools`），签名对得上。`serve` 返回 4 个插件、`build` 返回 2 个；最小 Vite 工程跑 dev server 和 build 都成功，build 170ms。功能层面没坏，peer 区间大概率是元数据没跟上。

**真实影响**只在安装阶段：不带 `--legacy-peer-deps` 的 `npm install` / `npm uninstall` 会 ERESOLVE 失败。移除后，`npm install --package-lock-only --dry-run`（不带 legacy）已直接通过，CI 的 `npm ci --legacy-peer-deps` 可以保留但不再必需。这套依赖约占 15 MB。

---

## 5. install-scripts 加速

`npm 12` 的告警：`ssh2@1.17.0`、`cpu-features@0.0.10` 的安装脚本未被 allowScripts 覆盖。两者只是可选的 SSH 加密加速，代码有 try/catch 回退，不影响功能。

处理：在 `package.json` → `allowScripts` 加 `ssh2@1.17.0: true`、`cpu-features@0.0.10: true`，`npm install-scripts ls` 显示 "No packages with unreviewed install scripts"。

**本地编译失败**：`npm rebuild ssh2 cpu-features` 报 `Unable to detect compiler type`——这台 Windows 没有可用 C++ 工具链；沙箱还拦了 node-gyp 链路里的 `reg.exe`。运行时实测 `ssh2` 可正常 `require()`（走 JS 回退），`cpu-features` 与 `sshcrypto.node` 均不存在。**真正生效在 CI**：`ubuntu-latest` 自带 gcc/g++，`npm ci` 会编出原生模块。

---

## 6. 重要坑：不要用 legacy 参数重建 lock

中途用 `--legacy-peer-deps` 重建 lock，会把 `eslint` 和 `vitest` 这两个 peer 依赖从 lock 里剔掉，导致 `npm test` 和 lint-staged 失效。已恢复严格解析版 lock（`eslint` / `vitest` 都在）。**后续一律不要用 legacy 参数重建 lock。** 移除 inspector 时同样使用严格解析，lock 2843 包、零新增、零版本变动。

---

## 7. markmap 弃用告警与 `:::markmap` 升级

**告警来源**：`markmap-common@0.18.9` 是 markmap 0.18 系列的 peer，被 `@vitepress-plugin/markmap@1.3.1` 和 `vitepress-markmap-preview@0.2.1` 拖进来。后者已是最新版，没有 v1 版本。

**判定**：项目只有 `zh-CN/me.2025.md:19`、`zh-CN/me.2026.md:169` 两处 ```markmap 围栏，走自研 v1 渲染器；旧插件只认 `:::markmap` 容器语法，全文未使用。全仓扫描 `:::markmap`（含带空格变体）为 0 处，两处围栏内也没有旧插件的 `---` YAML 配置块。

**删除的引用点**：

- `.vitepress/src/markdown.ts`：import 与 `vitepressMarkmapPreview(md, ...)` 调用
- `.vitepress/config.ts`：import、`markmapPlugin()` 注册、`vendor-markmap` chunk 规则（改为只匹配 `@markmap/`）
- `.vitepress/theme/index.ts`：`initComponent` import/调用与 `vitepress-markmap-preview/dist/index.css`

**`:::markmap` 若要升级**：把容器换成围栏，并删掉块内 `---` YAML；不要装回旧插件。当前仓库迁移量为零，无需改任何 `.md`。

---

## 8. markmap 不显示的根因与修复

**根因**（历史遗留 bug，与删旧插件无关）：`.vitepress/theme/components/Markmap.vue` 模板用 `<div ref="containerRef">`，但 `@markmap/view` v1 的 `Markmap.create(target, root)` 要求 `target` 是 `SVGSVGElement`——`SvgDomBackend` 直接向 target 追加 SVG 命名空间的 `<style>` 和 `<g>`。画进 div 的 `<g>` 没有 `<svg>` 祖先，浏览器里 `getBoundingClientRect()` 为 0×0，所以什么都不显示。

**实测**：最小 Vite 页面 + Edge 浏览器，div 目标 `<g>` 为 0×0，svg 目标为 555×88；修复后挂载真实组件跑 2025 年内容，`<g>` 为 823×220，节点文字全部可见。

**修复**（`Markmap.vue`）：

- 模板 `<div>` → `<svg>`，ref 类型 `HTMLElement` → `SVGSVGElement`
- v1 没有 `setData`，更新路径改为 `mm.setTree(root)`
- scoped 样式加 `display:block`，并把 `--mm-text` / `--mm-bg` / `--mm-link` 映射到 VitePress 主题变量（暗色模式文字实测跟随 `--vp-c-text-1`）

`me.2026.md` 走同一组件，一并修好。

---

## 9. 其他组件的宿主元素排查

扫了 140 个 Vue 文件、33 个 `useTemplateRef<T>()`，逐个比对声明类型与模板实际标签，全部一致。**同类问题只有 Markmap.vue 一处。**

| 组件 | 调用 | 宿主要求 | 结论 |
|---|---|---|---|
| `MarkdownEChart.vue` | `echarts.init(div, theme, { renderer: 'svg' })` | 普通 DOM 容器，SVG renderer 在内部生成 `<svg>` | 正确 |
| `useECharts.ts` | `echarts.init(containerRef.value, …)` | `HTMLDivElement` | 正确，当前无调用方 |
| `LiziBackground.vue` | `new THREE.WebGLRenderer({ canvas: canvasRef.value })` | `<canvas>` | 模板就是 `<canvas ref="canvasRef">` |
| `ColorfulName.vue` / `MouseFollower.vue` / `SnakeTimeline.vue` | `getContext('2d')` | `<canvas>` | ref 类型与模板一致 |
| `HeroImage.vue` / `HeroImage2.vue` / `DancingLogo.vue` | SVG ref、`createElementNS` | 操作都在 `<svg>` 内 | 正确 |
| Mermaid | `vitepress-plugin-mermaid` 托管 | 插件管 DOM | 无自定义宿主 |
| `@visactor/vchart` | 只出现在注释掉的 `useVChart.ts` | — | 不生效 |

---

## 10. 验证与后续

**已验证**

- `vite.config.ts` 与 `.vitepress/config.ts` 用 tsx 加载成功
- 351 个源文件的裸模块导入对比改动前 lock，无新增未解析项
- 严格模式 `npm install --package-lock-only --dry-run` 无 deprecated、无 ERESOLVE
- `git diff --check` 干净
- markmap 组件在浏览器中实测可见，暗色主题变量跟随生效

**未做**

- 没跑全量构建（约 38 分钟），交给 CI
- 本地 `node_modules` 里的旧包要等下一次 `npm ci` 才物理消失
- 本地原生加速模块缺失，不影响部署功能

---

## 11. 剩余依赖复核：死依赖分级（S1 已执行）

对当时 135 个直接依赖重新扫描（排除 `npm-update-report.json`、`vitepre.txt`、`.workbuddy/` 等报告/备份文件），按「确认度 + 删除收益」分级。**S1 已按本节清单执行完毕，实际释放 93 个 lock 包；S2 / S3 仍保留不动。**

### S1 · 高严重度：确认无真实引用，已删除（实际 -93 lock 包）

| 排序 | 包 | 判定依据 | 单删可释放 lock | 风险 |
|---:|---|---|---:|---|
| 1 | `commitizen` | 零引用；`npm run commit` 实际调 `cz-customizable`，husky 用 `commitlint`；`config.commitizen` 只是 cz-customizable 的配置键 | **-68** | 仅当有人手动跑 `git cz` 时才会用到，项目脚本未用 |
| 2 | `archiver` | 零引用；只在 `zh-CN/blog/2026-01/Rspack.md` 的静态代码块里出现，无 `:::demo` 容器；`scripts/createZip.ts` 用的是 `jszip` | **-22** | 低 |
| 3 | `sitemap` | 零 import；VitePress 2 alpha 已内置 sitemap 实现（dist 内含 sitemap@9 代码），`.vitepress/config.ts` 的 `sitemap` 选项是 VitePress 自己的 | **-2** | 低，需部署后确认 sitemap.xml 仍生成 |
| 4 | `vue-qrcode-scanner` | 只在两篇博客的静态代码块里出现，无 `:::demo` 容器，项目组件用的是 `vue3-next-qrcode` | **-1** | 低 |
| 5 | `@types/markdown-it` | VitePress 已将 `@types/markdown-it@^14.2.0` 列为运行依赖，直接声明是冗余 | **0**（仍被 VitePress 安装） | 极低，仅清理 manifest |

**执行结果（2026-12-03）**：5 个包已从 manifest 移除，实际释放 93 个 lock 包（2843 → 2750），零新增、零版本变动。复核过 `inquirer`：顶层 8.2.7 随 commitizen 移除，但 `cz-customizable` 自己的 6.5.2 仍在嵌套目录，`npm run commit` 依赖链完整。端到端仍交 CI 验证。

### S2 · 中：看似零引用，实为间接/工具依赖，不要删

| 包 | 实际用途 |
|---|---|
| `@iconify-json/solar` | 组件里用了 `solar:tag-bold`，由 unplugin-icons 解析图标集 |
| `@types/fs-extra` / `@types/lodash-es` / `@types/ssh2` / `@types/three` | 上游包都不自带类型，对应真实 import |
| `@vitest/ui` | `docs:test` / `test:unit` 脚本用 `vp test --ui` |
| `sass-embedded` | 项目有 7 个 `.scss` 文件，Vite 把它列为 Sass peer；`sass` 本身是它的传递依赖 |
| `vitest-environment-web-ext` | `tsconfig.json` 的 `types` 里显式引用 |
| `cz-customizable` | `npm run commit` 的直接目标 |
| `license-checker` / `patch-package` / `release-it` / `vitepress-export-pdf` / `vmark` / `@svgfmt/cli` / `font-spider` / `rimraf` / `conventional-changelog` / `@commitlint/cli` | 分别由 `package.json` scripts 或 `.husky/commit-msg` 调用 |

### S3 · 低：博客 `:::demo` 容器里的真实依赖，历史证明删了会炸构建

`copy-to-clipboard`、`open-props`、`nanoid` 等曾在前几轮被删，因构建报错已恢复。它们出现在 `:::demo` 可运行演示容器中，不是静态代码块。判断标准：**有 `:::demo` 容器 = 真实依赖；只有 ` ``` ` 代码块 = 文档示例**。

---

## 12. CI 构建失败修复（补充）

CI 构建 3m24s 后失败，阻塞错误：`[UNRESOLVED_IMPORT] Could not resolve '/images/arcane.jpeg' in zh-CN/blog/2026-12/arcane.md`。

**根因**：文章 `zh-CN/blog/2026-12/arcane.md:22` 写的是 `/images/arcane.jpeg`，仓库中实际文件是 `public/images/arcane-1.jpeg`（已跟踪）。全仓扫描 122 个 markdown 图片引用，只有这一处真实缺失；其他看似缺失的引用是 URL 编码或文件名带括号造成的误报，文件都存在。

**修复清单（6 处 / 5 个文件）**

| 文件 | 问题 | 修复 |
|---|---|---|
| `zh-CN/blog/2026-12/arcane.md` | 图片路径 `arcane.jpeg` 不存在 | 改为 `arcane-1.jpeg` |
| `.vitepress/config.ts` | Vite 8 已弃用 `css.devSourcemap` | 移到 `dev.sourcemap.css = true` |
| `zh-CN/blog/2026-10/JWT-Sign.md` | 代码围栏语言写成 `t`，shiki 回退 txt | 改为 `ts` |
| `.vitepress/theme/styles/mi-sans.scss` | `SemiBold` 与实际文件名 `Semibold` 大小写不符，Linux 下找不到 | 改为 `Semibold` |
| `src/components/ArticleCard.vue` / `CardListView.vue` | 引用不存在的 `default-cover.avif` | 改为 `default-cover-800w.avif` |

**验证**：30 个字体文件（10 字重 × 3 格式）全部存在；122 个 markdown 图片引用零真实缺失；tsx 加载 vite / vitepress 配置成功，`dev.sourcemap.css = true` 且旧字段已清空；`git diff --check` 干净。按要求未跑本地构建，最终以 CI 结果为准。
