<template>
  <Teleport to="body">
    <transition name="egg-toast">
      <div v-if="toast" class="egg-toast" role="status">{{ toast }}</div>
    </transition>

    <transition name="egg-overlay">
      <div v-if="treeOpen" class="egg-tree-overlay" @click.self="closeTree">
        <canvas ref="treeCanvas" class="egg-tree-canvas"></canvas>
        <button class="egg-tree-close" type="button" @click="closeTree">✕ 关闭彩蛋</button>
        <p class="egg-tree-tip">三生万物 · 点击任意处或按 Esc 返回</p>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  EGG_EVENT_NAME,
  activateEgg,
  initEggTriggers
} from '../theme/eggs'

const toast = ref('')
const treeOpen = ref(false)
const treeCanvas = ref<HTMLCanvasElement | null>(null)

let toastTimer: ReturnType<typeof setTimeout> | null = null
let rafId = 0
let disposeScene: (() => void) | null = null

const EGG_TOASTS: Record<string, string> = {
  konami: '秘技生效：彩虹模式已切换',
  tree: '彩蛋解锁：三生万物',
  plane: '彩蛋解锁：起飞',
  atlas: '彩蛋图鉴已点亮'
}

function showToast(message: string) {
  toast.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 3200)
}

function onEggEvent(event: Event) {
  const { id, isNew } = (event as CustomEvent<{ id: string; isNew: boolean }>).detail
  if (isNew) showToast(EGG_TOASTS[id] ?? '发现一个彩蛋')
  if (id === 'konami') toggleRainbow()
  if (id === 'tree') openTree()
}

// 隐藏主题：复用彩虹开关的 class 与 localStorage 约定
function toggleRainbow() {
  const root = document.documentElement
  const on = root.classList.toggle('rainbow')
  try {
    localStorage.setItem('animate-rainbow', String(on))
  } catch {
    // ignore
  }
}

// Logo 三连点：命中导航 Logo / 首页头像 / WebComponent Logo
const CLICK_TARGETS = '.VPNavBarTitle, .VPImage, w-hero-logo'
let clickTimes: number[] = []

function onDocumentClick(event: MouseEvent) {
  const target = event.target as Element | null
  if (!target || !target.closest?.(CLICK_TARGETS)) {
    clickTimes = []
    return
  }
  const now = Date.now()
  clickTimes.push(now)
  clickTimes = clickTimes.filter((t) => now - t < 1400)
  if (clickTimes.length >= 3) {
    clickTimes = []
    activateEgg('tree')
  }
}

// —— 三生万物：three.js 迷你树场景 ——
async function openTree() {
  if (treeOpen.value) return
  treeOpen.value = true
  // 等 v-if 把 canvas 挂出来再取引用
  await nextTick()
  const canvas = treeCanvas.value
  if (!canvas) return

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const THREE = await import('three')

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  camera.position.set(0, 1.6, 6)

  const resize = () => {
    const w = canvas.clientWidth || 720
    const h = canvas.clientHeight || 520
    renderer.setSize(w, h, false)
    camera.aspect = w / Math.max(h, 1)
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  scene.add(new THREE.AmbientLight(0xffffff, 0.7))
  const light = new THREE.DirectionalLight(0xffffff, 1.1)
  light.position.set(4, 8, 6)
  scene.add(light)

  const tree = new THREE.Group()
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.32, 1.4, 12),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b })
  )
  trunk.position.y = -1.3
  tree.add(trunk)

  const leafColors = [0x2f9e63, 0x3cb371, 0x57c785]
  leafColors.forEach((color, i) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.6 - i * 0.38, 1.35, 20),
      new THREE.MeshStandardMaterial({ color })
    )
    cone.position.y = -0.5 + i * 0.95
    tree.add(cone)
  })
  scene.add(tree)

  const starCount = 240
  const positions = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 22
    positions[i * 3 + 1] = (Math.random() - 0.5) * 14
    positions[i * 3 + 2] = (Math.random() - 0.5) * 18
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0x7ec8ff, size: 0.07 })
  )
  scene.add(stars)

  if (reduced) {
    renderer.render(scene, camera)
    disposeScene = () => {
      window.removeEventListener('resize', resize)
      renderer.dispose()
    }
    return
  }

  const tick = () => {
    tree.rotation.y += 0.006
    stars.rotation.y += 0.0012
    renderer.render(scene, camera)
    rafId = requestAnimationFrame(tick)
  }
  tick()
  disposeScene = () => {
    cancelAnimationFrame(rafId)
    window.removeEventListener('resize', resize)
    renderer.dispose()
  }
}

function closeTree() {
  treeOpen.value = false
  disposeScene?.()
  disposeScene = null
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && treeOpen.value) closeTree()
}

onMounted(() => {
  initEggTriggers()
  window.addEventListener(EGG_EVENT_NAME, onEggEvent)
  document.addEventListener('click', onDocumentClick)
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener(EGG_EVENT_NAME, onEggEvent)
  document.removeEventListener('click', onDocumentClick)
  window.removeEventListener('keydown', onKeydown)
  disposeScene?.()
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<style lang="scss" scoped>
.egg-toast {
  position: fixed;
  left: 50%;
  bottom: 48px;
  z-index: 10000;
  transform: translateX(-50%);
  padding: 10px 22px;
  font-size: 14px;
  color: var(--vp-c-text-1);
  background: var(--premium-surface-bg);
  border: 1px solid var(--premium-surface-border);
  border-radius: var(--premium-radius-pill);
  box-shadow: var(--vp-premium-surface-shadow);
  pointer-events: none;
}

.egg-toast-enter-active,
.egg-toast-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.egg-toast-enter-from,
.egg-toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(8px);
}

.egg-tree-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--vp-c-bg) 82%, transparent);
  backdrop-filter: blur(6px);
}

.egg-tree-canvas {
  width: min(88vw, 720px);
  height: min(70vh, 520px);
  border-radius: var(--premium-radius-card);
}

.egg-tree-close {
  margin-top: 16px;
  padding: 8px 22px;
  font-size: 13px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--premium-surface-border);
  border-radius: var(--premium-radius-pill);
  cursor: pointer;

  &:hover {
    color: var(--vp-c-brand-1);
    border-color: var(--vp-c-brand-1);
  }
}

.egg-tree-tip {
  margin-top: 10px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.egg-overlay-enter-active,
.egg-overlay-leave-active {
  transition: opacity 0.35s var(--vp-premium-ease);
}

.egg-overlay-enter-from,
.egg-overlay-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .egg-toast,
  .egg-tree-overlay {
    transition: none;
  }
}
</style>
