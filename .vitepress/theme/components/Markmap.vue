<!-- .vitepress/theme/components/Markmap.vue -->
<template>
  <svg
    class="markmap-container"
    ref="containerRef"
  ></svg>
</template>

<script setup lang="ts">
  import { onMounted, watch, nextTick } from 'vue'
  import { useTemplateRef } from 'vue'
  import { parse } from '@markmap/parse'
  import { Markmap } from '@markmap/view'

  const props = defineProps<{
    content: string
  }>()

  const containerRef = useTemplateRef<SVGSVGElement>('containerRef')
  let mm: InstanceType<typeof Markmap> | null = null

  const render = () => {
    if (!containerRef.value) return
    const decoded = decodeURIComponent(props.content)
    const { root } = parse(decoded)
    if (mm) {
      mm.setTree(root)
    } else {
      mm = Markmap.create(containerRef.value, root, { zoom: false, pan: false })
    }
  }

  onMounted(render)
  watch(
    () => props.content,
    () => nextTick(render)
  )
</script>

<style scoped>
  .markmap-container {
    display: block;
    width: 100%;
    height: 500px;
    --mm-text: var(--vp-c-text-1);
    --mm-bg: var(--vp-c-bg-soft);
    --mm-link: var(--vp-c-brand-1);
  }
</style>
