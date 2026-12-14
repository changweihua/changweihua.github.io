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

// 异常情况下兜底，避免过渡伪元素一直盖在页面上。
const RELEASE_TIMEOUT = 1800

/**
 * 把 VitePress 的 SPA 页面更新包进 document.startViewTransition。
 *
 * 起点放在 onAfterPageLoad：页面模块已经加载完，马上就要改 route。
 * 不要放在 onBeforePageLoad——那样快照会在模块加载期间冻结整个页面，
 * top layer 会吞掉导航点击，直到加载结束才能点。
 *
 * onAfterRouteChange 里等 Vue 刷新 DOM 后释放 gate，浏览器再拍新快照。
 * 内部链接跳转和浏览器前进/后退都会经过这条链路；锚点跳转不触发 loadPage，
 * 自然不会产生无意义的整页动画。
 */
export function setupPageViewTransition(router: Router): void {
  if (!inBrowser || typeof document === 'undefined') return

  const doc = document as ViewTransitionDocument
  if (typeof doc.startViewTransition !== 'function') return

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const previousAfterPageLoad = router.onAfterPageLoad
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

  router.onAfterPageLoad = async (to) => {
    // 先跑原有钩子，再把旧快照挂上去；此时旧 DOM 仍在，加载等待已结束。
    await previousAfterPageLoad?.(to)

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
    const finish = () => {
      window.clearTimeout(watchdog)
      release()
      isTransitioning = false
    }
    void transition.finished.then(finish, finish)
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
