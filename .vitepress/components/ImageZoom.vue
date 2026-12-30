<script setup lang="ts">
import { computed, useAttrs, watch } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import mediumZoom, { type Zoom, type ZoomOptions } from 'medium-zoom'

interface Props {
  options?: ZoomOptions
  widths?: number[]
}

const props = withDefaults(defineProps<Props>(), {
  widths: () => [400, 800, 1200, 1600]
})

const attrs = useAttrs()

let zoom: Zoom | null = null
function getZoom() {
  if (!zoom) zoom = mediumZoom(props.options)
  return zoom
}

function attachZoom(ref: Element | ComponentPublicInstance | null) {
  const img = ref as HTMLImageElement | null
  const zoomInstance = getZoom()
  if (img) zoomInstance.attach(img)
  else zoomInstance.detach()
}

watch(
  () => props.options,
  (options) => getZoom().update(options || {})
)

// ✅ 显式类型提取（也可在模板中直接用 as string）
const src = computed(() => attrs.src as string | undefined)
const alt = computed(() => attrs.alt as string | undefined)

function buildSrcset(baseName: string, format: string, widths: number[]): string {
  return widths.map(w => `/images/${baseName}-${w}w.${format} ${w}w`).join(', ')
}

const baseName = computed(() => {
  if (!src.value) return ''
  // SVG / 外链 / data URI 不生成位图 -Nw.webp 变体，直接走 <img> 原图，避免 <source> 指向 404
  if (!/\.(jpe?g|png|webp)$/i.test(src.value)) return ''
  if (/^(https?:)?\/\//i.test(src.value) || src.value.startsWith('data:')) return ''
  const fileName = src.value.split(/[\\/]/).pop() || ''
  const dotIndex = fileName.lastIndexOf('.')
  return dotIndex === -1 ? fileName : fileName.substring(0, dotIndex)
})

</script>

<template>
  <figure class="vp-image medium-zoom-image" data-zoomable>
    <picture class="vp-picture">
      <!-- WebP 主力：-Nw.webp 变体由 scripts/image-converter.ts 统一生成（4 档齐全，不放大）；SVG/外链不输出 source -->
      <source
        v-if="baseName"
        :srcset="buildSrcset(baseName, 'webp', props.widths)"
        type="image/webp"
      />
      <img
        :ref="attachZoom"
        :src="src"
        :alt="alt"
        class="vp-img medium-zoom-image"
        loading="lazy"
        decoding="async"
        data-zoomable
      />
    </picture>
  </figure>
</template>
