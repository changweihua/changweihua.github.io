<template>
  <div ref="passEl" class="boarding-pass">
    <div class="pass-main">
      <div class="pass-header">
        <span class="brand">
          <svg class="brand-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M2.5 12.5 21 4l-5.5 16.5-3.8-6.2-5.8 2.2 2-4.8-5.4.8Z"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linejoin="round"
            />
          </svg>
          <span class="airline">CMONO AIRWAYS</span>
        </span>
        <span class="edition">ANNUAL EDITION</span>
      </div>

      <div class="pass-hero">
        <div class="hero-keyword">
          <span class="label">{{ year }} 年度关键词 · KEYWORD</span>
          <span class="keyword">{{ keyword || '—' }}</span>
        </div>
        <div class="route" aria-hidden="true">
          <span class="route-code mono">{{ prevYear }}</span>
          <span class="route-line">
            <span class="route-dot"></span>
            <span class="route-dash"></span>
            <svg class="route-plane" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.5 12.5 21 4l-5.5 16.5-3.8-6.2-5.8 2.2 2-4.8-5.4.8Z" />
            </svg>
            <span class="route-dash"></span>
            <span class="route-dot"></span>
          </span>
          <span class="route-code mono">{{ year }}</span>
        </div>
      </div>

      <div class="pass-grid">
        <div class="field">
          <span class="label">乘客 PASSENGER</span>
          <span class="value">{{ passenger }}</span>
        </div>
        <div class="field">
          <span class="label">航班 FLIGHT</span>
          <span class="value mono">{{ flight }}</span>
        </div>
        <div class="field">
          <span class="label">座位 SEAT</span>
          <span class="value mono">{{ seat }}</span>
        </div>
      </div>

      <div class="pass-barcode" aria-hidden="true">
        <div class="barcode-stripes">
          <i v-for="(w, i) in bars" :key="i" :style="{ width: `${w}px` }"></i>
        </div>
        <div class="barcode-meta mono">
          <span>{{ flight }} · {{ year }}</span>
          <span>NO. {{ year }}</span>
        </div>
      </div>
    </div>

    <div class="pass-stub">
      <div class="stub-body">
        <div class="stub-header">
          <span>存根 STUB</span>
          <span class="stub-flight mono">{{ year }}</span>
        </div>
        <div class="stub-stats">
          <div v-for="stat in stats" :key="stat.label" class="stub-stat">
            <span class="label">{{ stat.label }}</span>
            <span class="value">{{ stat.value }}</span>
          </div>
        </div>
        <button class="export-btn" type="button" :disabled="exporting" @click="exportPng">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>{{ exporting ? '生成中…' : '导出 PNG' }}</span>
        </button>
      </div>
      <span class="stub-side mono" aria-hidden="true">BOARDING PASS</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    year: number | string
    passenger?: string
    flight?: string
    seat?: string
    keyword?: string
    stats?: Array<{ label: string; value: string }>
  }>(),
  {
    passenger: '常伟华',
    seat: '26A',
    keyword: '',
    stats: () => []
  }
)

const passEl = ref<HTMLElement | null>(null)
const exporting = ref(false)

const year = computed(() => String(props.year))
const prevYear = computed(() => {
  const n = Number(year.value)
  return Number.isFinite(n) ? String(n - 1) : 'PREV'
})
const flight = computed(() => props.flight ?? `CMONO-${year.value}`)

// 确定性伪随机条纹：页面 DOM 与导出 Canvas 共用同一组数据
const bars = computed(() => {
  const src = `${flight.value}-${year.value}`
  let seed = 0
  for (let i = 0; i < src.length; i++) {
    seed = (seed * 31 + src.charCodeAt(i)) >>> 0
  }
  const list: number[] = []
  for (let i = 0; i < 64; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0
    list.push([2, 2, 3, 4, 6][(seed >>> 16) % 5])
  }
  return list
})

// —— Canvas 手绘导出（不引第三方库，颜色取当前主题 token） ——
function token(name: string): string {
  const el = passEl.value
  if (!el) return '#333'
  return getComputedStyle(el).getPropertyValue(name).trim() || '#333'
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const FONT_SANS = '"PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif'
const FONT_MONO = 'Consolas, "JetBrains Mono", monospace'

function drawPass(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const text1 = token('--vp-c-text-1') || '#222'
  const text2 = token('--vp-c-text-2') || '#666'
  const brand = token('--vp-c-brand-1') || '#3451b2'
  const soft = token('--vp-c-bg-soft') || '#f6f6f7'
  const divider = token('--vp-c-divider') || '#e2e2e3'

  const stubW = 340
  const splitX = W - stubW
  const brand2 = token('--vp-c-brand-2') || brand

  // 卡底（浅纸色，与挖孔露出的页面背景色拉开对比）
  ctx.fillStyle = soft
  roundRect(ctx, 4, 4, W - 8, H - 8, 28)
  ctx.fill()

  // 内部装饰统一限制在圆角裁剪区内，避免直角溢出圆角
  ctx.save()
  roundRect(ctx, 4, 4, W - 8, H - 8, 28)
  ctx.clip()
  const topGrad = ctx.createLinearGradient(4, 0, W - 4, 0)
  topGrad.addColorStop(0, brand)
  topGrad.addColorStop(1, brand2)
  ctx.fillStyle = topGrad
  ctx.fillRect(4, 4, W - 8, 10)

  // 存根淡底
  ctx.globalAlpha = 0.28
  ctx.fillStyle = divider
  ctx.fillRect(splitX, 14, stubW - 14, H - 28)
  ctx.globalAlpha = 1
  ctx.restore()

  // 主区 / 存根 撕线
  ctx.setLineDash([8, 8])
  ctx.strokeStyle = divider
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(splitX, 28)
  ctx.lineTo(splitX, H - 28)
  ctx.stroke()
  ctx.setLineDash([])

  // 外框描边（随后被挖孔截断）
  ctx.strokeStyle = divider
  ctx.lineWidth = 2
  roundRect(ctx, 4, 4, W - 8, H - 8, 28)
  ctx.stroke()

  // 票根挖孔：用 destination-out 把圆孔擦成真透明（卡片外不会产生白色像素），
  // 再在卡片圆角裁剪区内描内凹半圆弧，保证弧线外侧没有悬空描边
  const rHole = 20
  const holes: Array<{ cy: number; start: number; end: number }> = [
    { cy: 4, start: 0, end: Math.PI },
    { cy: H - 4, start: Math.PI, end: Math.PI * 2 }
  ]

  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  for (const h of holes) {
    ctx.beginPath()
    ctx.arc(splitX, h.cy, rHole, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  ctx.save()
  roundRect(ctx, 4, 4, W - 8, H - 8, 28)
  ctx.clip()
  for (const h of holes) {
    ctx.beginPath()
    ctx.arc(splitX, h.cy, rHole, h.start, h.end, false)
    ctx.globalAlpha = 0.5
    ctx.strokeStyle = text2
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  ctx.restore()

  // 抬头
  ctx.fillStyle = brand
  ctx.font = `700 26px ${FONT_SANS}`
  ctx.fillText('✈  CMONO AIRWAYS', 56, 82)
  ctx.font = `600 16px ${FONT_MONO}`
  const edition = 'ANNUAL EDITION'
  const ew = ctx.measureText(edition).width
  ctx.strokeStyle = brand
  ctx.lineWidth = 1.5
  roundRect(ctx, splitX - ew - 88, 58, ew + 32, 32, 16)
  ctx.stroke()
  ctx.fillText(edition, splitX - ew - 72, 80)

  // 关键词主视觉
  ctx.fillStyle = text2
  ctx.font = `16px ${FONT_SANS}`
  ctx.fillText(`${year.value} 年度关键词 · KEYWORD`, 56, 138)
  ctx.fillStyle = brand
  ctx.font = `700 68px ${FONT_SANS}`
  ctx.fillText(props.keyword || '—', 56, 214)

  // 航线装饰
  const routeY = 192
  ctx.font = `700 30px ${FONT_MONO}`
  ctx.fillStyle = text1
  ctx.textAlign = 'right'
  ctx.fillText(prevYear.value, splitX - 310, routeY + 10)
  ctx.textAlign = 'left'
  ctx.fillText(year.value, splitX - 128, routeY + 10)
  ctx.strokeStyle = divider
  ctx.setLineDash([6, 6])
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(splitX - 290, routeY)
  ctx.lineTo(splitX - 150, routeY)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = brand
  ctx.font = `24px ${FONT_SANS}`
  ctx.fillText('✈', splitX - 228, routeY + 8)

  // 字段
  const fields: Array<[string, string, boolean]> = [
    ['乘客 PASSENGER', props.passenger ?? '', false],
    ['航班 FLIGHT', flight.value, true],
    ['座位 SEAT', props.seat ?? '', true]
  ]
  fields.forEach(([label, value, mono], i) => {
    const x = 56 + i * 300
    ctx.fillStyle = text2
    ctx.font = `15px ${FONT_SANS}`
    ctx.fillText(label, x, 276)
    ctx.fillStyle = text1
    ctx.font = `600 28px ${mono ? FONT_MONO : FONT_SANS}`
    ctx.fillText(value, x, 316)
  })

  // 条形码（与页面同一组条纹）
  const barTop = 350
  let bx = 56
  for (const w of bars.value) {
    const scale = 1.3
    const bw = w * scale
    if (bx + bw > splitX - 56) break
    ctx.fillStyle = text1
    ctx.fillRect(bx, barTop, bw, 62)
    bx += bw + 5
  }
  ctx.fillStyle = text2
  ctx.font = `17px ${FONT_MONO}`
  ctx.fillText(`${flight.value} · ${year.value}`, 56, barTop + 96)
  const noText = `NO. ${year.value}`
  ctx.fillText(noText, splitX - 56 - ctx.measureText(noText).width, barTop + 96)

  // 存根
  ctx.fillStyle = brand
  ctx.font = `700 22px ${FONT_SANS}`
  ctx.fillText('存根 STUB', splitX + 36, 82)

  ;(props.stats ?? []).slice(0, 4).forEach((stat, i) => {
    const y = 146 + i * 78
    ctx.fillStyle = text2
    ctx.font = `15px ${FONT_SANS}`
    ctx.fillText(stat.label, splitX + 36, y)
    ctx.fillStyle = text1
    ctx.font = `600 24px ${FONT_SANS}`
    ctx.fillText(stat.value, splitX + 36, y + 36)
  })

  ctx.fillStyle = text2
  ctx.font = `14px ${FONT_MONO}`
  ctx.fillText('KEEP THIS TICKET', splitX + 36, H - 52)
}

async function exportPng() {
  if (!passEl.value) return
  exporting.value = true
  try {
    const W = 1400
    const H = 520
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawPass(ctx, W, H)

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    )
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${flight.value}-boarding-pass.png`
    a.click()
    URL.revokeObjectURL(url)
  } finally {
    exporting.value = false
  }
}
</script>

<style lang="scss" scoped>
.boarding-pass {
  position: relative;
  display: flex;
  margin: 24px 0;
  background: color-mix(in srgb, var(--vp-c-bg) 91%, var(--vp-c-text-1));
  border: 1px solid var(--premium-surface-border);
  border-radius: var(--premium-radius-card);
  box-shadow: var(--vp-premium-surface-shadow);
  overflow: hidden;
  transition:
    transform var(--premium-duration) var(--vp-premium-ease),
    box-shadow var(--premium-duration) var(--vp-premium-ease);

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1;
    height: 4px;
    background: linear-gradient(90deg, var(--vp-c-brand-1), var(--vp-c-brand-2));
  }

  &:hover {
    transform: translateY(-2px);
  }

  .mono {
    font-family: var(--vp-font-family-mono);
  }

  .label {
    font-size: 11px;
    color: var(--vp-c-text-2);
    letter-spacing: 0.05em;
  }
}

.pass-main {
  flex: 1;
  min-width: 0;
  padding: 24px 30px 22px;
}

.pass-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--vp-c-brand-1);
  }

  .brand-icon {
    width: 20px;
    height: 20px;
  }

  .airline {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.12em;
    white-space: nowrap;
  }

  .edition {
    padding: 3px 10px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.12em;
    white-space: nowrap;
    color: var(--vp-c-brand-1);
    border: 1px solid color-mix(in srgb, var(--vp-c-brand-1) 40%, transparent);
    border-radius: var(--premium-radius-pill);
  }
}

.pass-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px 24px;
  margin-top: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--vp-c-divider);

  .hero-keyword {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .keyword {
    font-size: 46px;
    line-height: 1.15;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: var(--vp-c-brand-1);
  }

  .route {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-bottom: 6px;
  }

  .route-code {
    font-size: 18px;
    font-weight: 700;
    color: var(--vp-c-text-1);
  }

  .route-line {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--vp-c-brand-1);
  }

  .route-dot {
    width: 6px;
    height: 6px;
    border: 1.5px solid var(--vp-c-brand-1);
    border-radius: 50%;
  }

  .route-dash {
    width: 14px;
    height: 1px;
    background: repeating-linear-gradient(
      90deg,
      var(--vp-c-divider) 0 3px,
      transparent 3px 6px
    );
  }

  .route-plane {
    width: 16px;
    height: 16px;
  }
}

.pass-grid {
  display: grid;
  grid-template-columns: repeat(3, auto);
  justify-content: space-between;
  gap: 16px 14px;
  margin-top: 18px;

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .value {
    font-size: 20px;
    font-weight: 600;
    color: var(--vp-c-text-1);
    white-space: nowrap;

    &.mono {
      font-size: 16px;
      letter-spacing: -0.02em;
    }
  }
}

.pass-barcode {
  margin-top: 22px;

  .barcode-stripes {
    display: flex;
    align-items: stretch;
    justify-content: space-between;
    height: 42px;
  }

  .barcode-stripes i {
    display: block;
    height: 100%;
    background: var(--vp-c-text-1);
    opacity: 0.85;
  }

  .barcode-meta {
    display: flex;
    justify-content: space-between;
    margin-top: 6px;
    font-size: 11px;
    color: var(--vp-c-text-2);
    letter-spacing: 0.08em;
  }
}

.pass-stub {
  position: relative;
  display: flex;
  width: 232px;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--vp-c-bg) 86%, var(--vp-c-text-1));
  border-left: 1px dashed var(--vp-c-divider);

  &::before,
  &::after {
    content: '';
    position: absolute;
    left: -12px;
    z-index: 2;
    width: 24px;
    height: 24px;
    background: var(--vp-c-bg);
    border: 1px solid color-mix(in srgb, var(--vp-c-text-2) 28%, transparent);
    border-radius: 50%;
  }

  &::before {
    top: -12px;
  }

  &::after {
    bottom: -12px;
  }
}

.stub-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 24px 14px 20px 22px;
}

.stub-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  letter-spacing: 0.08em;

  .stub-flight {
    font-size: 11px;
    font-weight: 400;
    color: var(--vp-c-text-2);
  }
}

.stub-stats {
  flex: 1;
}

.stub-stat {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-bottom: 14px;

  .value {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--vp-c-text-1);
  }
}

.export-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  margin-top: 6px;
  padding: 8px 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  border: none;
  border-radius: var(--premium-radius-pill);
  cursor: pointer;
  transition:
    background-color var(--premium-duration) var(--vp-premium-ease),
    transform var(--premium-duration) var(--vp-premium-ease);

  svg {
    width: 15px;
    height: 15px;
  }

  &:hover:not(:disabled) {
    color: var(--vp-c-brand-1);
    background: color-mix(in srgb, var(--vp-c-brand-1) 20%, var(--vp-c-bg));
  }

  &:active:not(:disabled) {
    transform: scale(0.97);
  }

  &:focus-visible {
    outline: 2px solid var(--premium-focus-ring);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.stub-side {
  display: flex;
  align-items: center;
  padding: 20px 8px;
  font-size: 10px;
  letter-spacing: 0.24em;
  color: var(--vp-c-text-3);
  border-left: 1px solid color-mix(in srgb, var(--vp-c-divider) 60%, transparent);
  writing-mode: vertical-rl;
  user-select: none;
}

@media (max-width: 720px) {
  .pass-main {
    padding: 20px 20px 18px;
  }

  .pass-header .airline {
    font-size: 13px;
    letter-spacing: 0.08em;
  }

  .pass-header .edition {
    letter-spacing: 0.06em;
  }

  .pass-hero .keyword {
    font-size: 38px;
  }

  .boarding-pass {
    flex-direction: column;
  }

  .pass-grid {
    grid-template-columns: repeat(2, auto);
    justify-content: space-between;
  }

  .pass-stub {
    flex-direction: column;
    width: auto;
    border-top: 1px dashed var(--vp-c-divider);
    border-left: none;

    &::before,
    &::after {
      top: -12px;
    }

    &::before {
      left: -12px;
    }

    &::after {
      left: auto;
      right: -12px;
    }
  }

  .stub-body {
    padding: 18px 20px 20px;
  }

  .stub-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
    gap: 8px 12px;
  }

  .stub-stat {
    margin-bottom: 8px;
  }

  .stub-side {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .boarding-pass,
  .boarding-pass .export-btn {
    transition: none;
  }

  .boarding-pass:hover {
    transform: none;
  }
}
</style>
