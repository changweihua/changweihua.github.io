<script setup lang="ts">
  import { useCountdown } from "../hooks/useCountdown";
  import { computed, ref, PropType } from "vue";

  const props = defineProps({
    duration: {
      type: Number,
      default: 60
    },
    disabled: {
      type: Boolean,
      default: false
    },
    validateBeforeSendingCode: {
      type: Function as PropType<()=>Promise<boolean>>,
      default: ()=>Promise.resolve(true)
    }
  })
  const { time, isTiming, start } = useCountdown(props.duration);
  // 显式三态：校验中不允许重复提交，避免倒计时结束后被连点刷请求
  const submitting = ref(false);
  const isDisabled = computed(()=>{
    return props.disabled || isTiming.value || submitting.value;
  })
  const handleClick = async () => {
    if (submitting.value) return;
    submitting.value = true;
    try {
      const res = await props.validateBeforeSendingCode();
      res && start();
    } finally {
      submitting.value = false;
    }
  }
</script>

<template>
  <button
    class="premium-surface premium-press premium-squircle--control"
    :disabled="isDisabled"
    :aria-busy="submitting"
    @click="handleClick"
  >
    <slot :time="time" :isTiming="isTiming" :submitting="submitting"></slot>
    <template v-if="!$slots.default">
      {{ submitting ? "发送中…" : isTiming ? `${time}s 后重试` : "获取验证码" }}
    </template>
  </button>
</template>

<style scoped>
  button {
    padding: 10px 20px;
    border-color: color-mix(in srgb, var(--vp-c-brand-1) 60%, transparent);
    background-color: var(--vp-c-brand-1);
    background-image: none;
    color: #fff;
    font-size: 14px;
    cursor: pointer;
    outline: none;
  }

  button+button {
    margin-left: 10px;
  }

  button:hover:not(:disabled) {
    background-color: color-mix(in srgb, var(--vp-c-brand-1) 84%, white);
  }

  button:active:not(:disabled) {
    background-color: color-mix(in srgb, var(--vp-c-brand-1) 90%, black);
  }

  button:disabled {
    background-color: color-mix(in srgb, var(--vp-c-brand-1) 45%, var(--vp-c-bg-soft));
    border-color: transparent;
    color: var(--vp-c-text-2);
  }
</style>


<!-- <script setup lang="ts">
import { useCountdown } from "../hooks/useCountdown"
// https://code.juejin.cn/api/raw/7445202794878861348?id=7445202794878877732
const handleCountdownEnd = () => {
  reset(); // 重置倒计时
  // do something
  // 跳转逻辑
}
const { time, reset, start } = useCountdown(3, handleCountdownEnd);
start();
</script>

<template>
  <button @click="handleCountdownEnd">{{time}}s 自动跳转登录</button>
</template>

<style scoped>

</style> -->

