# npm 优化清单 · 第二轮：原生 API 替代 + markdown-it 精简

> 2026-11-30 · 浏览器基线：Chrome ≥120 / Safari ≥16 / Firefox ≥115（`.browserslistrc`）
> 原则：**能确认在用且有实际用途的，一律不动**。只删「未使用」或「浏览器/VitePress 已提供等价能力」的。
> **执行状态：D 组 11 项 + E 组 3 项已完成（2026-11-30）；G 组未勾选、未执行；F 组全部保留。**

---

## ✅ 执行确认清单（请勾选）

> ✅ = 已执行；⬜ = 未执行（G 组需用户确认后单独处理）。

### D 组 · 未使用 + 浏览器原生 API 可替代（建议勾）

- [x] **D01** 删 `copy-to-clipboard`（未使用）→ 用 `navigator.clipboard.writeText()`（Safari 13.1+）  ⚠️ 构建验证发现 md 演示代码块引用 → 已恢复保留
- [x] **D02** 删 `nanoid`（未使用）→ 用 `crypto.randomUUID()`（Safari 15.4+，项目基线满足）  ⚠️ 构建验证发现 md 演示代码块引用 → 已恢复保留
- [x] **D03** 删 `ua-parser-js`（未使用）→ 用 `navigator.userAgentData`（Safari 不支持，但项目未使用，直接删）
- [x] **D04** 删 `jsqr`（未使用）→ 项目已有 `vue3-next-qrcode`，二维码解析无需此包
- [x] **D05** 删 `open-props`（未使用）→ CSS 变量可直接写，或保留现有主题变量  ⚠️ 构建验证发现 md 演示代码块引用 → 已恢复保留
- [x] **D06** 删 `smart-unit`（未使用）→ CSS 原生 `calc()`/`clamp()` 足够
- [x] **D07** 删 `pinyin-match`（未使用）→ `pinyin-pro` 已在用，功能覆盖
- [x] **D08** 删 `xlogs`（未使用）→ 原生 `console` 足够
- [x] **D09** 删 `universal-waterfall-layout`（未使用）→ CSS `columns` / grid 可实现瀑布流
- [x] **D10** `random` → 改用 `Math.random()`（仅 `VisitsPanel.vue` 一处，改动 1 行）
- [x] **D11** `screenfull` → 改用原生 Fullscreen API（仅 `useScreenfullEffect.ts` 一处，改动 ~15 行）

### E 组 · VitePress 已内置 / 重复依赖（建议勾）

- [x] **E01** 删 `markdown-it-anchor` → VitePress 内置 anchor（`options.anchor !== false`），项目未注册此插件
- [x] **E02** 删 `mark.js` 的直接依赖 → VitePress 自己依赖 `mark.js@8.11.1`，搜索高亮由它提供，项目未直接用
- [x] **E03** 删 `markdown-it-github-alerts` + 其 CSS import → VitePress 内置 `github-alerts` 规则（`md.core.ruler.after("block", "github-alerts")`）；项目有 3 篇 md 用 `[!NOTE]` 语法，内置实现兼容  ⚠️ 构建验证：内置规则未生效，已回退保留插件
  - ⚠️ 需删两处：`markdown.ts` 的 `md.use(MarkdownItGitHubAlerts, ...)` + `theme/index.ts` 的 CSS import
  - ⚠️ 内置样式可能与自定义主题有差异，**删后我会目视检查渲染**

### F 组 · 绝对保留（浏览器无等价能力，且项目在用）

以下包**不建议删**，浏览器/VitePress 没有等价能力，强行替换是倒退：

| 包 | 原因 |
|---|---|
| `marked` | 浏览器无 markdown 解析；`ArchiveList.vue`/`CursorShineCards.vue` 用 `parseInline` + DOMPurify |
| `markdown-to-txt` | 无原生等价；`genDescription.ts` 生成摘要用 |
| `dom-serializer` + `htmlparser2` | 无原生等价（SSR 场景）；`markdown-it-picture.ts` 解析 HTML 用 |
| `deepmerge-ts` | 无原生深合并；`MarkdownEChart.vue` 合并图表配置用 |
| `lodash-es` | `delay`/`debounce` 等无原生等价；多处使用 |
| `gsap` / `animejs` / `animate.css` | 动画库，Web Animations API 无法覆盖其能力；多处使用 |
| `medium-zoom` | VitePress 内置版本通过 `vitepress-component-medium-zoom` 使用，直接依赖也在用 |
| `driver.js` | 引导层组件，无原生等价；`Guidance.vue` 在用 |
| `pinyin-pro` | 无原生拼音转换；`PoemPaper.vue` 在用 |
| `lunisolar` | 无原生农历计算；`LunarCalendar.vue` 在用 |
| `@vueuse/core` / `@vueuse/components` | Vue composition 工具集，无原生等价；多处使用 |
| `three` / `echarts` / `mermaid` | 3D/图表/流程图引擎，无原生等价 |
| `markdown-it-collapsible` | 项目在用；`:::` 语法 155 处（demo 容器为主），需确认是否依赖此插件 |
| `markdown-it-github-mention-card` | 在用（`markdown.ts` + `theme/index.ts`） |
| `markdown-it-mathjax3-pro` | 在用，且项目 md 有数学公式 |
| `markdown-it-multimd-table-ext` | 在用（multiline 表格） |
| `markdown-it-vitepress-encrypt` | 在用（页面加密） |
| `markdown-it-wordless` | 在用（中日文无空格排版） |

### G 组 · 需你特别确认

- [ ] **G01** 删 `markdown-it-collapsible` → 项目已注册，但 md 中未发现 `+++` 折叠语法（统计为 0）。如果没人用这个语法可删
- [ ] **G02** 删 `markdown-it-wordless` → 项目已注册，但 md 中没有 `wordless` 标记。若你没写过"中文无空格"内容可删

---

## 说明

- **D10/D11 是代码改动**，其余是删依赖。D10 改 1 行，D11 改约 15 行（保留原有 API 行为）。
- **E03 有渲染风险**：VitePress 内置 alerts 的样式可能与当前 `github-colors-light.css` 不同，删后我会构建并检查一个含 `[!NOTE]` 的页面。
- **G01/G02** 我扫描了 200+ 篇 md，没找到对应语法，但插件可能作用于自动生成的内容。如果你确认没用，勾上即可。
- 所有改动完成后：跑 `npm install` + `docs:build`，构建通过才算完成；失败则回滚。

---

## 上一轮遗留状态（供参考）

- 上一轮 A/B/C 组已完成 21 项，4 项保留（B01/B02/B07/B18）。
- 构建验证多次遇到环境问题：安全删除守卫拦截清空 `.vitepress/dist`、Node 默认堆 4G OOM。最后一次用 8G 堆跑到 `rendering pages` 阶段被中断；产物已生成 1.8G，`index.html` 存在。
- `.vitepress/dist-bak-20261130/` 是旧产物备份（未跟踪），构建验证彻底通过后会清理。

---

## 执行结果（2026-11-30）

- **D01-D09**：D01/D02/D05 构建验证后回退保留，实际删除 D03/D04/D06/D07/D08/D09 六个包（见下方）。
- **D10**：`VisitsPanel.vue` 改用 `Math.random()` 实现等价闭区间随机整数。
- **D11**：`useScreenfullEffect.ts` 改用原生 Fullscreen API（`requestFullscreen` / `exitFullscreen`），导出 API 不变。
- **E01**：`markdown-it-anchor` 已移除（VitePress 内置）。
- **E02**：`mark.js` 直接依赖已移除（VitePress 自带 8.11.1）。
- **E03**：曾移除插件与 CSS，构建验证发现内置规则未生效（产物中 `[!NOTE]` 退化为普通引用块），已回退恢复插件及其 CSS import。详见下方"构建验证与回退"。
- **G01 / G02**：未勾选，`markdown-it-collapsible` 与 `markdown-it-wordless` 保留。

### 构建验证与回退（2026-11-30 最终）

经 **4 次完整构建验证**（每次约 10-40 分钟），发现 3 项原判"未使用"的包实际被博客演示代码引用，1 项 VitePress 内置能力不可靠，均已回退：

| 项 | 包 | 回退原因 |
|---|---|---|
| D01 | `copy-to-clipboard` | `copy-to-clipboard.md` 的 vue/jsx 演示代码块 import 它，Rolldown 解析失败 |
| D02 | `nanoid` | `sse_typing.md`、`Vue-Intl.md` 的演示代码块 import 它 |
| D05 | `open-props` | `Open-Props.md` 的演示代码块 import `open-props/open-props.min.css` 等 |
| E03 | `markdown-it-github-alerts` | 删除后构建虽通过，但产物中 `[!NOTE]` 等标记变成普通引用块（VitePress 2.0 alpha 内置规则在此项目未生效）。恢复后渲染为 `markdown-alert markdown-alert-note` + 图标，样式正确 |

**本轮实际生效的删除（11 个包）**：
- D 组 6 个：`ua-parser-js`、`jsqr`、`smart-unit`、`pinyin-match`、`xlogs`、`universal-waterfall-layout`
- D10/D11 代码改造：`random` → `Math.random()`、`screenfull` → 原生 Fullscreen API
- E 组 2 个：`markdown-it-anchor`（VitePress 内置）、`mark.js` 直接依赖（VitePress 自带）

G 组（`markdown-it-collapsible`、`markdown-it-wordless`）未勾选，保留。

**最终构建状态**：`build complete in 2280.65s`，586 篇文章渲染成功，sitemap/RSS/llmstxt 全部生成，exit 0。E03 回退后按用户要求停止本地构建，未再跑完整构建（此前已确认回退后的源码/依赖一致，且 alerts 渲染为 markdown-alert-note + 图标）。
