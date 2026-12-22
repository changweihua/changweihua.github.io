<template>
  <div class="like-dislike-container premium-surface premium-squircle premium-corner-card my-3">
    <div class="text-content flex flex-col items-center justify-center gap-3">
      <DiceBearAvatar
        :seed="route.path"
        v-if="route.path"
        :size="96"
      />
      <div>您觉得这篇文章</div>
      <div>怎么样?</div>
      <!-- 基础用法：只需传入 seed -->
      <!-- <Multiavatar seed="my-username" /> -->

      <!-- 移除圆形背景 -->
      <!-- <Multiavatar
        seed="another-user"
        :sans-env="true"
      /> -->

      <!-- 指定性别（仅生成男性或女性风格） -->
      <!-- <Multiavatar
        seed="alice"
        gender="female"
      /> -->

      <!-- 强制指定特定版本 -->
      <!-- <Multiavatar
        seed="bob"
        :ver="{ part: '01', theme: 'A' }"
      /> -->
    </div>
    <div class="icons-box">
      <div class="icons transition-transform duration-300 hover:scale-110">
        <label
          class="btn-label"
          for="like-checkbox"
        >
          <span class="like-text-content">支持</span>
          <input
            class="input-box"
            id="like-checkbox"
            type="checkbox"
          />
          <svg
            class="svgs"
            id="icon-like-solid"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
          >
            <path
              d="M313.4 32.9c26 5.2 42.9 30.5 37.7 56.5l-2.3 11.4c-5.3 26.7-15.1 52.1-28.8 75.2H464c26.5 0 48 21.5 48 48c0 18.5-10.5 34.6-25.9 42.6C497 275.4 504 288.9 504 304c0 23.4-16.8 42.9-38.9 47.1c4.4 7.3 6.9 15.8 6.9 24.9c0 21.3-13.9 39.4-33.1 45.6c.7 3.3 1.1 6.8 1.1 10.4c0 26.5-21.5 48-48 48H294.5c-19 0-37.5-5.6-53.3-16.1l-38.5-25.7C176 420.4 160 390.4 160 358.3V320 272 247.1c0-29.2 13.3-56.7 36-75l7.4-5.9c26.5-21.2 44.6-51 51.2-84.2l2.3-11.4c5.2-26 30.5-42.9 56.5-37.7zM32 192H96c17.7 0 32 14.3 32 32V448c0 17.7-14.3 32-32 32H32c-17.7 0-32-14.3-32-32V224c0-17.7 14.3-32 32-32z"
            ></path>
          </svg>
          <svg
            class="svgs animate-bounce"
            id="icon-like-regular"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
          >
            <path
              d="M323.8 34.8c-38.2-10.9-78.1 11.2-89 49.4l-5.7 20c-3.7 13-10.4 25-19.5 35l-51.3 56.4c-8.9 9.8-8.2 25 1.6 33.9s25 8.2 33.9-1.6l51.3-56.4c14.1-15.5 24.4-34 30.1-54.1l5.7-20c3.6-12.7 16.9-20.1 29.7-16.5s20.1 16.9 16.5 29.7l-5.7 20c-5.7 19.9-14.7 38.7-26.6 55.5c-5.2 7.3-5.8 16.9-1.7 24.9s12.3 13 21.3 13L448 224c8.8 0 16 7.2 16 16c0 6.8-4.3 12.7-10.4 15c-7.4 2.8-13 9-14.9 16.7s.1 15.8 5.3 21.7c2.5 2.8 4 6.5 4 10.6c0 7.8-5.6 14.3-13 15.7c-8.2 1.6-15.1 7.3-18 15.1s-1.6 16.7 3.6 23.3c2.1 2.7 3.4 6.1 3.4 9.9c0 6.7-4.2 12.6-10.2 14.9c-11.5 4.5-17.7 16.9-14.4 28.8c.4 1.3 .6 2.8 .6 4.3c0 8.8-7.2 16-16 16H286.5c-12.6 0-25-3.7-35.5-10.7l-61.7-41.1c-11-7.4-25.9-4.4-33.3 6.7s-4.4 25.9 6.7 33.3l61.7 41.1c18.4 12.3 40 18.8 62.1 18.8H384c34.7 0 62.9-27.6 64-62c14.6-11.7 24-29.7 24-50c0-4.5-.5-8.8-1.3-13c15.4-11.7 25.3-30.2 25.3-51c0-6.5-1-12.8-2.8-18.7C504.8 273.7 512 257.7 512 240c0-35.3-28.6-64-64-64l-92.3 0c4.7-10.4 8.7-21.2 11.8-32.2l5.7-20c10.9-38.2-11.2-78.1-49.4-89zM32 192c-17.7 0-32 14.3-32 32V448c0 17.7 14.3 32 32 32H96c17.7 0 32-14.3 32-32V224c0-17.7-14.3-32-32-32H32z"
            ></path>
          </svg>
          <div class="fireworks">
            <div class="checked-like-fx"></div>
          </div>
        </label>
      </div>
      <div class="icons transition-transform duration-300 hover:scale-110">
        <label
          class="btn-label"
          for="dislike-checkbox"
        >
          <input
            class="input-box"
            id="dislike-checkbox"
            type="checkbox"
          />
          <div class="fireworks">
            <div class="checked-dislike-fx"></div>
          </div>
          <svg
            class="svgs"
            id="icon-dislike-solid"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
          >
            <path
              d="M313.4 32.9c26 5.2 42.9 30.5 37.7 56.5l-2.3 11.4c-5.3 26.7-15.1 52.1-28.8 75.2H464c26.5 0 48 21.5 48 48c0 18.5-10.5 34.6-25.9 42.6C497 275.4 504 288.9 504 304c0 23.4-16.8 42.9-38.9 47.1c4.4 7.3 6.9 15.8 6.9 24.9c0 21.3-13.9 39.4-33.1 45.6c.7 3.3 1.1 6.8 1.1 10.4c0 26.5-21.5 48-48 48H294.5c-19 0-37.5-5.6-53.3-16.1l-38.5-25.7C176 420.4 160 390.4 160 358.3V320 272 247.1c0-29.2 13.3-56.7 36-75l7.4-5.9c26.5-21.2 44.6-51 51.2-84.2l2.3-11.4c5.2-26 30.5-42.9 56.5-37.7zM32 192H96c17.7 0 32 14.3 32 32V448c0 17.7-14.3 32-32 32H32c-17.7 0-32-14.3-32-32V224c0-17.7 14.3-32 32-32z"
            ></path>
          </svg>
          <svg
            class="svgs"
            id="icon-dislike-regular"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
          >
            <path
              d="M323.8 34.8c-38.2-10.9-78.1 11.2-89 49.4l-5.7 20c-3.7 13-10.4 25-19.5 35l-51.3 56.4c-8.9 9.8-8.2 25 1.6 33.9s25 8.2 33.9-1.6l51.3-56.4c14.1-15.5 24.4-34 30.1-54.1l5.7-20c3.6-12.7 16.9-20.1 29.7-16.5s20.1 16.9 16.5 29.7l-5.7 20c-5.7 19.9-14.7 38.7-26.6 55.5c-5.2 7.3-5.8 16.9-1.7 24.9s12.3 13 21.3 13L448 224c8.8 0 16 7.2 16 16c0 6.8-4.3 12.7-10.4 15c-7.4 2.8-13 9-14.9 16.7s.1 15.8 5.3 21.7c2.5 2.8 4 6.5 4 10.6c0 7.8-5.6 14.3-13 15.7c-8.2 1.6-15.1 7.3-18 15.1s-1.6 16.7 3.6 23.3c2.1 2.7 3.4 6.1 3.4 9.9c0 6.7-4.2 12.6-10.2 14.9c-11.5 4.5-17.7 16.9-14.4 28.8c.4 1.3 .6 2.8 .6 4.3c0 8.8-7.2 16-16 16H286.5c-12.6 0-25-3.7-35.5-10.7l-61.7-41.1c-11-7.4-25.9-4.4-33.3 6.7s-4.4 25.9 6.7 33.3l61.7 41.1c18.4 12.3 40 18.8 62.1 18.8H384c34.7 0 62.9-27.6 64-62c14.6-11.7 24-29.7 24-50c0-4.5-.5-8.8-1.3-13c15.4-11.7 25.3-30.2 25.3-51c0-6.5-1-12.8-2.8-18.7C504.8 273.7 512 257.7 512 240c0-35.3-28.6-64-64-64l-92.3 0c4.7-10.4 8.7-21.2 11.8-32.2l5.7-20c10.9-38.2-11.2-78.1-49.4-89zM32 192c-17.7 0-32 14.3-32 32V448c0 17.7 14.3 32 32 32H96c17.7 0 32-14.3 32-32V224c0-17.7-14.3-32-32-32H32z"
            ></path>
          </svg>
          <span class="dislike-text-content">吐槽</span>
        </label>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { toRaw, onMounted, ref, watch } from 'vue'
  import { useRoute } from 'vitepress'
  import { generateFingerprint, type FingerprintResult } from '../src/sdk/fingerprint-sdk.ts'

  // 生成指纹
  const fingerprintResult = ref<FingerprintResult | null>(null)

  onMounted(async () => {
    fingerprintResult.value = await generateFingerprint({
      canvas: true, // 启用 Canvas 指纹
      audio: true, // 启用 Audio 指纹
      webgl: true, // 启用 WebGL 指纹 (新增)
      fonts: true, // 启用字体检测 (新增)
      hardware: true // 启用硬件特征
    })
  })

  const route = useRoute()

  // // 就这一句，监听当前页面的路径变化（比如 query 变了也会触发）
  // watch(() => route.path, (newPath) => {
  //   console.log('当前页面是：', newPath)
  //   // 比如在这里埋点统计
  // }, {
  //   im
  // })
</script>

<style scoped>
  @media (prefers-reduced-motion: reduce) {
    .like-dislike-container,
    .like-dislike-container .icons,
    .like-dislike-container .svgs,
    .like-dislike-container .icons :is(#icon-like-solid, #icon-like-regular, #icon-dislike-solid, #icon-dislike-regular) {
      animation: none !important;
      transition: none !important;
    }
  }

  .like-dislike-container {
    --dark-grey: var(--vp-c-text-1);
    --middle-grey: var(--vp-c-text-1);
    --shadow: 0 5px 5px 0 #00000026;
    --shadow-active: 0 5px 5px 0 #00000026;
    --border-radius-main: var(--premium-radius-card);
    --border-radius-icon: var(--premium-radius-pill);
    position: relative;
    display: flex;
    text-align: center;
    flex-direction: column;
    align-items: center;
    cursor: default;
    color: var(--dark-grey);
    opacity: 0.9;
    padding: 1.5rem;
    font-weight: 600;
    /* 圆角交给 .premium-squircle 工具类，这里不写 inherit，
       否则 scoped 选择器会压过工具类，容器退化成直角。 */
    transition: box-shadow 0.26s var(--vp-premium-ease);
    width: 100%;
  }

  .like-dislike-container .tool-box {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    top: 0;
    right: 0;
    border-radius: var(--border-radius-main);
  }

  .like-dislike-container .btn-close {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    width: 0.8rem;
    height: 0.8rem;
    color: transparent;
    font-size: 0;
    cursor: pointer;
    background-color: #ff000080;
    border: none;
    border-radius: var(--border-radius-main);
    transition: 0.2s ease all;
  }

  .like-dislike-container .btn-close:hover {
    width: 1rem;
    height: 1rem;
    font-size: 1rem;
    color: #ffffff;
    background-color: #ff0000cc;
    box-shadow: var(--shadow-active);
  }

  .like-dislike-container .btn-close:active {
    width: 0.9rem;
    height: 0.9rem;
    font-size: 0.9rem;
    color: #ffffffde;
    --shadow-btn-close: 0 3px 3px 0 #00000026;
    box-shadow: var(--shadow-btn-close);
  }

  .like-dislike-container .text-content {
    margin-bottom: 1rem;
    font-size: 15px;
    line-height: 1.6;
    cursor: default;
  }

  .like-dislike-container .icons-box {
    display: flex;
    gap: 30px;
  }

  .like-dislike-container .icons {
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
    opacity: 0.6;
    margin: 0 0.5rem;
    cursor: pointer;
    user-select: none;
    border: 1px solid var(--middle-grey);
    border-radius: var(--border-radius-icon);
    transition: 0.2s ease all;
    min-width: 120px;
  }

  .like-dislike-container .icons:hover {
    opacity: 0.9;
  }

  .like-dislike-container .icons:active {
    opacity: 0.9;
  }

  .like-dislike-container .icons .btn-label {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 0 0.5rem;
    cursor: pointer;
    position: relative;
  }

  .like-dislike-container .like-text-content {
    border-right: 0.1rem solid var(--dark-grey);
    padding: 0 0.6rem 0 0.5rem;
    pointer-events: none;
  }

  .like-dislike-container .dislike-text-content {
    border-left: 0.1rem solid var(--dark-grey);
    padding: 0 0.5rem 0 0.6rem;
    pointer-events: none;
  }

  .like-dislike-container .icons .svgs {
    width: 1.3rem;
    fill: var(--vp-c-text-1);
    box-sizing: content-box;
    padding: 10px 10px;
    transition: 0.2s ease all;
  }

  .like-dislike-container .icons .input-box {
    position: absolute;
    opacity: 0;
    cursor: pointer;
    height: 0;
    width: 0;
  }

  .like-dislike-container .icons #icon-like-regular {
    display: block;
  }

  .like-dislike-container .icons #icon-like-solid {
    display: none;
  }

  .like-dislike-container .icons:hover :is(#icon-like-solid, #icon-like-regular) {
    animation: rotate-icon-like 0.7s ease-in-out both;
  }

  .like-dislike-container .icons #like-checkbox:checked ~ #icon-like-regular {
    display: none;
    animation: checked-icon-like 0.5s;
  }

  .like-dislike-container .icons #like-checkbox:checked ~ #icon-like-solid {
    display: block;
    animation: checked-icon-like 0.5s;
  }

  .like-dislike-container .icons #icon-dislike-regular {
    display: block;
    transform: rotate(180deg);
  }

  .like-dislike-container .icons #icon-dislike-solid {
    display: none;
    transform: rotate(180deg);
  }

  .like-dislike-container .icons:hover :is(#icon-dislike-solid, #icon-dislike-regular) {
    animation: rotate-icon-dislike 0.7s ease-in-out both;
  }

  .like-dislike-container .icons #dislike-checkbox:checked ~ #icon-dislike-regular {
    display: none;
    animation: checked-icon-dislike 0.5s;
  }

  .like-dislike-container .icons #dislike-checkbox:checked ~ #icon-dislike-solid {
    display: block;
    animation: checked-icon-dislike 0.5s;
  }

  .like-dislike-container .icons .fireworks {
    transform: scale(0.4);
  }

  .like-dislike-container .icons #like-checkbox:checked ~ .fireworks > .checked-like-fx {
    position: absolute;
    width: 10px;
    height: 10px;
    right: 40px;
    border-radius: 50%;
    box-shadow:
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff;
    animation:
      1s fireworks-bang ease-out forwards,
      1s fireworks-gravity ease-in forwards,
      5s fireworks-position linear forwards;
    animation-duration: 1.25s, 1.25s, 6.25s;
  }

  .like-dislike-container .icons #dislike-checkbox:checked ~ .fireworks > .checked-dislike-fx {
    position: absolute;
    width: 10px;
    height: 10px;
    left: 40px;
    border-radius: 50%;
    box-shadow:
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff,
      0 0 #fff;
    animation:
      1s fireworks-bang ease-out forwards,
      1s fireworks-gravity ease-in forwards,
      5s fireworks-position linear forwards;
    animation-duration: 1.25s, 1.25s, 6.25s;
  }
</style>
