<!-- .vitepress/theme/components/Markmap.vue -->
<template>
  <div
    class="markmap-container"
    ref="containerRef"
  ></div>
</template>

<script setup lang="ts">
  import { onMounted, watch, nextTick } from 'vue'
  import { useTemplateRef } from 'vue'
  import { parse } from '@markmap/parse'
  import { Markmap } from '@markmap/view'

  const props = defineProps<{
    content: string
  }>()

  const containerRef = useTemplateRef<HTMLElement>('containerRef')
  let mm: InstanceType<typeof Markmap> | null = null

  const render = () => {
    if (!containerRef.value) return
    const decoded = decodeURIComponent(props.content)
    const { root } = parse(decoded)
    if (mm) {
      mm.setData(root)
    } else {
      mm = Markmap.create(containerRef.value, root)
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
    width: 100%;
    height: 500px;
  }
</style>
