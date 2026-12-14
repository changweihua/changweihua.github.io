# VitePress 组件换新样式：完整迁移方案

> 配套文档：`zh-CN/manual/ui-premium-guide.md`（四篇掘金文章消化后的设计规范）
>
> 目标：把站点内散落的卡片、按钮、玻璃层、动效统一到一套可复用 token + 工具类，不重写组件逻辑，只替换视觉与交互层。
>
> 生成日期：2026-12-11

---

## 0. 结论先行

**不要逐组件硬改 CSS。** 先建基础层（`premium-ui.css` 里加 token 和工具类），再让组件消费这一层。原因：站内 100+ 组件里大量重复 `border-radius / box-shadow / transition: all 0.3s`，逐个改会制造新的不一致。

迁移顺序固定：

```
基础 token/工具类 → 按钮族 → 卡片族 → 玻璃展示组件 → 反馈/浮层 → 物理动效 → 清理旧样式
```

**已完成**（上一轮改动）：导航搜索按钮、导航菜单、`VPButton`、文档页引言块、表格行 hover、reduced-motion 降级。本方案覆盖剩余部分。

---

## 1. 现状盘点：按模式分组，不按文件逐个看

| 组 | 组件（路径） | 当前状态 | 迁移动作 |
|---|---|---|---|
| **A. 官方控件** | `VPNavBarSearchButton`、`VPNavBarMenuLink`、`VPButton`、`.vp-doc .custom-block` | 已接入连续曲率 + 按压回弹 | 保持；只在 token 层统一参数 |
| **B. 文章卡片族** | `src/components/ArticleCard.vue`、`CardListView.vue`、`AnimationCardList.vue` | 12px 普通圆角、硬编码阴影、已有跟随鼠标 ripple | 换 squircle + 玻璃面 token；**保留 ripple 逻辑**，只统一参数 |
| **C. 链接/展示卡片** | `HrefCard.vue`、`GalleryCard.vue`、`CarouselCard.vue`、`LiquidMetaCard.vue`、`CursorShineCards.vue`、`HoverableCard.vue` | 8~12px 圆角、颜色写死、hover 方式各异 | 套 `.premium-surface` + `.premium-squircle`，移除硬编码 |
| **D. 按钮族** | `CaptchaButton.vue`、`CopyOrDownloadAsMarkdownButtons.vue`、`Sponsor.vue`、`ArticleFooter.vue`、`DocAfter.vue`、`Guidance.vue` | `#409eff` / `#66b1ff` 等固定色、4px 圆角、无按压物理感 | 换 `.premium-press` + 品牌 token + squircle |
| **E. 玻璃展示组件** | `LiquidGlass.vue`、`LiquidCard.vue`、`LiquidLogin.vue`、`MagicCard.vue` | 自带完整玻璃实现，但大量浅色硬编码、部分有 fixed 后代 | **不重写**，改用 token 覆盖颜色；只修陷阱 |
| **F. 反馈/占位** | `CSkeleton.vue`、`CEmpty.vue`、`PlaceHolder.vue`、`CSpin.vue`、`BouncingLoading.vue` 等 | `#f0f0f0` 写死，深浅色不跟随 | 换语义变量；骨架屏严格等高（防跳动） |
| **G. 浮层/指针** | `FloatingMenu.vue`、`NoticeBar.vue`、`CTooltip.vue`、`PageCursor.vue`、`MouseFollower.vue` | 圆形按钮、固定定位、无阻尼 | 加弹簧跟随；**严禁给 fixed 祖先加 filter** |
| **H. 数字/时间线** | `VisitsPanel.vue`、`DacingNumber.vue`、`SnakeTimeline.vue`、`Timeline.vue` | 数字变化生硬、入场动画各自为政 | 数字末尾 ease-out；卡片堆叠露边 |
| **I. 头像/品牌** | `src/components/SuperellipseAvatar.tsx`、`Logo.vue`、`HeroLogo.vue` | SVG 超椭圆已存在，默认 n=3.5 | 默认 n 对齐 4，与 CSS squircle 视觉一致 |

> 目录里还有其他演示/实验组件（Loader、Lottie、ThreeTree 等）。它们不是用户视觉焦点，按文档「判断标准」原则**不迁移**。

---

## 2. 第一步：建立统一基础层

在 `.vitepress/theme/styles/premium-ui.css` 的 `:root` / `:root.dark` 中追加 token，并新增工具类。所有后续组件只引用这些，不再写死颜色和阴影。

### 2.1 Token

```css
:root {
  /* 表面 */
  --premium-surface-bg: color-mix(in srgb, var(--vp-c-bg-soft) 88%, transparent);
  --premium-surface-border: color-mix(in srgb, var(--vp-c-divider) 75%, transparent);
  --premium-surface-sheen: linear-gradient(135deg, rgba(255,255,255,.2), rgba(255,255,255,0) 46%);
  --premium-surface-shadow: 0 1px 2px rgba(15,23,42,.04), 0 10px 28px -16px rgba(15,23,42,.28);
  /* 圆角：squircle 比普通圆角观感更方，数值加大一档 */
  --premium-radius-card: 18px;
  --premium-radius-control: 12px;
  --premium-radius-pill: 999px;
  /* 运动 */
  --premium-ease: cubic-bezier(.22, 1, .36, 1);
  --premium-press-ease: cubic-bezier(.34, 1.45, .64, 1); /* y>1 = 回弹过冲 */
  --premium-duration: .26s;
}

:root.dark {
  --premium-surface-sheen: linear-gradient(135deg, rgba(255,255,255,.07), rgba(255,255,255,0) 46%);
  --premium-surface-shadow: 0 1px 2px rgba(0,0,0,.2), 0 12px 30px -16px rgba(0,0,0,.75);
}
```

### 2.2 工具类

```css
/* 连续曲率：Chromium 下 squircle 关键字会回落到默认值，必须并列 superellipse(4) */
@supports (corner-shape: squircle) or (corner-shape: superellipse(4)) {
  .premium-squircle {
    corner-shape: squircle;
    corner-shape: superellipse(4);
    border-radius: var(--premium-radius-card);
  }
}

.premium-squircle--control { border-radius: var(--premium-radius-control); }
.premium-squircle--pill { border-radius: var(--premium-radius-pill); }

/* 玻璃面：自建渐变供高光层使用，不依赖背景图片 */
.premium-surface {
  position: relative;
  background-image: var(--premium-surface-sheen);
  background-color: var(--premium-surface-bg);
  border: 1px solid var(--premium-surface-border);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.36),
    var(--premium-surface-shadow);
}
:root.dark .premium-surface {
  box-shadow: inset 0 1px 0 rgba(255,255,255,.08), var(--premium-surface-shadow);
}

/* 按压回弹：按下缩、松手沿过冲曲线回弹 */
.premium-press {
  transition:
    transform var(--premium-duration) var(--premium-press-ease),
    box-shadow var(--premium-duration) var(--premium-ease);
}
.premium-press:hover {
  transform: translateY(-2px) scale(1.015);
  box-shadow: 0 10px 24px -8px color-mix(in srgb, var(--vp-c-brand-1) 35%, transparent);
}
.premium-press:active {
  transform: scale(.96);
  transition-duration: .08s;
}

/* 骨架屏：与真实内容等高、同圆角，杜绝 CLS */
.premium-skeleton {
  background: var(--vp-c-bg-soft);
  border-radius: inherit;
}

@media (prefers-reduced-motion: reduce) {
  .premium-press, .premium-press:hover, .premium-press:active { transition: none; transform: none; }
}
```

---

## 3. 逐组件改造清单

### P0 — 按钮与卡片（用户高频触点，优先）

| 组件 | 当前问题 | 具体改动 | 风险 / 注意 |
|---|---|---|---|
| `CaptchaButton.vue` | `#409eff` 硬编码、4px 圆角、无过渡 | 根 `button` 加 `premium-press premium-squircle--control premium-surface`；颜色改 `var(--vp-c-brand-1)`；disabled 用 `opacity:.55; cursor:not-allowed`，不参与 hover | 倒计时期间禁用按压动画，避免「点了没反应」 |
| `CopyOrDownloadAsMarkdownButtons.vue` | 按钮间隔手工调 | 同按钮工具类；组间距用 `gap`，不要 `margin-left` | 复制成功提示不要做烟花，保持克制 |
| `Sponsor.vue`、`Guidance.vue`、`ArticleFooter.vue`、`DocAfter.vue` | 按钮样式分散 | 统一 `.premium-press`；主按钮用品牌色，次按钮用 `--premium-surface` | CTA 是焦点，值得 squircle |
| `ArticleCard.vue` | 12px 圆角、硬编码阴影；已有 ripple | 卡片加 `premium-surface premium-squircle`；移除 `box-shadow: 0 13px 10px -7px`；ripple 参数改为触点起点 + 240ms ease-out | **保留现有 ripple JS**，它已符合「波纹跟随手指」；只改 CSS 参数 |
| `CardListView.vue` / `AnimationCardList.vue` | 卡片容器圆角与图片圆角分离 | 图片圆角改 `inherit`，容器 overflow hidden 统一裁切；stagger 延迟保留 | squircle 裁切依赖 `overflow:hidden`，别删 |
| `HrefCard.vue` | 8px 圆角、hover 变黄 | 换工具类；hover 从「变黄」改为「边框提亮 + 轻上浮」，文字颜色不变 | 文档内卡片，可读性优先 |

### P1 — 玻璃展示组件与反馈

| 组件 | 当前问题 | 具体改动 | 风险 / 注意 |
|---|---|---|---|
| `LiquidGlass.vue` | 全浅色 Tailwind 硬编码（`bg-white/60` 等），深浅色不跟随 | 用 `--premium-surface-*` 替换颜色；保留其多层结构；按钮 `hover:scale-105` 改为 `.premium-press` | 这是演示组件，允许保留独立视觉，但颜色必须走 token |
| `LiquidCard.vue`、`LiquidLogin.vue` | 已有 SVG 折射滤镜、硬编码壁纸背景 | 只替换颜色 token 与 `border-radius`；`feDisplacementMap` 保留 | 这类组件自带 SVG filter，性能重；**不要再加 backdrop-filter** |
| `MagicCard.vue` | `::before/::after` 边框发光动画，6px 圆角 | 两个伪元素同步加 squircle + 半径加大；补 reduced-motion 关闭旋转 | 动画绕中心旋转，圆角变化不会破坏布局 |
| `CursorShineCards.vue`、`HoverableCard.vue` | 指针高亮从中心起 | 高亮起点改为真实 pointer 坐标（参考 ArticleCard 的 `getBoundingClientRect`） | 高亮层必须 `pointer-events:none` |
| `CSkeleton.vue` | `#f0f0f0` 写死，4px 圆角 | `.premium-skeleton`；闪烁动画尊重 reduced-motion | **占位高度必须与真实内容一致**，这是防跳动的硬要求 |
| `CEmpty.vue`、`PlaceHolder.vue` | 空状态无层次 | 套 `.premium-surface`，文案用 `--vp-c-text-2` | 空状态不是焦点，弱处理即可 |

### P2 — 浮层、指针与动效

| 组件 | 当前问题 | 具体改动 | 风险 / 注意 |
|---|---|---|---|
| `FloatingMenu.vue` | 圆形按钮 + `transform` 展开，无阻尼 | 保留 DOM；展开/收起用 spring 曲线；若改成底部抽屉，加「半屏停留」决策点 | **fixed 定位祖先禁止 filter / backdrop-filter**，否则弹出菜单被关进小盒子 |
| `NoticeBar.vue`、`CTooltip.vue` | 小浮层硬编码背景 | 套 `.premium-surface`，12px squircle；入场 `opacity + translateY(4px)` 160ms | 浮层不能挡住正文交互，`pointer-events` 检查 |
| `PageCursor.vue`、`MouseFollower.vue` | 直接跟随或 CSS 平滑跟随 | 改成弹簧求解：`x += (target - x) * k`，`v = (v + (target-x)*stiffness) * damping`，每帧 rAF | 低性能设备降级为直接跟随 |
| `VisitsPanel.vue`、`DacingNumber.vue` | 数字直接跳变 | 最后 200ms ease-out 减速；数字容器固定宽度避免抖动 | 统计数字不是高频焦点，动效要克制 |
| `SnakeTimeline.vue`、`Timeline.vue` | 卡片一次性出现 | 划走后露出下层卡片一条边，暗示还有内容 | 仅用于引导，不要在纯数据页滥用 |

### P3 — 清理与收口

- 删除被工具类替代的散落 `border-radius / box-shadow / transition: all 0.3s`。
- 全站搜索并替换硬编码色：`#409eff`、`#66b1ff`、`#f0f0f0`、`#f2f8f9`、`bg-white/xx`。
- 保留 `SuperellipseAvatar.tsx` 的 SVG 实现，只把默认 `n` 从 3.5 改为 4，与 CSS squircle 对齐；不需要用 CSS 替换它。
- 所有新样式集中在 `premium-ui.css`，组件里只留布局，不留视觉常量。

---

## 4. 代码模板：组件怎么消费基础层

### 卡片

```vue
<article class="premium-surface premium-squircle premium-press article-card">
  <slot />
</article>
```

```css
.article-card { padding: 20px; overflow: hidden; }
.article-card:hover { /* 只写布局变化，不写颜色和阴影 */ }
```

### 按钮

```vue
<button class="premium-surface premium-press premium-squircle premium-squircle--control">
  <slot />
</button>
```

disabled 状态单独写，不要让 `.premium-press` 生效：

```css
button:disabled { opacity: .55; cursor: not-allowed; transform: none !important; }
```

### 波纹跟随触点（复用现有逻辑）

`ArticleCard.vue` 已实现 `pointerdown/mousemove → getBoundingClientRect → 写 left/top`。提取为 composable `usePremiumRipple(el)`，其他卡片直接调用；不要每个组件重写一遍。

---

## 5. 硬性规则（违反就会出 bug）

1. **禁止给 `position: fixed` 元素的祖先加 `filter` / `backdrop-filter`。** 会建立包含块，把搜索弹层、移动菜单关进 64px 导航栏里。要毛玻璃只加在伪元素或叶子控件上。
2. **`color-mix()` 是颜色，不是图片。** 不能作为 `background-image` 的最后一层；底色必须放 `background-color`。
3. **Chromium 的 `corner-shape: squircle` 会算成默认值。** 必须并列 `corner-shape: superellipse(4)`，并把 `@supports` 写成 `(squircle) or (superellipse(4))`。
4. **官方 scoped 样式带 `data-v-*`。** 覆盖导航控件需要双类名选择器，如 `.VPNavBar .VPNavBarSearchButton.VPNavBarSearchButton`。
5. **深浅色都要过。** 深色高光减半、投影加黑；浅色保证文字对比度 ≥ 4.5:1。
6. **尊重 `prefers-reduced-motion`。** 所有 transform / rotate / 闪烁动画必须有关闭路径。
7. **克制。** 烟花只给点赞收藏；后台、数据页不加物理动效；骨架屏等高是刚需，比任何花哨动效都重要。

---

## 6. 验收清单

每完成一个阶段，用 dev + Playwright 验证（**不要跑本地 build**，本机 build 会卡在 client+server bundles）：

- [ ] 页面 200，标题、H1、目录、表格正常渲染
- [ ] 正文首屏引言块有玻璃质感，文字对比度足够
- [ ] 浅色 / 深色两套主题截图检查
- [ ] 导航点击、浏览器前进后退正常
- [ ] 按钮 hover / active 有回弹，disabled 无反馈
- [ ] 卡片圆角在 Chromium 计算值为 `superellipse(4)`
- [ ] 骨架屏与真实内容等高， loading 完成无布局跳动
- [ ] 搜索弹层在窄屏能展开，未被导航栏裁切
- [ ] 开启 reduced-motion 后所有 transform 动画停止
- [ ] 控制台 0 错误

---

## 7. 回滚策略

基础层是**纯新增文件 + 一行 import**，回滚只需：

1. 删除 `.vitepress/theme/styles/premium-ui.css`
2. 移除 `theme/index.ts` 中对应 import
3. 组件改造按 P0→P3 逆序回退（每阶段改动独立，互不依赖）

不要把工具类写进 `vitepress.ext.scss`——那个文件已有 1597 行，混进去会难以回退。
