<script setup lang="ts">
import { useData } from 'vitepress'
import { computed } from 'vue'
import { type Post } from '../../posts.data'
import { data } from '../../posts.data'
import { shuffle } from 'lodash-es'
import CPerformantEllipsis from '../../components/CPerformantEllipsis.vue'
import CSpace from '../../components/CSpace.vue'
import CSkeleton from '../../components/CSkeleton.vue'

const allPosts = data as unknown as Post[]

const { frontmatter, page } = useData()

// 当前页面的标签（确保为数组）
const currentTags = (frontmatter.value.tags as string[]) || []

// 随机取8条有封面图的文章（排除当前页）
const related = computed<Post[]>(() => {
  const currentUrl = `/${page.value.relativePath.replace(/\.md$/, '')}`

  // 筛选出有封面图且非当前页的文章
  const candidates = allPosts.filter(post => post.cover && post.url !== currentUrl)

  // 使用 lodash 的 shuffle 随机打乱，然后取前8条
  return shuffle(candidates).slice(0, 8)
})
</script>

<template>
  <div v-if="related.length" class="related-posts">
    <h2>随便看看</h2>
    <ul class="post-list">
      <li v-for="post in related" :key="post.url" class="post-item">
        <a :href="post.url"><CPerformantEllipsis>{{ post.title }}</CPerformantEllipsis></a>
      </li>
    </ul>
  </div>
  <CSpace v-else vertical>
    <CSkeleton height="40px" width="33%" />
    <CSkeleton height="40px" width="66%" :round="false" />
    <CSkeleton height="40px" round />
    <CSkeleton height="40px" circle />
  </CSpace>
</template>

<style scoped>
/* 完全照目录（VPDocAsideOutline .content）的结构：
   整块左侧 1px 分隔线 + 1rem 缩进，标题和列表都在分隔线右侧；
   标题样式复用 .outline-title，链接颜色/悬停与目录一致。 */
.related-posts {
  margin: 25px 0 5px;
  padding: 0 0 0 1rem;
  border-left: 1px solid var(--vp-c-divider);
}

.related-posts h2 {
  font-size: 0.875rem;
  line-height: 2.2857143;
  margin: 0;
  color: var(--vp-c-text-1);
  font-weight: 600;
}

.post-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.post-item {
  font-size: 0.8125rem;
  line-height: 2;
}

.post-item a {
  font-size: 0.875rem;
  text-decoration: none;
  color: var(--vp-c-text-2);
  transition: color 0.25s;
  display: block;
  line-height: 32px;
  padding: 0;
}

.post-item a:hover {
  color: var(--vp-c-brand-text);
}

.post-item a :deep(.c-performant-ellipsis) {
  font-size: 0.875rem;
  line-height: 32px;
  font-weight: 400;
}
</style>
