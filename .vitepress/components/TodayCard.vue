<template>
  <div class="today-card">
    <div class="today-date">
      <div class="solar">
        <span class="month-day">{{ monthDay }}</span>
        <span class="weekday">星期{{ weekday }}</span>
      </div>
      <div class="lunar">
        <span class="lunar-date">{{ lunarDate }}</span>
        <span v-if="solarTerm" class="solar-term">{{ solarTerm }}</span>
      </div>
    </div>

    <div class="today-quote">
      <div class="quote-line">
        <span v-for="(char, index) in quoteChars" :key="index" class="quote-char">
          <span class="pinyin">{{ char.pinyin }}</span>
          <span class="character">{{ char.character }}</span>
        </span>
      </div>
      <div class="quote-from">—— {{ today.from }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import lunisolar from 'lunisolar'
import { pinyin } from 'pinyin-pro'
import { dailyQuotes, type DailyQuote } from './data/daily-quotes'

const now = new Date()

// 日期字符串哈希，保证同一天 SSR/客户端选同一句
function dateHash(date: Date): number {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  }
  return hash
}

const today: DailyQuote = dailyQuotes[dateHash(now) % dailyQuotes.length]

const weekdays = ['日', '一', '二', '三', '四', '五', '六']

const monthDay = computed(() => `${now.getMonth() + 1}月${now.getDate()}日`)
const weekday = computed(() => weekdays[now.getDay()])

const lunarDate = computed(() => {
  try {
    const d = lunisolar(now)
    return `农历${d.lunar.getMonthName()}${d.lunar.getDayName()}`
  } catch {
    return ''
  }
})

const solarTerm = computed(() => {
  try {
    return lunisolar(now).solarTerm?.toString() ?? ''
  } catch {
    return ''
  }
})

const quoteChars = computed(() =>
  today.text
    .split('')
    .filter((char) => char.trim() !== '')
    .map((character) => ({
      character,
      pinyin: pinyin(character, { toneType: 'none' })
    }))
)
</script>

<style lang="scss" scoped>
.today-card {
  display: flex;
  align-items: stretch;
  gap: 24px;
  margin: 28px auto 8px;
  padding: 20px 28px;
  max-width: 720px;
  background: var(--premium-surface-bg);
  border: 1px solid var(--premium-surface-border);
  border-radius: var(--premium-radius-card);
  box-shadow: var(--vp-premium-surface-shadow);
  cursor: default;

  .today-date {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
    padding-right: 24px;
    border-right: 1px dashed var(--vp-c-divider);
    white-space: nowrap;

    .solar {
      display: flex;
      align-items: baseline;
      gap: 8px;

      .month-day {
        font-size: 26px;
        font-weight: 600;
        line-height: 1.2;
        color: var(--vp-c-text-1);
      }

      .weekday {
        font-size: 13px;
        color: var(--vp-c-text-2);
      }
    }

    .lunar {
      display: flex;
      align-items: center;
      gap: 8px;

      .lunar-date {
        font-size: 13px;
        color: var(--vp-c-text-2);
      }

      .solar-term {
        padding: 1px 10px;
        font-size: 12px;
        color: var(--vp-c-brand-1);
        background: var(--vp-c-brand-soft);
        border-radius: var(--premium-radius-pill);
      }
    }
  }

  .today-quote {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    overflow: hidden;

    .quote-line {
      display: flex;
      flex-wrap: wrap;

      .quote-char {
        display: flex;
        flex-direction: column;
        align-items: center;
        min-width: 28px;

        .pinyin {
          font-size: 11px;
          line-height: 1.2;
          color: var(--vp-c-text-3);
        }

        .character {
          font-size: 18px;
          line-height: 1.35;
          color: var(--vp-c-text-1);
        }
      }
    }

    .quote-from {
      font-size: 12px;
      color: var(--vp-c-text-2);
    }
  }
}

@media (max-width: 640px) {
  .today-card {
    flex-direction: column;
    gap: 16px;
    padding: 16px 20px;

    .today-date {
      padding-right: 0;
      padding-bottom: 12px;
      border-right: none;
      border-bottom: 1px dashed var(--vp-c-divider);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .today-card {
    transition: none;
  }
}
</style>
