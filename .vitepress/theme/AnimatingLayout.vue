<script setup lang="ts">
  import { computed, ref, watch, nextTick, provide, useSlots, onMounted } from 'vue'
  import { inBrowser, useData, useRouter } from 'vitepress'
  import DefaultTheme from 'vitepress/theme'
  import mediumZoom from 'medium-zoom'
  import { MediumZoom } from 'vitepress-component-medium-zoom'
  import 'vitepress-component-medium-zoom/style.css'
  import DocWithHash from './components/DocWithHash.vue'
  import { generateFingerprint } from '../src/sdk/fingerprint-sdk.ts'

  const { isDark } = useData()
  const slots = Object.keys(useSlots())

  const enableReveal = () =>
    inBrowser && window.matchMedia('(prefers-reduced-motion: no-preference)').matches

  let pendingDark: boolean | null = null
  let activeOverlay: HTMLDivElement | null = null
  let finishActive: (() => void) | null = null

  // 读取目标主题下的 --vp-c-bg；同步还原 class，不会产生额外绘制。
  const readThemeBg = (dark: boolean) => {
    const root = document.documentElement
    const previous = root.classList.contains('dark')
    root.classList.toggle('dark', dark)
    const bg = getComputedStyle(root).getPropertyValue('--vp-c-bg').trim()
    root.classList.toggle('dark', previous)
    return bg
  }

  const cancelActiveReveal = () => {
    finishActive?.()
  }

  const startReveal = (dark: boolean, x: number, y: number, radius: number) => {
    const overlay = document.createElement('div')
    overlay.className = 'theme-switch-overlay'
    overlay.setAttribute('aria-hidden', 'true')
    overlay.style.setProperty('--switch-x', `${x}%`)
    overlay.style.setProperty('--switch-y', `${y}%`)
    overlay.style.setProperty('--switch-r', `${radius}%`)
    const bg = readThemeBg(dark)
    if (bg) overlay.style.backgroundColor = bg

    let finished = false
    const finish = async () => {
      if (finished) return
      finished = true
      if (pendingDark !== null) {
        isDark.value = pendingDark
        pendingDark = null
        await nextTick()
      }
      overlay.remove()
      if (activeOverlay === overlay) {
        activeOverlay = null
        finishActive = null
      }
    }

    activeOverlay = overlay
    finishActive = () => void finish()
    document.body.appendChild(overlay)
    overlay.addEventListener('animationend', finish, { once: true })
    // animationend 在页面隐藏等场景可能不触发，按实际动画时长兜底收尾。
    const duration = getComputedStyle(overlay).animationDuration
    const durationMs = duration.endsWith('ms')
      ? Number.parseFloat(duration)
      : Number.parseFloat(duration) * 1000
    window.setTimeout(finish, durationMs + 120)
  }

  // VitePress 2 的 toggle-appearance 注入：只负责计算圆形过渡参数。
  // 这里不用 document.startViewTransition：它的伪元素树位于 top layer，
  // 动画期间会吞掉顶部导航的点击；改成 pointer-events: none 的覆盖层后，
  // 圆形扩散效果保留，导航与菜单仍可立即响应。
  provide('toggle-appearance', (event: MouseEvent) => {
    if (!inBrowser) return
    cancelActiveReveal()

    const nextDark = !isDark.value
    if (!enableReveal()) {
      isDark.value = nextDark
      return
    }

    const clientX = Number.isFinite(event?.clientX) ? event.clientX : innerWidth / 2
    const clientY = Number.isFinite(event?.clientY) ? event.clientY : innerHeight / 2
    const x = (100 * clientX) / innerWidth
    const y = (100 * clientY) / innerHeight
    const radius =
      (100 *
        Math.hypot(
          Math.max(clientX, innerWidth - clientX),
          Math.max(clientY, innerHeight - clientY)
        )) /
      (Math.hypot(innerWidth, innerHeight) / Math.SQRT2)

    pendingDark = nextDark
    startReveal(nextDark, x, y, radius)
  })

  // ---------- 客户端专用逻辑 ----------
  const setupMediumZoom = () => {
    mediumZoom('[data-zoomable]', {
      background: 'var(--vp-c-bg)',
      container: document.body
    })
  }

  onMounted(async () => {
    // 仅在浏览器环境执行
    if (!inBrowser) return

    // 1. 设置 medium zoom（首次加载）
    setupMediumZoom()

    // 2. 路由监听（用于页面切换后重新应用 zoom）
    const { route } = useRouter()
    const router = useRouter()

    watch(
      () => route.path,
      () => {
        nextTick(() => setupMediumZoom())
      }
    )

    router.onAfterPageLoad = function () {
      nextTick(() => setupMediumZoom())
    }

    // 3. 生成指纹（可选）
    const result = await generateFingerprint({
      canvas: true,
      audio: true,
      webgl: true,
      fonts: true,
      hardware: true
    })
    console.log(`${result.deviceId}`)
  })
</script>

<template>
  <!-- 模板部分保持不变 -->
  <div class="page-content">
    <DefaultTheme.Layout>
      <template
        v-for="(slotKey, slotIndex) in slots"
        :key="slotIndex"
        v-slot:[slotKey]
      >
        <slot :name="slotKey"></slot>
      </template>
    </DefaultTheme.Layout>
    <MediumZoom />
  </div>
</template>

<style lang="scss" scoped>
  .page-content {
    --r: clamp(3, (var(--num) - 99) * 999 + 29, 250);
    --g: clamp(6, (var(--num) - 100) * -999 + 67, 125);
    --b: clamp(12, (var(--num) - 100) * -999 + 54, 250);

    :deep(.markdown-copy-buttons) button:hover {
      color: rgb(var(--r) var(--g) var(--b));
    }

    :deep(.markdown-copy-buttons) {
      justify-content: center;
    }

    :deep(.markdown-copy-buttons-inner) {
      flex: 1;
      justify-content: space-around;

      button {
        font-size: 0;
      }

      button.copy::after {
        content: '复制';
        font-size: 16px;
      }

      button.download::after {
        content: '下载';
        font-size: 16px;
      }
    }
  }
</style>

<style>
  /* 视图过渡动画 */
  .vt-enter-active,
  .vt-leave-active {
    transition: all 0.4s cubic-bezier(0.22, 0.61, 0.36, 1);
  }

  .vt-enter-from {
    opacity: 0;
    transform: translateY(20px);
  }

  .vt-leave-to {
    opacity: 0;
    transform: translateY(-20px);
  }

  .vt-enter-to,
  .vt-leave-from {
    opacity: 1;
    transform: translateY(0);
  }

  /* 外观切换：非阻塞的圆形扩散覆盖层。
     pointer-events: none 保证动画期间顶部导航仍可点击；
     z-index 只负责压住页面内容，不参与命中测试。 */
  .theme-switch-overlay {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    pointer-events: none;
    clip-path: circle(0 at var(--switch-x, 50%) var(--switch-y, 50%));
    animation: theme-switch-reveal 300ms ease-in forwards;
    will-change: clip-path;
  }

  @keyframes theme-switch-reveal {
    from {
      clip-path: circle(0 at var(--switch-x, 50%) var(--switch-y, 50%));
    }
    to {
      clip-path: circle(var(--switch-r, 150%) at var(--switch-x, 50%) var(--switch-y, 50%));
    }
  }

  /* 动画效果 */
  .fade-enter-active,
  .fade-leave-active {
    transition: opacity 0.3s ease;
  }

  .fade-enter-from,
  .fade-leave-to {
    opacity: 0;
  }

  .slide-left-enter-active,
  .slide-left-leave-active,
  .slide-right-enter-active,
  .slide-right-leave-active {
    transition: all 0.4s cubic-bezier(0.55, 0, 0.1, 1);
  }

  .slide-left-enter-from {
    opacity: 0;
    transform: translateX(50px);
  }

  .slide-left-leave-to {
    opacity: 0;
    transform: translateX(-50px);
  }

  .slide-right-enter-from {
    opacity: 0;
    transform: translateX(-50px);
  }

  .slide-right-leave-to {
    opacity: 0;
    transform: translateX(50px);
  }

  .shade {
    position: fixed;
    width: 100%;
    height: 100vh;
    background-color: var(--vp-c-bg);
    z-index: 100;
    pointer-events: none;
    opacity: 0;
    transition: transform 0.5s ease-in-out;
    display: none;
  }

  .shade-active {
    display: block;
    opacity: 0;
    animation: shadeAnimation 0.5s ease-in-out;
  }

  .VPSwitchAppearance {
    width: 22px !important;
  }

  .VPSwitchAppearance .check {
    transform: none !important;
  }

  .circle {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    position: absolute;
    top: 50%;
    left: 50%;
    margin: -4px 0 0 -4px;
    pointer-events: none;
    mix-blend-mode: screen;
    z-index: 10;
    background-color: var(--vp-c-brand-1);
    box-shadow:
      0 0 8px 0 var(--vp-c-brand-2) inset,
      0 0 24px 0 var(--vp-c-brand-1),
      0 0 8px 0 color-mix(in srgb, var(--vp-c-brand-3) 60%, transparent);
  }

  @property --scroll-position {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }

  @property --scroll-position-delayed {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }

  @property --scroll-velocity {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }

  :root {
    animation: adjust-pos 3s linear both;
    animation-timeline: scroll();
  }
</style>
<style scoped>
  .custom-tips {
    position: absolute;
    width: 1em;
    height: 1em;
    margin-left: -0.5em;
    margin-top: -0.5em;
    left: 0;
    top: 0;
    transform: translate3d(var(--left, 50%), var(--top, 50%), 0);
  }
  .custom-tips-dot {
    position: absolute;
    inset: 0;
    display: flex;
    justify-content: center;
    align-items: center;
    opacity: 0;
    /* outline: 1px solid yellowgreen; */
    animation: custom-x 1s var(--d, 0s) linear forwards;
  }
  .custom-tips-dot::before {
    content: attr(emoji, '🎉');
    animation: custom-y 1s var(--d, 0s) cubic-bezier(0.56, -1.35, 0.85, 0.36) forwards;
  }
  .custom-num {
    position: absolute;
    left: 0;
    top: 0;
    display: flex;
    width: 2em;
    height: 2em;
    font-size: 2em;
    color: var(--vp-c-brand-text);
    justify-content: center;
    align-items: center;
    margin-left: -1em;
    margin-top: -2em;
    font-weight: bold;
    text-shadow: 4px 4px 0 var(--vp-c-brand-1);
    transform: translate3d(var(--left), var(--top), 0);
  }
  .custom-num::before {
    content: '+' attr(num);
    opacity: 0;
    animation: count-shark 1s var(--d, 0s);
  }
</style>
