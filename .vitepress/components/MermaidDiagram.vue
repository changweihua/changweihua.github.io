<template>
  <div class="mermaid-wrapper">
    <div
      v-if="!svg && !error"
      class="mermaid-loading"
    >
      Mermaid 图表加载中…
    </div>
    <pre
      v-if="error"
      class="mermaid-error"
      >{{ error }}</pre>
    <div
      v-show="svg && !error"
      :id="containerId"
      class="mermaid styled-mermaid"
      v-html="svg"
    ></div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref, useId, watch } from 'vue'
  import { useData } from 'vitepress'
  import type { MermaidConfig } from 'mermaid'
  import { darkMermaidConfig, lightMermaidConfig } from '../theme/mermaid-theme.ts'

  const props = defineProps<{
    id?: string
    graph: string
  }>()

  const { isDark, frontmatter } = useData()
  const svg = ref('')
  const error = ref('')
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const containerId = computed(() => props.id || `mermaid-${uid}`)

  let renderSeq = 0
  let renderChain: Promise<void> = Promise.resolve()

  // 模块级单例 Promise：mermaid 核心、logos 图标包、elk 布局只在首个图表真正出现时加载一次
  let mermaidModulePromise: Promise<typeof import('mermaid').default> | null = null

  function loadMermaid() {
    if (!mermaidModulePromise) {
      mermaidModulePromise = Promise.all([
        import('mermaid'),
        import('@iconify-json/logos'),
        import('@mermaid-js/layout-elk')
      ]).then(([{ default: mermaid }, { icons }, { default: elkLayouts }]) => {
        mermaid.registerIconPacks([
          {
            name: icons.prefix,
            icons
          }
        ])
        mermaid.registerLayoutLoaders(elkLayouts)
        return mermaid
      })
    }
    return mermaidModulePromise
  }

  function buildConfig(): MermaidConfig {
    const pageTheme = (frontmatter.value as Record<string, unknown>)?.mermaidTheme as string | undefined
    const themeConfig: MermaidConfig = isDark.value ? darkMermaidConfig : lightMermaidConfig

    return {
      look: 'handDrawn',
      handDrawnSeed: 2,
      startOnLoad: false,
      layout: 'elk',
      ...themeConfig,
      ...(pageTheme ? { theme: pageTheme as MermaidConfig['theme'] } : {}),
      securityLevel: 'loose',
      flowchart: { curve: 'basis', ...themeConfig.flowchart },
      logLevel: 'error',
      suppressErrorRendering: true
    }
  }

  async function doRender() {
    const currentSeq = ++renderSeq
    try {
      const mermaid = await loadMermaid()
      const code = decodeURIComponent(props.graph)
      mermaid.initialize(buildConfig())
      // 渲染用 id 每次递增，避免 mermaid 内部查找已存在的同名 SVG 容器导致二次渲染失败
      const renderId = `mermaid-svg-${uid}-${currentSeq}`
      const { svg: renderedSvg } = await mermaid.render(renderId, code)
      if (currentSeq === renderSeq) {
        svg.value = renderedSvg
        error.value = ''
      }
    } catch (err) {
      if (currentSeq === renderSeq) {
        error.value = `Mermaid 渲染失败：${err instanceof Error ? err.message : String(err)}`
        svg.value = ''
      }
    }
  }

  function scheduleRender() {
    // 串行执行渲染队列，避免 mermaid.initialize 全局配置并发互相覆盖
    renderChain = renderChain.then(doRender).catch(() => {})
  }

  onMounted(scheduleRender)

  watch(
    () => [props.graph, isDark.value, frontmatter.value?.mermaidTheme] as const,
    () => {
      if (svg.value) scheduleRender()
    }
  )
</script>

<style scoped>
  .mermaid-wrapper {
    margin: 16px 0;
  }

  .mermaid-loading {
    padding: 16px;
    color: var(--vp-c-text-2);
    font-size: 14px;
  }

  .mermaid-error {
    padding: 12px;
    border-radius: 6px;
    background: var(--vp-c-danger-soft);
    color: var(--vp-c-danger-1);
    white-space: pre-wrap;
    font-size: 13px;
  }
</style>
