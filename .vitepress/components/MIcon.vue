<script setup lang="ts">
import { VPIcon } from 'vitepress/theme'

// VitePress 2 的图标走内置 iconify 管线，SSR 阶段收集图标、构建期生成样式，
// 不再从外部服务拉取。保留 m-icon 的 width/height 接口，兼容既有调用点。
const props = withDefaults(
  defineProps<{
    icon: string | { svg: string }
    width?: string | number
    height?: string | number
  }>(),
  {
    width: undefined,
    height: undefined
  }
)

function toCssSize(value?: string | number) {
  if (value == null) return undefined
  return typeof value === 'number' ? `${value}px` : value
}
</script>

<template>
  <VPIcon
    :icon="props.icon"
    :style="{
      width: toCssSize(props.width),
      height: toCssSize(props.height)
    }"
  />
</template>
