<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const props = withDefaults(defineProps<{
    hideCursorSelector?: string | string[]
}>(), {
    hideCursorSelector: '.hide-page-cursor'
})

const cursor = ref<HTMLElement | null>(null)
const cursorType = ref('auto')
const cursorState = ref('')

let myReq = 0
let targetX = 0
let targetY = 0
let x = 0
let y = 0
let vx = 0
let vy = 0
let initialized = false
let reduceMotion = false

// 弹簧求解：v = (v + (target - x) * k) * d，x += v。
// k 越大越跟手，d 越小越快停；低性能设备与 reduced-motion 直接跟随。
const SPRING_STIFFNESS = 0.18
const SPRING_DAMPING = 0.76

function tick() {
    if (cursor.value) {
        if (reduceMotion || !initialized) {
            x = targetX
            y = targetY
            vx = 0
            vy = 0
        } else {
            vx = (vx + (targetX - x) * SPRING_STIFFNESS) * SPRING_DAMPING
            vy = (vy + (targetY - y) * SPRING_STIFFNESS) * SPRING_DAMPING
            x += vx
            y += vy
        }
        cursor.value.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }
    myReq = requestAnimationFrame(tick)
}

function onMousemove(event: MouseEvent) {
    if (!cursor.value) return

    const { clientX, clientY } = event
    const target = event.target as HTMLElement
    targetX = clientX
    targetY = clientY
    if (!initialized) {
        x = targetX
        y = targetY
        initialized = true
    }

    cursorType.value = getComputedStyle(target)?.cursor || 'auto'

    const hideCursorSelectorList = Array.isArray(props.hideCursorSelector)
        ? props.hideCursorSelector
        : [props.hideCursorSelector]
    const hideCursor = hideCursorSelectorList.some(item => target.closest(item) !== null)
    cursor.value.style.opacity = hideCursor ? '0' : '1'
}

function onMousedown() {
    cursorState.value = 'pressed'
}

function onMouseup() {
    cursorState.value = ''
}

onMounted(() => {
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (cursor.value) {
        cursor.value.style.transition = 'opacity 0.2s ease-out'
    }
    myReq = requestAnimationFrame(tick)
    globalThis.document.addEventListener('mousemove', onMousemove)
    globalThis.document.addEventListener('mousedown', onMousedown)
    globalThis.document.addEventListener('mouseup', onMouseup)
})

onUnmounted(() => {
    cancelAnimationFrame(myReq)
    globalThis.document.removeEventListener('mousemove', onMousemove)
    globalThis.document.removeEventListener('mousedown', onMousedown)
    globalThis.document.removeEventListener('mouseup', onMouseup)
})
</script>

<template>
    <div ref="cursor" class="page-cursor" :class="[cursorType, cursorState]"></div>
</template>

<style lang="scss" scoped>
.page-cursor {
    --cursor-size: 20px;
    position: fixed;
    z-index: 99999;
    top: calc(-1 * var(--cursor-size) / 2);
    left: calc(-1 * var(--cursor-size) / 2);
    width: var(--cursor-size);
    height: var(--cursor-size);
    border-radius: 50%;
    backdrop-filter: invert(100%);
    pointer-events: none;
    opacity: 0;

    &.pointer {
        --cursor-size: 40px;

        &.pressed {
            --cursor-size: 20px;
        }
    }

    &.pressed {
        --cursor-size: 10px;
    }
}
</style>
