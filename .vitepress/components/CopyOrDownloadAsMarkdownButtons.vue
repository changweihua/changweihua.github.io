<template>
  <div class="markdown-copy-buttons">
    <div class="markdown-copy-buttons-inner">
      <button
        ref="copyBtn"
        class="copy premium-surface premium-press premium-squircle--control"
        :disabled="copyState === 'pending'"
        :aria-busy="copyState === 'pending'"
        @click="copyMarkdown"
      >
        <span v-html="copyIcon"></span> {{ copyLabel }}
      </button>
      <button
        ref="downloadBtn"
        class="download premium-surface premium-press premium-squircle--control"
        :disabled="downloadState === 'pending'"
        :aria-busy="downloadState === 'pending'"
        @click="downloadMarkdown"
      >
        <span v-html="downloadIcon"></span> {{ downloadLabel }}
      </button>
    </div>
    <!-- 就地轻量反馈：读屏播报，不打断上下文；错误态保留更久并给出重试提示 -->
    <span class="sr-only" role="status" aria-live="polite">{{ statusMessage }}</span>
  </div>
</template>

<script setup lang="ts">
/** biome-ignore-all lint/correctness/noUnusedVariables: cuz it Vue o((>ω< ))o */
import { computed, ref, type Ref } from 'vue'
import { cleanUrl, downloadFile } from './utils'

//#region SVG Icons
const iconCheck =
	'<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-icon lucide-check"><path d="M20 6 9 17l-5-5"/></svg>'
const iconCopy =
	'<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-copy-icon lucide-copy"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>'
const iconDownload =
	'<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-download-icon lucide-download"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>'
const iconError =
	'<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="error"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>'
//#endregion

type ActionState = 'idle' | 'pending' | 'done' | 'error'
const copyState = ref<ActionState>('idle')
const downloadState = ref<ActionState>('idle')

// 四态：idle → pending → done/error → idle。
// 成功态 2s 回落，错误态 4s 回落——错误需要更长可感知窗口。
function settle(state: Ref<ActionState>, delay: number) {
	setTimeout(() => { state.value = 'idle' }, delay)
}

const copyIcon = computed(() => copyState.value === 'error' ? iconError : copyState.value === 'done' ? iconCheck : iconCopy)
const downloadIcon = computed(() => downloadState.value === 'error' ? iconError : downloadState.value === 'done' ? iconCheck : iconDownload)
const copyLabel = computed(() => ({
	idle: 'Copy as Markdown', pending: 'Copying…', done: 'Copied', error: '复制失败，重试'
})[copyState.value])
const downloadLabel = computed(() => ({
	idle: 'Download as Markdown', pending: 'Downloading…', done: 'Downloaded', error: '下载失败，重试'
})[downloadState.value])
const statusMessage = computed(() => {
	if (copyState.value === 'error') return '复制失败，请重试'
	if (copyState.value === 'done') return '已复制到剪贴板'
	if (downloadState.value === 'error') return '下载失败，请重试'
	if (downloadState.value === 'done') return '已下载 Markdown 文件'
	return ''
})

/** Copies markdown content from the current page to clipboard */
function copyMarkdown() {
	if (copyState.value === 'pending') return
	copyState.value = 'pending'
	const url = `${cleanUrl()}.md`
	fetch(url)
		.then((response) => {
			if (!response.ok) throw new Error(`HTTP ${response.status}`)
			return response.text()
		})
		.then((text) => navigator.clipboard.writeText(text))
		.then(() => {
			copyState.value = 'done'
			settle(copyState, 2000)
		})
		.catch((error) => {
			console.error('Error copying markdown:', error)
			copyState.value = 'error'
			settle(copyState, 4000)
		})
}

/** Downloads markdown content from the current page as a file */
function downloadMarkdown() {
	if (downloadState.value === 'pending') return
	downloadState.value = 'pending'
	const cleanedUrl = cleanUrl()
	const url = `${cleanedUrl}.md`
	fetch(url)
		.then((response) => {
			if (!response.ok) throw new Error(`HTTP ${response.status}`)
			return response.text()
		})
		.then((text) => {
			downloadFile(`${cleanedUrl.split('/').pop()}.md`, text, 'text/markdown')
			downloadState.value = 'done'
			settle(downloadState, 2000)
		})
		.catch((error) => {
			console.error('Error downloading markdown:', error)
			downloadState.value = 'error'
			settle(downloadState, 4000)
		})
}
</script>

<style scoped>
.markdown-copy-buttons {
  width: 100%;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  margin-bottom: 16px;
}
.markdown-copy-buttons-inner {
  margin: 16px 0;
  display: flex;
  gap: 12px;
}
.markdown-copy-buttons button {
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
}
.markdown-copy-buttons button:hover:not(:disabled) {
  color: var(--vp-c-brand-1);
}
.markdown-copy-buttons img {
  vertical-align: middle;
}

/* 屏幕阅读器专用：视觉隐藏但可播报 */
.markdown-copy-buttons .sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
