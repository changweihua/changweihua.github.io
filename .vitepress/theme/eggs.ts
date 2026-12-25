/**
 * 彩蛋注册表（easter-egg registry）
 *
 * 全站彩蛋在这里统一登记与激活：
 * - activateEgg(id) 记录发现状态（localStorage）并广播 'cmono:egg' 事件
 * - EggHunter 监听事件做视觉反馈；各触发点（Konami、Logo 连点、404 连点）只负责调 activateEgg
 * - /zh-CN/egg.html 彩蛋图鉴读取 foundEggs() 展示收集进度
 */

export interface EggDef {
  id: string
  name: string
  hint: string
}

const STORAGE_KEY = 'cmono-eggs-found'
const EGG_EVENT = 'cmono:egg'

export const eggs: EggDef[] = [
  { id: 'konami', name: '经典秘技', hint: '试试科乐美秘技：↑↑↓↓←→←→BA' },
  { id: 'tree', name: '三生万物', hint: '连续点击站点 Logo 三次' },
  { id: 'plane', name: '起飞', hint: '404 页面连点「未寻得」三次' },
  { id: 'atlas', name: '彩蛋图鉴', hint: '发现 /zh-CN/egg.html 这个页面' }
]

export function foundEggs(): string[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

export function isEggFound(id: string): boolean {
  return foundEggs().includes(id)
}

export function activateEgg(id: string): boolean {
  if (!eggs.some((egg) => egg.id === id)) return false

  const found = foundEggs()
  const isNew = !found.includes(id)
  if (isNew) {
    found.push(id)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(found))
    } catch {
      // localStorage 不可用时只做当次反馈，不阻断
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EGG_EVENT, { detail: { id, isNew } }))
  }
  return isNew
}

export const EGG_EVENT_NAME = EGG_EVENT

/** Konami 秘技：↑↑↓↓←→←→BA */
const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a'
]

/** 注册全局触发器（Konami）。幂等，供主题 setup 调用一次。 */
export function initEggTriggers(): void {
  if (typeof window === 'undefined') return
  const w = window as Window & { cmonoEggTriggersReady?: boolean }
  if (w.cmonoEggTriggersReady) return
  w.cmonoEggTriggersReady = true

  let cursor = 0
  window.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (key === KONAMI_SEQUENCE[cursor]) {
      cursor++
      if (cursor === KONAMI_SEQUENCE.length) {
        cursor = 0
        activateEgg('konami')
      }
    } else {
      cursor = key === KONAMI_SEQUENCE[0] ? 1 : 0
    }
  })
}
