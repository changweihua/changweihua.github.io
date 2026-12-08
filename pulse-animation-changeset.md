# 变更说明：消除 `@keyframes pulse` 同名遮蔽

> 面向团队的同步文档 · 2026-12-07 · 状态：已执行并验证
>
> 背景排查报告见 `.workbuddy/theme-css-audit.md`。

## 一句话摘要

项目里 `pulse` 这个动画名被定义了 5 次，后加载的定义覆盖了前面的，导致依赖它的元素拿到错误的动画。把 animate.css 之外的 3 个自定义定义改成各自独有的名字即可，不影响任何视觉设计。

## 为什么要改

- `@keyframes` 是全局命名空间，同名时**最后加载的定义整体覆盖**前面的，不是叠加。
- 全局 `pulse` 当前有 5 个定义，按加载顺序：

  | # | 来源 | 内容 |
  |---|---|---|
  | 1 | `animate.css`（`-webkit-` 前缀） | `scale3d(1 → 1.05 → 1)`，标准呼吸 |
  | 2 | `animate.css` | `scale3d(1 → 1.05 → 1)`，标准呼吸 |
  | 3 | `animations2.css:588` | `scale(1.5)`，无引用方 |
  | 4 | `vitepress.ext.scss:1386` | box-shadow 呼吸光晕 |
  | 5 | `vitepress.ext.scss:1629` | `scale(1 → 1.05)`，无回弹 |

- 最终生效的是第 5 个（无回弹的缩放）。真正的引用方有两个：
  - `.scroll-hint` —— 想要的是第 4 个的 box-shadow 光晕，被覆盖了
  - `VisitsPanel.vue:52` —— 想要的是 animate.css 标准呼吸，被覆盖了
- 这与前几轮"深浅色切换动画丢失"是同一类问题（同名规则被后加载者遮蔽）。

## 影响范围

- **视觉**：`.scroll-hint` 和 `VisitsPanel` 的动画会变回设计预期；其余元素不受影响。
- **API / 配置 / 数据**：无。
- **兼容性**：无。改名只涉及项目内自定义动画，animate.css 的标准 `pulse` 保持原样，`animate__pulse` 等类照常工作。

## 改动清单

共 2 个文件、3 处 `@keyframes` 改名 + 1 处引用同步。

| 文件 | 位置 | 改前 | 改后 |
|---|---|---|---|
| `.vitepress/theme/styles/animations2.css` | 588 行 | `@keyframes pulse` | `@keyframes pulse-scale` |
| `.vitepress/theme/styles/vitepress.ext.scss` | 1386 行 | `@keyframes pulse`（box-shadow 版） | `@keyframes scroll-hint-pulse` |
| `.vitepress/theme/styles/vitepress.ext.scss` | 1374 行 | `.scroll-hint { animation: pulse 2s … }` | `animation: scroll-hint-pulse 2s …` |
| `.vitepress/theme/styles/vitepress.ext.scss` | 1629 行 | `@keyframes pulse`（scale 版） | `@keyframes soft-pulse` |

关键：三处自定义定义必须**一次性全改**。若漏掉 `animations2.css` 那处，全局 `pulse` 会落到它的 `scale(1.5)` 版，`VisitsPanel` 会拿到更突兀的 1.5 倍缩放。

`VisitsPanel.vue` **无需改动**：三个自定义定义改名后，全局 `pulse` 只剩 animate.css 标准版，它自动拿到正确的呼吸缩放。

## 验证方式

1. `git -c core.whitespace=cr-at-eol diff --check` 干净（项目是 CRLF，需带此参数）。
2. Playwright 打开首页与博客页，遍历 CSSOM：
   - `@keyframes pulse` 只剩 animate.css 的两个定义（`-webkit-` 前缀版与标准版）
   - 改名后的三个为 `pulse-scale` / `scroll-hint-pulse` / `soft-pulse`
3. 若日后启用 `.scroll-hint`（取消 `.vitepress/theme/index.ts:239` 注释），其 `animationName` 应为 `scroll-hint-pulse`。

## 回滚

纯改名改动，回滚方式是按上表把 4 处改回原名；无数据迁移、无配置变更。
