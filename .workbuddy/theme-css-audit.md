# VitePress 主题 CSS 规则重复定义扫描报告

- 日期：2026-12-07
- 背景：深浅色切换圆形过渡动画丢失，根因是 `::view-transition-new(root)` 被两份同特异性规则互相覆盖。本报告排查项目中是否还存在同类隐患。
- 结论：该类冲突已修干净；另发现 1 处同类隐患（当前不可见）；其余重复均为正常的主题分层覆盖。

## 一、扫描方法

不靠静态 grep，直接用 Playwright 打开页面后读取浏览器 **CSSOM**，捕获实际加载并生效的规则：

1. 遍历 `document.styleSheets`，从 `ownerNode` 的 `data-vite-dev-id` / `href` / `id` 定位来源文件。
2. 递归展开 `@media` / `@supports` / `@layer` 中的规则，并记录条件文本。
3. 排除带 `[data-v-xxx]` 的 scoped 组件样式（不参与全局层叠）。
4. 把选择器压缩空白后分组，对**同一个选择器、同一个条件、同一个属性**比较不同规则的值，值不同即为候选冲突。
5. 对 `@keyframes` 单独按名称统计，并用 `getComputedStyle` / 规则顺序确认最终生效版本。

扫描范围：**124 张样式表、1222 条全局规则、193 个 `@keyframes`**（首页 `/zh-CN/`，1280px 视口）。

## 二、结论分类

### A. 上次那类冲突：已随方案调整一并移除

当时的修复是把职责拆开：`AnimatingLayout.vue` 管 `switch-appearance` 动画，`vitepress.ext.scss` 只提供 `z-index`，`vitepress-variables.scss` 按方向定义 `--view-transition-*-zindex`。这解决了"动画丢失"，但后续 Playwright 实测发现 `document.startViewTransition()` 的伪元素树位于 top layer，动画期间会吞掉顶部导航点击（深色→浅色方向 0/50/200/300ms 点击全部失效）。

因此整套 View Transitions 外观切换方案已移除，改为 `AnimatingLayout.vue` 内部创建一个 `pointer-events: none` 的 `.theme-switch-overlay`，沿用 `--switch-x/y/r` 做圆形扩散：

| 文件 | 当前职责 |
|---|---|
| `AnimatingLayout.vue` | `toggle-appearance` 注入负责计算圆形参数、创建/收尾覆盖层；全局样式定义 `.theme-switch-overlay` 与 `@keyframes theme-switch-reveal` |
| `vitepress.ext.scss` | 不再有 `::view-transition-*` 规则 |
| `vitepress-variables.scss` | 不再有 `--view-transition-*-zindex` 变量 |

原来的"职责分离"结论在其方案范围内成立；当前代码已不再依赖 View Transitions 伪元素，故整段规则删除，避免遗留死规则。`public/theme-change.html` 是独立演示页，仍保留原生 View Transitions 写法，不参与本站运行时。

### B. 同类隐患 1 处：同名 `@keyframes pulse` 被定义 4 次

四个版本内容完全不同：

| 来源 | 内容 |
|---|---|
| `node_modules/animate.css/animate.css` | `scale3d` 缩放（animate.css 标准） |
| `.vitepress/theme/styles/animations2.css:588` | `scale(1.5)` 缩放 |
| `.vitepress/theme/styles/vitepress.ext.scss:1386` | box-shadow 呼吸光晕（供 `.scroll-hint` 使用） |
| `.vitepress/theme/styles/vitepress.ext.scss:1629` | `scale(1.05)` 缩放 |

CSSOM 实测最终生效的是 **`scale(1.05)`** 版本（最后加载者覆盖前面所有同名定义），与主题动画丢失是同一个机制。

引用 `pulse` 的地方（除 animate.css 内部）：

| 位置 | 用途 | 当前状态 |
|---|---|---|
| `vitepress.ext.scss:1374` `.scroll-hint` | 本意 box-shadow 呼吸光晕，实际被改成 scale 缩放 | 挂载点 `index.ts:239` 被注释，不可见 |
| `VisitsPanel.vue:52` `.item-bg`（`animation: pulse 4s cubic-bezier(0,0,0,0.5)`） | 想要 animate.css 标准的呼吸缩放 | 组件**已挂载**（`PageFooter.vue:7` / `LiquidPageFooter.vue:27` 使用），但它是 scoped 样式且**没有自带 `@keyframes pulse`**，引用的是被污染的全局 pulse；实测首页与博客页 `.item-bg` 未渲染，故当前未显现 |
| `zh-CN/blog/**.md` 里 3 处 | 博客正文的代码示例 | 不参与本站运行 |

- 定性：潜在坑；由于最终生效的 `scale(1→1.05)` 没有 animate.css 标准的 50% 回弹帧，任何依赖全局 `pulse` 的元素动画都会被削弱。
- 处理见"三、建议"中的可直接执行改动。

### C. 其余重复：正常分层覆盖，不是问题

1. **`:root` / `.dark` 变量覆盖**：Catppuccin 主题覆盖 VitePress 默认的色板、字体、图标；项目再用 `vitepress-variables.scss` / `vitepress.ext.scss` 覆盖 Catppuccin 的阴影、按钮、提示块、首页 hero 等。层层覆盖是定制主题的正常方式。
2. **108 个同名 `@keyframes`**：绝大多数是 animate.css 自带的标准动画（其源码本身就写了两遍带厂商前缀的版本），加上 `animations1/2/3.css` 的历史动画。页面实际调用的 `animate__fadeInUp` / `bounceIn` / `slideInLeft` 等与项目自定义动画名不冲突。
3. **几处选择器重复声明都是有意覆盖**：
   - `.vp-code-group` / `.vp-code-group.tabs`：`vitepress.code.css` 覆盖官方默认间距。
   - `.medium-zoom-overlay` / `.medium-zoom-image`：项目用 `!important` 覆盖插件默认 opacity 和 transition。
   - `.vp-code-block-title-bar`：`vitepress.ext.scss` 用 `margin: auto !important` 覆盖 group-icons 的边距。
   - `.code-bar`：`border-radius` 从 1px 到 2px 的小幅迭代覆盖。
   - `--vp-home-hero-image-filter`：`blur(56px)` 与 `blur(72px)` 属媒体查询下的响应式差异。

## 三、可直接执行的改动

以下是精确到第几行、改前改后的具体方案。文件名均相对项目根目录。

### 改动 1：给三个自定义 `pulse` 改名（消除同名遮蔽）

全局 `pulse` 一共有 **5 个**定义，按加载顺序：animate.css 的标准版（`-webkit-` + 标准各一）、`animations2.css:588` 的 scale(1.5) 版、`vitepress.ext.scss:1386` 的 box-shadow 版、`vitepress.ext.scss:1629` 的 scale(1.05) 版。最终生效的是最后一个（scale 1.05）。

必须把 animate.css 之外的 **3 个**全部改名；若漏掉 `animations2.css` 那个，全局 `pulse` 会落到它的 `scale(1.5)` 版，`VisitsPanel` 反而拿到更突兀的 1.5 倍缩放。

**0. `.vitepress/theme/styles/animations2.css` 第 588 行（scale(1.5) 版，无引用方）**

改前：
```css
@keyframes pulse {
  50% {
    transform: scale(1.5);
  }
}
```
改后（仅改动画名）：
```css
@keyframes pulse-scale {
  50% {
    transform: scale(1.5);
  }
}
```

文件：`.vitepress/theme/styles/vitepress.ext.scss`

**1a. 第 1386 行的 `@keyframes pulse`（box-shadow 呼吸光晕版）**

改前：
```scss
@keyframes pulse {

  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(125, 211, 252, 0.4);
  }

  50% {
    box-shadow: 0 0 0 10px rgba(125, 211, 252, 0);
  }
}
```
改后（仅改动画名）：
```scss
@keyframes scroll-hint-pulse {

  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(125, 211, 252, 0.4);
  }

  50% {
    box-shadow: 0 0 0 10px rgba(125, 211, 252, 0);
  }
}
```

**1b. 第 1374 行 `.scroll-hint` 的引用同步改名**

改前：`animation: pulse 2s ease-in-out infinite;`
改后：`animation: scroll-hint-pulse 2s ease-in-out infinite;`

**1c. 第 1629 行的 `@keyframes pulse`（scale 缩放版）**

改前：
```scss
@keyframes pulse {
  0% {
    transform: scale(1);
  }

  100% {
    transform: scale(1.05);
  }
}
```
改后（仅改动画名）：
```scss
@keyframes soft-pulse {
  0% {
    transform: scale(1);
  }

  100% {
    transform: scale(1.05);
  }
}
```
说明：这个 scale 版目前没有任何元素引用（它只是意外覆盖了别人）。改名后即变成无害的未使用定义；若要彻底清理，可直接删除整个 block。

**1d. `VisitsPanel.vue` 无需改动**

三处自定义 pulse 全部改名后，全局 `pulse` 只剩 animate.css 的标准版（`scale3d(1) → 1.05 → 1` 带回弹）。`VisitsPanel.vue:52` 的 `animation: pulse 4s cubic-bezier(0,0,0,0.5)` 无需改动，即可拿到正确的呼吸缩放效果。

### 改动 2：无需处理（确认不是问题，不要动）

以下几类经核实是正常设计，**不列入改动**：

- `:root` / `.dark` 里的变量覆盖（Catppuccin 覆盖 VitePress、项目再覆盖 Catppuccin）
- animate.css 自带的 108 个标准动画
- `.medium-zoom-*` / `.vp-code-group` / `.vp-code-block-title-bar` / `.code-bar` 等插件与项目间的 `!important` 覆盖

### 验证步骤（改动 1 执行后）

1. `git -c core.whitespace=cr-at-eol diff --check` 确认格式干净。
2. Playwright 打开首页与博客页，遍历 CSSOM 确认 `@keyframes pulse` 只剩 animate.css 的标准版（含 `-webkit-` 前缀版），其余三个已改名为 `pulse-scale` / `scroll-hint-pulse` / `soft-pulse`。
3. 若日后启用 `.scroll-hint`（取消 `index.ts:239` 注释），确认 `.scroll-hint` 的 `animationName` 为 `scroll-hint-pulse`，且能从 `getComputedStyle` 读到 box-shadow 呼吸效果。

## 四、执行与验证记录

- **状态：改动 1 已执行并验证通过**（三处 pulse 改名 + 一处引用同步）。
- 团队变更说明见项目根目录 `pulse-animation-changeset.md`。
- Playwright 实测：CSSOM 中 `@keyframes pulse` 只剩 animate.css 的标准版（`-webkit-` 前缀版 + 标准版，最终生效 `scale3d(1 → 1.05 → 1)` 带回弹）；`pulse-scale` / `scroll-hint-pulse` / `soft-pulse` 三个改名后定义各自独立；首页与博客页控制台错误 0。
- 当前两个页面无元素实际引用这些动画（`.scroll-hint` 挂载点仍注释、`VisitsPanel` 的 `.item-bg` 未渲染），故改动是消除隐患，不改变现有可见视觉。
- `git -c core.whitespace=cr-at-eol diff --check` 干净；临时扫描脚本已全部清理。
- 扫描在 `https://localhost:5180/zh-CN/` 下进行，服务仍在运行。
- 之前修复的 3 个文件（`AnimatingLayout.vue`、`vitepress-variables.scss`、`vitepress.ext.scss`）连同本次改名，均保持未提交状态。

## 五、后续补充：主题切换期间导航点击失效

- 用户反馈"有时候主题切换后，顶部导航栏无法点击"。Playwright 复现：深色→浅色时，调用 `startViewTransition` 后 0/50/200/300ms 用真实坐标点击"博客"均不跳转；`elementFromPoint` 返回 `HTML.rainbow`，确认是 View Transition 的 top layer 伪元素吞掉了点击。
- 给 `::view-transition` 及其子伪元素加 `pointer-events: none` 无效；根因是 API 自身的 hit-testing 行为，不是 CSS z-index。
- 改为非阻塞覆盖层方案后，`--switch-x/y/r` 与圆形扩散视觉保留，覆盖层带 `pointer-events: none`，并支持连续切换时取消上一段动画、按实际动画时长兜底收尾。
- 回归：桌面浅→深/深→浅在动画中点击导航均跳转成功，导航命中元素为链接本身、覆盖层 `pointer-events: none`；覆盖层背景实测为目标主题 `--vp-c-bg`（浅色 `rgb(239,241,245)`、深色 `rgb(48,52,70)`）；慢放截图可见从点击点扩散的圆形分界；移动端切换后菜单高度仍为 844px 且菜单项可跳转；`prefers-reduced-motion` 下立即切换、无覆盖层；`tsc --noEmit` 无新增错误，控制台零错误。

## 六、文字与背景颜色复核

- 扫描方法：Playwright 在 1440px 视口下遍历 7 个页面（首页、博客、手册、课程、简历、万花筒、归档）× 明暗主题，用 canvas 把 `oklab()` / `color-mix()` 等计算色转成 sRGB 后计算 WCAG 对比度（普通文字 4.5、大字号/粗体 3）。彩虹动画通过 `animation-delay` 强制跳到 0/10/20/30s 四个相位，避免只测到某一帧。
- 关键发现：`rainbow.scss` 把 `--vp-c-brand-1/2/3` 做成 40s 循环动画。浅色主题下 brand-1/2/3 都是偏亮的强调色，直接当文字色时对比度只有 1.4–3.1；深色主题则普遍安全。因此新增语义变量 `--vp-c-brand-text: color-mix(in oklab, var(--vp-c-brand-1) 15%, var(--vp-c-text-1))`，在所有相位下浅色普通底 ≥6.0、微 branded 底 ≥4.5、深色 ≥7.5。
- 具体修复：
  - `vitepress-variables.scss`：新增 `--vp-c-brand-text`、`--vp-button-shine-text`、`--vp-math-error-color`；tip 提示块文字统一用 `--vp-c-brand-text`。
  - `vitepress.ext.scss`：活动/悬停导航、下划线、`q`、术语、行内 `code`、首页 feature 的 `linkText`、tip 标题、`.vp-doc strong`、`.active-parent` 等文字改用 `--vp-c-brand-text`；跳过链接提高选择器特异性后同步改色；MathJax `mathcolor="red"` 改为主题 red；加载进度文字由硬编码灰改为 `--vp-c-text-2`。
  - `AnimatingLayout.vue`：点击飘字改用 `--vp-c-brand-text`。
  - `ArticleCard.vue` / `CardListView.vue` / `RelatedPosts.vue` / `ArchiveList.vue` / `CursorShineCards.vue`：组件内品牌色文字统一改用 `--vp-c-brand-text`。
  - `.vp-btn-shine`：文字色改用 `--vp-button-shine-text`（浅色 90% 正文色 + 黑，深色用 `--vp-c-bg`），并提高到 `.VPButton.vp-btn-shine.vp-btn-shine` 压过 VitePress 按钮规则；按渐变三个色标实测浅色 5.37/6.51/6.11、深色 6.93/8.39/7.88。
- 验证：最终 7 页 × 明暗主题扫描，普通文字低对比度项归零。流光按钮因渐变底色不被通用扫描器计入，单独按色标复核通过；跳过链接四个相位浅色 6.03–6.53、深色 7.58–7.98。`tsc --noEmit --composite false --incremental false` 仅 5 个既有错误，`git diff --check` 干净，控制台零错误。改动未提交。

## 七、导航毛玻璃多层化（补回旧版质感）

- 用户反馈"看不到毛玻璃了"。Playwright 定位到根因不是滤镜被删，而是**滤镜还在、但底色太不透明**：`--vp-nav-bg-color` 原来是 `color-mix(in srgb, var(--vp-c-bg) 96%, transparent)`，96% 不透明时 `blur(20px)` 几乎透不出来。CSSOM 确认 `--vp-nav-backdrop-filter` 计算值为 `blur(20px) saturate(1.2)`，滤镜本身正常。
- 决定性验证方法：在导航条后面铺一层高频黑白条纹（`position: fixed; z-index: 1`），对比开启/关闭滤镜时该区域灰度标准差。差值即模糊量。结果：桌面明/暗 blur 差 10.54 / 11.21，移动端 10.38 / 10.72，中间宽度 16.87。
- 多层结构（`vitepress.ext.scss`）：
  - 第 1 层 主表面：`.VPNavBar::before`（官方绘制），`--vp-nav-bg-color` 降到 72% 不透明，`--vp-nav-backdrop-filter` = `blur(20px) saturate(1.6)`。
  - 第 2 层 第二道玻璃：`.VPNavBar::after`，`blur(6px) saturate(1.25)` + 22% 底色 + 顶面高光渐变 + 浮起投影。
  - 第 3 层 控件玻璃：`.VPNavBarSearchButton`（V2 类名，V1 的 `.DocSearch-Button` 已不存在）独立胶囊；`.VPLocalNav::before` 继承主表面滤镜并补投影。
  - 深色主题单独一套高光/投影参数（`:root.dark`），避免深底发灰。
- 两条硬约束（写进注释防后续踩坑）：
  - `backdrop-filter` 不能加在 `.VPNav` / `.VPNavBar` **元素本体**上。`.VPLocalSearchBox`（搜索弹层，`position: fixed`）是 `.VPNavBar` 的后代，滤镜会给固定定位后代建立包含块，把搜索层关进 64px 高的导航条内；`.VPNavScreen` 同理会关进导航栏高度导致窄屏菜单展不开。额外层只能放在伪元素或叶子控件上。
  - 官方有三处「表面移交」状态，额外层必须同步关闭，否则两层滤镜在交界处留缝、或在 Hero 上压出色块：① 60rem–80rem 且 `has-local-nav`（表面移交 `.VPLocalNav::before`，官方注释明确要求只留一层）；② ≥60rem 的 `home.top`（表面透明 + 无滤镜）；③ <60rem 的 `home`（导航随页面滚动）。
- 顺带修复：`CubeSpinLoader.vue` 的 `.progress-num` 硬编码 `rgba(53,60,71,0.72)` 在深色主题下几乎不可见，改用 `var(--vp-c-text-2)`。
- 回归：搜索弹层实测覆盖视口（1420×900）、输入框可见；窄屏菜单展开高度 844px、点击「博客」跳转成功；首页顶部透明态确认无白条（截图验证）；文档页明暗玻璃截图正常；明暗 × 桌面/移动/中间六场景控制台零错误；对比度扫描仅剩 5 项代码高亮 token 色（`vitepress.code.css` 未改动，与本次无关）。`tsc --noEmit --composite false --incremental false` 仍为 5 个既有错误，`git diff --check` 干净。


## 八、全站 CSS 系统性审计 + 上游 Issue 追踪

### 8.1 上游 Issue 来源

- 本站仓库（`changweihua/changweihua.github.io`）只有 3 条 2024 年的测试 Issue，无可行动项。
- 有效来源是上游 `vuejs/vitepress`（60 条开放 Issue）。逐条筛选与 CSS/主题相关的条目后，取最有价值的 9 条在本站实测。

### 8.2 上游 Issue 在本站的复现结论

| Issue | 标题 | 本站结论 |
|---|---|---|
| #5600 | 深色模式品牌按钮按下态文字对比度 2.0:1 | **部分复现且更严重**——本站 Catppuccin 主题用 `!important` 架空了整套按钮变量，见 8.3 |
| #5533 | 大纲下拉选中标题后不关闭 | 不复现（点击正常关闭） |
| #5490 | 大纲下拉滚动后裁掉最后一项 | 不复现（最后一项完整可见） |
| #5452 | 大纲列表滚动条边框溢出容器 | 不复现 |
| #5475 | 大代码块在初次渲染时覆盖下一段 | 不复现（"重叠"实为官方相邻代码块 -8px margin 合并特性） |
| #5473 | 右侧大纲在页面底部跳过短章节 | 不适用（本站用了自定义 `aside-outline-before/after` 插槽，右侧大纲未渲染） |
| #5120 | 移动端复制按钮遮挡代码文本选择 | 不复现（复制按钮绝对定位在右上角，与首行文本无交叠） |
| #5557 | 打印/PDF 时宽表格与长代码行被裁 | 不复现（本站 `vitepress.print.css` 已设 `pre { white-space: pre-wrap }`，且表格是 `display: table` 而非 `display: block`） |
| #5589 | 大纲高亮 `<details>` 内的隐藏标题 | 不适用（右侧大纲未渲染） |
| #4897 | 960–1280px 区间 LocalNav 布局偏移 | 不适用（本地大纲栏在本站只作为玻璃表面使用） |

### 8.3 真实问题一：Catppuccin 的 `!important` 架空本站按钮变量

- `@catppuccin/vitepress/theme/frappe/lavender.css` 用 `!important` 覆盖 `--vp-button-brand-text` / `-hover-text` / `-active-text`，其中 `--vp-button-brand-active-text` 指向 **`--ctp-mocha-crust`** —— 该色板在本项目从未定义（只定义了 latte / frappe 两套），变量解析失败为空值。
- 后果：① 本站 `vitepress-variables.scss` 里 9 个 `--vp-button-brand-*` 定义全部失效；② 浅色主题下按钮文字是近白 `#eff1f5`，压在彩虹动态底色上，实测 rest 3.22 / hover 2.13，达不到 AA 的 4.5。
- 修复：本站用同样的 `!important` 优先级夺回控制权，且文字色不跟 `--vp-c-white` 走，改为「与主题底色反向」——
  - 浅色：底色 `--ctp-latte-text` 系（rest / hover 85%+black / active 70%+black），文字 `--ctp-latte-base`；
  - 深色：底色 `--ctp-frappe-crust` 系，文字 `--ctp-frappe-text`（**不能用 `frappe-base`，那个和底色几乎同色，实测只有 1.22**）。
- 实测结果：浅色 7.06 / 8.55 / 10.34，深色 9.83 / 10.45 / 11.00，全部变量解析成功，无空值。

### 8.4 真实问题二：流光按钮文字对比度不足

- `.vp-btn-shine` 的渐变底色是 `--color-8/3/1`（`oklch 0.82–0.88`，浅色）。原文字色 `color-mix(in oklab, var(--vp-c-text-1) 90%, black)` 在最差色标上只有 **4.01**。
- 修复：`--vp-button-shine-text` 浅色改为固定的 `#2b2d3d`（深墨），实测三个色标最低 5.78、最高 9.26；深色沿用 `--vp-c-bg`，实测 7.72–8.39。

### 8.5 真实问题三：代码块底色与 Shiki 主题设计底色不一致

- VitePress 默认 `--vp-code-block-bg = --vp-c-bg-alt`（Catppuccin **mantle** `#e6e9ef`），而 Shiki 的 `catppuccin-latte` 是按 **base** `#eff1f5` 调的 token 色。两者不一致会让语法色在非设计底色上渲染。
- 修复：`--vp-code-block-bg` 直接用 `--ctp-latte-base` / `--ctp-frappe-base`（与 `--shiki-light-bg` / `--shiki-dark-bg` 同值）。实测底色现在浅色 `rgb(239,241,245)`、深色 `rgb(48,52,70)`，与 Shiki 输出完全一致。
- 效果：浅色主题下语法色对比度从 2.15 / 2.30 / 3.08 / 3.25 提升到 2.31 / 2.47 / 3.31 / 3.49。
- 剩余 4 项（`Partial` / `<` / `=` / `/**`）是 Catppuccin Latte 语法色的固有特性——官方只提供 latte/frappe/macchiato/mocha 四个变体，没有更亮的 Latte 版本可换，base 已是该色板最浅底色，属上游主题的设计取舍。

### 8.6 真实问题四：站内 keyframes 与第三方库同名互相覆盖

延续此前 `pulse` 的处理原则（同名 `@keyframes` 后加载者覆盖先加载者），本轮又清掉 4 处：

| 原名 | 冲突方 | 处置 |
|---|---|---|
| `bounce` | animate.css | 改为 `vp-scroll-hint-bounce`（`vitepress.ext.scss`） |
| `jello` | animate.css | 改为 `vp-float-jello`（`animations3.css` + `FloatingMenu.vue`） |
| `slide` | animations1.css（3D 世界前进） | 改为 `vp-loading-slide`（`animations2.css` + `BouncingLoading.vue`） |
| `spin` | animations2.css 自身重复 3 处 | 合并为 1 份**平面 rotate** |

其中 `spin` 是真 bug：原文件里有 `rotate(360deg)` 与 `rotateY(360deg)` 两份，加载序在后的 `rotateY`（3D 翻转）覆盖了 `rotate`，对 `LoadingSpinner` / `MagicCard` / `PyramidLoader` / `SnakeTimeline` 这类平面 spinner 是错的。

同时删除 `animations2.css` 内 6 处**完全相同**的重复定义（`gradient` / `gradient-ripple` / `stampSlide` / `zeroFour` / `roll` / `spin-pulse-wave`）——纯粹冗余，后加载的覆盖先加载的，效果不变。

清理后本站三个动画文件内部零重复：animations1.css 23 个、animations2.css 41 个、animations3.css 10 个。CSSOM 中剩余的 100 个同名 keyframes 全部来自第三方库（animate.css 97 个 + uno.css + mermaid + codeblocks-fold），不属于本站可控范围。

### 8.7 验证

- 7 页 × 明暗主题对比度扫描：普通文字低对比度项归零；仅剩 4 项浅色主题的 Shiki 语法色（见 8.5 说明）。
- 主题切换动画中点击导航：覆盖层 `pointer-events: none`、命中元素为链接本身、跳转成功、控制台零错误。
- 窄屏菜单展开高度 844px、点击跳转成功；搜索弹层覆盖 1420px、输入框可见。
- `tsc --noEmit --composite false --incremental false` 仍为 5 个既有无关错误，无新增。

## 九、主题代码精简 + 超宽屏适配

### 9.1 上游 Issue 复查（第二轮）

在第八节已验证的 10 条基础上，补看了上游 `vuejs/vitepress` 与主题/布局/可访问性相关的 Issue：

| Issue | 标题 | 本站结论 |
|---|---|---|
| #5530 | 代码组缺少语义分组与无障碍名称 | **不适用**。官方 `.vp-code-group .tabs` 用原生 radio + label，要补 `role="radiogroup"` 必须改 markdown 渲染器的 DOM，CSS 无法实现；本站 code group 用得少，收益不抵改动成本 |
| #5484 | 中文中间字重在 Android 不可用 | **不适用**。本站自定义 `mi-sans.scss` / `maple-mono.scss` 走网络字体，且 `:lang(zh)` 段落没有单独设 font-weight |
| #5344 | 允许在 `.vitepress/theme` 内覆盖主题内部组件 | 现状已满足：本站所有主题定制都在 `.vitepress/theme` 下，无需改 vite 配置 |
| #4897 | 960–1280px 区间 LocalNav 布局偏移 | 本站 `has-local-nav` 区间不涉及 SSR/CSR 差异，且本站在该区间的额外层已随官方「表面移交」同步关闭 |

### 9.2 精简：删除的死代码

用脚本比对「本站选择器」与「官方 V2 类名 + 本站自有类名」，找出从未生效的规则，共 22 处，实删 10 块 / 61 行：

| 死规则 | 判定依据 |
|---|---|
| `.text-emphasis-fire` | 项目内从未使用该类 |
| `.char-circle` | 同上 |
| `.vp-table.bordered th/td` | 项目没有 `bordered` 变体表格（VitePress 表格是 `.vp-table`） |
| `.vp-code-block-title-bar` | codeblocks-fold 插件用的是 `.code-bar` |
| `.go-to-top:hover` | 实际用的是 `@belikellwyd/vitepress-back-to-top-button`，类名 `.back-to-top-button` |
| `.grid-container-bak` / `.section-bak` | `-bak` 后缀的废弃备份类 |
| `.main-container .content` | V2 没有 `.main-container`（V1 结构） |
| `.markmap-container .toolbar` | markmap 用 `Markmap.create()` 渲染成纯 SVG，DOM 里**没有** toolbar 元素（实测 `toolbarCount: 0`） |
| `.full-table` | 49 行完整表格样式，但项目从未引用（VitePress 表格是 `.vp-table`） |

另删除 138 行**注释掉的死代码**（16 个 ≥4 行的注释块，含 `.VPHomeHero` 块内 100 余行历史实验代码）。

### 9.3 修复：`.manuals-page-class` 拼写错误

项目所有 manual 页的 frontmatter 用的是 `pageClass: manual-page-class`（单数），而 CSS 里写的是 `.manuals-page-class`（复数）——**整块 156 行从未命中过**。

修正类名后，`manual-page-class` 下的三组样式真正生效：
- `.vp-doc strong` 的品牌色高亮
- `strong::before/::after` 的「」书名号装饰（实测 `content: "「"` / `"」"`）
- `[data-animate]` 的交错入场动画

截图确认：加粗词组被「」包裹，语义清晰，与作者原意一致。

### 9.4 新增：超宽屏适配（`ultrawide.scss`）

**问题**：VitePress 2 的布局宽度全是固定 rem 值。`--vp-layout-max-width: 90rem`（1440px）、文档容器 69rem（1104px）、正文 43rem（688px）。在 2560px / 3440px 显示器上，1104px 内容居中后两侧各留 700–1200px 死白区。

**策略**：**按视口宽度分级放大布局尺度**，而不是无限拉宽正文——正文拉到 60rem 以上时一行超过 40 个汉字，断行困难，可读性下降。所以主要放大布局带、侧栏、大纲、字号与间距，正文加幅度有限。

| 视口 | 布局带 | 侧栏 | 文档容器 | 正文 | 右侧大纲 | 正文字号 |
|---|---|---|---|---|---|---|
| 1280 | 90rem | 17rem | 992px | 672px | 256px | 16px |
| 1600 | 90rem | 17rem | 1104px | 688px | 256px | 16px |
| 1920 | 100rem | 19rem | 1248px | **768px** | 288px | 16px |
| 2240 | 118rem | 21rem | 1408px | **864px** | 320px | 17px |
| 2560 | 118rem | 21rem | 1408px | 864px | 320px | 17px |
| 2880 | 138rem | 23rem | 1792px | **1024px** | 352px | 18px |
| 3440 | 160rem | 25rem | 1984px | **1088px** | 384px | 18px |

断点：`≥110rem` (1760px)、`≥140rem` (2240px)、`≥180rem` (2880px)、`≥210rem` (3360px)。

**两个必须记住的坑**：

1. **特异性**。官方 `.VPDoc` / `.VPFeatures` 是 scoped 样式，实际选择器带 `[data-v-xxx]`，特异性 (0,4,0)。本站覆盖必须写成 `.VPDoc.VPDoc.VPDoc ...` 才压得过，否则会被官方规则盖回去——第一次只写两重时，`.content-container` 的 `max-width` 完全没生效（实测仍是 688px）。

2. **不能用 flex `gap` 放大卡片间距**。官方 `.VPFeatures .items` 是 `display: flex` + `width: calc(100% / 3)`，靠 `.items { margin: -0.5rem }` 与 `.item { padding: 0.5rem }` 互相抵消实现间距。flex `gap` 是**额外占宽**的：三个 33.33% 的 item 再加两个 gap 就超过 100%，第三个被挤到下一行，**3 列变 2 列**。正确做法是同步放大负 margin 与 padding（`.items { margin: -0.75rem }` + `.item { padding: 0.75rem }`）。

**首页特性卡片实测**（24 张卡）：

| 视口 | 列数 | 容器宽 | 单卡宽 |
|---|---|---|---|
| 1280 | 3 | 1132px | 383px |
| 1920 | 3 | 1344px | 456px |
| 2240 | 3 | 1536px | 523px |
| 2880 | 3 | 1728px | 587px |

卡片容器 `.VPFeatures .container`（官方固定 72rem）也随档位放大到 84/96/108rem。

### 9.5 一个误判与纠正

中途我曾把 `.VPHomeHero` 判定为"V1 类名，V2 已改为 `.VPHero`，整块 127 行从未生效"，并据此改写。**这是错的**——V2 里 `VPHomeHero.vue` 是一个包装器，内部渲染 `<VPHero class="VPHomeHero">`，所以 DOM 上**同时存在** `.VPHomeHero`（外层）与 `.VPHero`（内层）两个类。已回退，保留 `.VPHomeHero` 写法并补充说明注释。

教训：VitePress 2 保留了 `VPHomeHero.vue` / `VPHomeFeatures.vue` 等 V1 同名组件文件，但 DOM 类名未必一致；判定类名是否失效必须查**实际渲染的 DOM**，不能只看文件名或组件源码里的单个 `class=` 字符串。

### 9.6 验证

- 超宽屏 7 档（1280→3440）布局实测全部符合预期（见 9.4 表格）。
- 首页特性卡片 7 档均为 3 列，容器与单卡宽度随视口放大。
- 回归：主题切换动画中导航可点击跳转、覆盖层 `pointer-events: none`、控制台零错误；窄屏菜单 844px 可跳转；搜索弹层 1900px 输入框可见；Hero 实测 `.VPHomeHero` 与 `.VPHero` 同时存在。
- 对比度：2560px × 明暗主题 × 4 页扫描，普通文字低对比度项归零，仅剩 4 项上游 Catppuccin 浅色语法色。
- `tsc --noEmit --composite false --incremental false` 仍为 5 个既有无关错误；`git diff --check` 干净。

### 9.7 关于本地构建

`npm run docs:build` 在本地会 OOM（VitePress 构建这个规模的站点需要超过 Node 默认 4GB 堆）。CI 上已有 `NODE_OPTIONS: '--max-old-space-size=10240'` 覆盖，所以 CI 能过。本地如需构建需自行加 `NODE_OPTIONS=--max-old-space-size=10240`。
