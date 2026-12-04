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

  const enableTransitions = () =>
    'startViewTransition' in document && window.matchMedia('(prefers-reduced-motion: no-preference)').matches

  // VitePress 2 推荐：通过 `toggle-appearance` 注入接管默认外观开关，
  // 只负责写入过渡所需的 CSS 变量，动画本身交给伪元素 CSS。
  provide('toggle-appearance', ({ clientX, clientY }: MouseEvent) => {
    if (!inBrowser) return

    if (!enableTransitions()) {
      isDark.value = !isDark.value
      return
    }

    const x = (100 * clientX) / innerWidth
    const y = (100 * clientY) / innerHeight
    const maxRadius =
      (100 *
        Math.hypot(
          Math.max(clientX, innerWidth - clientX),
          Math.max(clientY, innerHeight - clientY)
        )) /
      (Math.hypot(innerWidth, innerHeight) / Math.SQRT2)

    document.documentElement.style.setProperty('--switch-x', `${x}%`)
    document.documentElement.style.setProperty('--switch-y', `${y}%`)
    document.documentElement.style.setProperty('--switch-r', `${maxRadius}%`)

    document.startViewTransition(async () => {
      isDark.value = !isDark.value
      await nextTick()
    })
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

  /* VitePress 2 外观切换：root 快照的圆形扩散 / 收缩 */
  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation: none;
    mix-blend-mode: normal;
  }

  ::view-transition-new(root) {
    animation: switch-appearance 300ms ease-in;
  }

  .dark::view-transition-new(root) {
    animation: none;
  }

  .dark::view-transition-old(root) {
    animation: switch-appearance 300ms ease-in reverse forwards;
    z-index: 1;
  }

  @keyframes switch-appearance {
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
    color: var(--vp-c-brand-3);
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
