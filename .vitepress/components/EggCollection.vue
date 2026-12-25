<template>
  <div class="egg-collection">
    <p class="egg-progress">已发现 {{ found.length }} / {{ eggs.length }} 个彩蛋</p>
    <ul class="egg-list">
      <li v-for="egg in eggs" :key="egg.id" class="egg-item" :class="{ found: found.includes(egg.id) }">
        <span class="egg-name">{{ egg.name }}</span>
        <span class="egg-hint">{{ found.includes(egg.id) ? '已解锁' : egg.hint }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { activateEgg, eggs, foundEggs } from '../theme/eggs'

const found = ref<string[]>([])

onMounted(() => {
  found.value = foundEggs()
  // 发现本页本身就是彩蛋
  if (activateEgg('atlas')) {
    found.value = foundEggs()
  }
})
</script>

<style lang="scss" scoped>
.egg-collection {
  margin: 24px 0;

  .egg-progress {
    margin-bottom: 16px;
    font-size: 14px;
    color: var(--vp-c-text-2);
  }

  .egg-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;

    .egg-item {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 16px 18px;
      background: var(--premium-surface-bg);
      border: 1px solid var(--premium-surface-border);
      border-radius: var(--premium-radius-card);

      &.found {
        border-color: var(--vp-c-brand-1);

        .egg-name {
          color: var(--vp-c-brand-1);
        }
      }

      .egg-name {
        font-size: 15px;
        font-weight: 600;
        color: var(--vp-c-text-1);
      }

      .egg-hint {
        font-size: 12px;
        color: var(--vp-c-text-2);
      }
    }
  }
}
</style>
