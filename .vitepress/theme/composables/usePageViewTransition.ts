import type { Router } from 'vitepress'
import { inBrowser } from 'vitepress'
import { nextTick } from 'vue'

interface ViewTransitionLike {
  ready: Promise<void>
  finished: Promise<void>
  updateCallbackDone: Promise<void>
  skipTransition(): void
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => Promise<void> | void) => ViewTransitionLike
}

// 页面模块加载失败或浏览器长时间无响应时，避免过渡把页面永久冻住。
const RELEASE_TIMEOUT = 1800

/**
 * 把 VitePress 的 SPA 页面更新包进 document.startViewTransition。
 *
 * 挂在 onBeforePageLoad / onAfterRouteChange 上，而不是拦截点击事件：
 * - 内部链接跳转、浏览器前进/后退都会经过 loadPage，覆盖完整；
 * - 锚点跳转和同路径 query 变化不会触发 loadPage，自然不会产生无意义的整页动画；
 * - 页面模块可以在过渡等待期间并行加载，DOM 真正更新后再释放快照。
 */
export function setupPageViewTransition(router: Router): void {
  if (!inBrowser || typeof document === 'undefined') return

  const doc = document as ViewTransitionDocument
  if (typeof doc.startViewTransition !== 'function') return

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const previousBeforePageLoad = router.onBeforePageLoad
  const previousAfterRouteChange = router.onAfterRouteChange

  let isFirstLoad = true
  let isTransitioning = false
  let pendingHref: string | null = null
  let releaseUpdate: (() => void) | null = null

  const release = () => {
    if (!releaseUpdate) return
    const resolve = releaseUpdate
    releaseUpdate = null
    pendingHref = null
    resolve()
  }

  router.onBeforePageLoad = async (to) => {
    const result = await previousBeforePageLoad?.(to)
    if (result === false) return false

    // 首屏没有旧页面可过渡；重复导航沿用当前过渡，防止嵌套快照互相顶掉。
    if (isFirstLoad) {
      isFirstLoad = false
      return
    }
    if (isTransitioning || reduceMotion.matches) return

    isTransitioning = true
    pendingHref = to
    let transition: ViewTransitionLike
    try {
      transition = doc.startViewTransition!(
        () =>
          new Promise<void>((resolve) => {
            releaseUpdate = resolve
          })
      )
    } catch {
      isTransitioning = false
      pendingHref = null
      return
    }

    const watchdog = window.setTimeout(release, RELEASE_TIMEOUT)
    void transition.ready.catch(() => {})
    void transition.finished.then(
      () => {
        window.clearTimeout(watchdog)
        release()
        isTransitioning = false
      },
      () => {
        window.clearTimeout(watchdog)
        release()
        isTransitioning = false
      }
    )
  }

  router.onAfterRouteChange = async (to) => {
    await previousAfterRouteChange?.(to)
    // 过渡期间点到同页锚点时，onAfterRouteChange 也会触发，别提前释放快照。
    if (pendingHref !== null && pendingHref !== to) return
    // route.component 更新后等 Vue 把 DOM 刷完，再拍新页面快照。
    await nextTick()
    release()
  }
}
