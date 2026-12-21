<template>
  <div
    class="container"
    ref="palette"
  >
    <div
      v-if="items && items.length > 0"
      class="w-full grid grid-cols-1 gap-4 px-1 md:px-8 py-8 md:grid-cols-2 lg:grid-cols-3"
    >
      <div
        :class="`animate__animated animate__slideInUp animate__delay-${i * 2}s flex flex-col justify-center`"
        v-for="(item, i) in items"
        :key="item.link"
      >
        <article-card :item="item" />
      </div>
    </div>
    <CEmpty v-else />
  </div>
</template>

<script setup lang="ts">
  import { CardListItem } from './ArticleCard.vue'
  import CEmpty from '@vp/components/CEmpty.vue'

  withDefaults(
    defineProps<{
      items?: Array<CardListItem>
    }>(),
    {
      items: () => [],
    }
  )
</script>

<style lang="scss">
  .container {
    font-family: #{vars.$app-font-family};
  }
</style>
