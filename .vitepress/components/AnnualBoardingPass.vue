<template>
  <div ref="passEl" class="boarding-pass">
    <div class="pass-main">
      <div class="pass-header">
        <span class="airline">CMONO AIRWAYS</span>
        <span class="pass-title">年度登机牌 · BOARDING PASS</span>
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
          <span class="label">年度 YEAR</span>
          <span class="value mono">{{ year }}</span>
        </div>
        <div class="field">
          <span class="label">关键词 KEYWORD</span>
          <span class="value accent">{{ keyword || '—' }}</span>
        </div>
      </div>

      <div class="pass-barcode" aria-hidden="true">
        <div class="barcode-stripes"></div>
        <span class="barcode-text mono">{{ flight }} · {{ year }}</span>
      </div>
    </div>

    <div class="pass-stub">
      <div class="stub-header">存根 STUB</div>
      <div v-for="stat in stats" :key="stat.label" class="stub-stat">
        <span class="label">{{ stat.label }}</span>
        <span class="value">{{ stat.value }}</span>
      </div>
      <button class="export-btn" type="button" :disabled="exporting" @click="exportPng">
        {{ exporting ? '生成中…' : '导出 PNG' }}
      </button>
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
    keyword?: string
    stats?: Array<{ label: string; value: string }>
  }>(),
  {
    passenger: '常伟华',
    keyword: '',
    stats: () => []
  }
)

const passEl = ref<HTMLElement | null>(null)
const exporting = ref(false)

const year = computed(() => String(props.year))
const flight = computed(() => props.flight ?? `CMONO-${year.value}`)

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

function drawPass(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const text1 = token('--vp-c-text-1') || '#222'
  const text2 = token('--vp-c-text-2') || '#666'
  const brand = token('--vp-c-brand-1') || '#3451b2'
  const bg = token('--vp-c-bg') || '#fff'
  const soft = token('--vp-c-bg-soft') || '#f6f6f7'
  const divider = token('--vp-c-divider') || '#e2e2e3'

  // 卡底
  ctx.fillStyle = soft
  roundRect(ctx, 8, 8, W - 16, H - 16, 28)
  ctx.fill()
  ctx.strokeStyle = divider
  ctx.lineWidth = 2
  ctx.stroke()

  // 主区 / 存根 分割
  const stubW = 320
  const splitX = W - stubW
  ctx.setLineDash([10, 8])
  ctx.strokeStyle = divider
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(splitX, 28)
  ctx.lineTo(splitX, H - 28)
  ctx.stroke()
  ctx.setLineDash([])

  // 票根缺口
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.arc(splitX, 8 + 20, 18, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(splitX, H - 8 - 20, 18, 0, Math.PI * 2)
  ctx.fill()

  // 抬头
  ctx.fillStyle = brand
  ctx.font = '600 26px sans-serif'
  ctx.fillText('CMONO AIRWAYS', 56, 78)
  ctx.fillStyle = text2
  ctx.font = '22px sans-serif'
  ctx.fillText('年度登机牌 · BOARDING PASS', 56, 116)

  // 字段
  const fields: Array<[string, string, string]> = [
    ['乘客 PASSENGER', props.passenger ?? '', text1],
    ['航班 FLIGHT', flight.value, text1],
    ['年度 YEAR', year.value, text1],
    ['关键词 KEYWORD', props.keyword || '—', brand]
  ]
  fields.forEach(([label, value, color], i) => {
    const x = 56 + (i % 2) * 460
    const y = 190 + Math.floor(i / 2) * 110
    ctx.fillStyle = text2
    ctx.font = '18px sans-serif'
    ctx.fillText(label, x, y)
    ctx.fillStyle = color
    ctx.font = '600 34px sans-serif'
    ctx.fillText(value, x, y + 44)
  })

  // 条纹
  const barY = H - 120
  let bx = 56
  let seed = year.value.charCodeAt(0) * 7 + 13
  while (bx < splitX - 80) {
    seed = (seed * 31 + 7) % 97
    const w = 4 + (seed % 5) * 2
    ctx.fillStyle = text1
    ctx.fillRect(bx, barY, w, 46)
    bx += w + 6 + (seed % 4) * 2
  }
  ctx.fillStyle = text2
  ctx.font = '18px monospace'
  ctx.fillText(`${flight.value} · ${year.value}`, 56, barY + 76)

  // 存根
  ctx.fillStyle = brand
  ctx.font = '600 22px sans-serif'
  ctx.fillText('存根 STUB', splitX + 40, 78)
  ;(props.stats ?? []).slice(0, 5).forEach((stat, i) => {
    const y = 140 + i * 72
    ctx.fillStyle = text2
    ctx.font = '18px sans-serif'
    ctx.fillText(stat.label, splitX + 40, y)
    ctx.fillStyle = text1
    ctx.font = '600 24px sans-serif'
    ctx.fillText(stat.value, splitX + 40, y + 32)
  })
}

async function exportPng() {
  if (!passEl.value) return
  exporting.value = true
  try {
    const W = 1200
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
  display: flex;
  margin: 24px 0;
  background: var(--premium-surface-bg);
  border: 1px solid var(--premium-surface-border);
  border-radius: var(--premium-radius-card);
  box-shadow: var(--vp-premium-surface-shadow);
  overflow: hidden;

  .pass-main {
    flex: 1;
    padding: 24px 28px;

    .pass-header {
      display: flex;
      align-items: baseline;
      gap: 12px;
      margin-bottom: 20px;

      .airline {
        font-size: 16px;
        font-weight: 600;
        color: var(--vp-c-brand-1);
      }

      .pass-title {
        font-size: 12px;
        color: var(--vp-c-text-2);
      }
    }

    .pass-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px 24px;

      .field {
        display: flex;
        flex-direction: column;
        gap: 4px;

        .label {
          font-size: 11px;
          color: var(--vp-c-text-2);
          letter-spacing: 0.04em;
        }

        .value {
          font-size: 22px;
          font-weight: 600;
          color: var(--vp-c-text-1);

          &.mono {
            font-family: var(--vp-font-family-mono);
          }

          &.accent {
            color: var(--vp-c-brand-1);
          }
        }
      }
    }

    .pass-barcode {
      margin-top: 24px;

      .barcode-stripes {
        height: 42px;
        background: repeating-linear-gradient(
          90deg,
          var(--vp-c-text-1) 0 3px,
          transparent 3px 7px,
          var(--vp-c-text-1) 7px 12px,
          transparent 12px 16px
        );
        opacity: 0.85;
      }

      .barcode-text {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        color: var(--vp-c-text-2);
      }
    }
  }

  .pass-stub {
    position: relative;
    width: 220px;
    padding: 24px 20px;
    border-left: 1px dashed var(--vp-c-divider);

    &::before,
    &::after {
      content: '';
      position: absolute;
      left: -10px;
      width: 20px;
      height: 20px;
      background: var(--vp-c-bg);
      border: 1px solid var(--premium-surface-border);
      border-radius: 50%;
    }

    &::before {
      top: -11px;
    }

    &::after {
      bottom: -11px;
    }

    .stub-header {
      margin-bottom: 14px;
      font-size: 12px;
      color: var(--vp-c-text-2);
      letter-spacing: 0.06em;
    }

    .stub-stat {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-bottom: 12px;

      .label {
        font-size: 11px;
        color: var(--vp-c-text-2);
      }

      .value {
        font-size: 14px;
        font-weight: 600;
        color: var(--vp-c-text-1);
      }
    }

    .export-btn {
      position: absolute;
      bottom: 20px;
      left: 20px;
      right: 20px;
      padding: 8px 0;
      font-size: 13px;
      color: var(--vp-c-brand-1);
      background: var(--vp-c-brand-soft);
      border: none;
      border-radius: var(--premium-radius-pill);
      cursor: pointer;
      transition: opacity var(--premium-duration) var(--vp-premium-ease);

      &:hover {
        opacity: 0.85;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
  }
}

@media (max-width: 720px) {
  .boarding-pass {
    flex-direction: column;

    .pass-stub {
      width: auto;
      border-left: none;
      border-top: 1px dashed var(--vp-c-divider);

      &::before,
      &::after {
        display: none;
      }

      .export-btn {
        position: static;
        margin-top: 8px;
      }
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .boarding-pass .pass-stub .export-btn {
    transition: none;
  }
}
</style>
