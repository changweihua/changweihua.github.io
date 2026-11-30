import { ref } from 'vue'

// 原生 Fullscreen API 封装：整个页面、元素切换全屏
// 浏览器基线 Chrome 120+ / Safari 16+，原生 API 已全面支持
export const useScreenfullEffect = () => {
  const isFullScreenTag = ref(false)
  const isFullElementTag = ref(false)

  const isEnabled = () =>
    typeof document !== 'undefined' && document.fullscreenEnabled === true
  const isFullscreen = () => !!document.fullscreenElement

  const exit = () => document.exitFullscreen?.()
  const request = (element?: Element) =>
    (element ?? document.documentElement).requestFullscreen?.()

  // 检测当前页面是否全屏，如果是全屏就退出，否则就全屏
  const handleFullScreen = () => {
    if (!isEnabled()) {
      alert('提示：不支持切换全屏。')
      return
    }
    if (isFullscreen()) {
      exit()
      isFullScreenTag.value = false
    } else {
      request()
      isFullScreenTag.value = true
    }
  }
  // 点击当前元素进入全屏，一般为图片
  const handleFullscreenElement = (element: Element) => {
    if (!isEnabled()) {
      alert('提示：不支持切换全屏。')
      return
    }
    if (isFullscreen()) {
      exit()
      isFullElementTag.value = false
    } else {
      request(element)
      isFullElementTag.value = true
    }
  }
  return { isFullScreenTag, isFullElementTag, handleFullScreen, handleFullscreenElement }
}
