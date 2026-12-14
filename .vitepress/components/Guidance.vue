<template></template>
<script setup lang="ts">
import { onMounted } from "vue";
import "driver.js/dist/driver.css";
import { driver, DriveStep } from "driver.js";

interface IGuidance {
  storageName?: string;
  steps: DriveStep[];
}

const props = withDefaults(defineProps<IGuidance>(), {
  storageName: "driver",
  steps: () => [],
});

onMounted(() => {
  let flag = localStorage.getItem(props.storageName);
  if (!flag) {
    showTips();
  }
});

function showTips() {
  const driverObj = driver({
    showProgress: true,
    overlayColor: "red", //遮罩颜色
    steps: props.steps,
    showButtons: ["next", "previous"],
    nextBtnText: "下一步",
    prevBtnText: "上一步",
    doneBtnText: "完成",
    popoverClass: "customer-popover",
    onPopoverRender: (popover, { config, state }) => {
      const firstButton = document.createElement("button");
      firstButton.classList.add("pass-btn");
      firstButton.innerText = "跳过";
      popover.footerButtons.appendChild(firstButton);
      firstButton.addEventListener("click", () => {
        driverObj.destroy();
      });
    },
    onNextClick: () => {
      // Implement your own functionality here
      driverObj.moveNext();
    },
    onPrevClick: () => {
      // Implement your own functionality here
      driverObj.movePrevious();
    },
    onCloseClick: () => {
      // Implement your own functionality here
      driverObj.destroy();
    },
    onDestroyStarted: () => {
      driverObj.destroy();
    },
  });

  driverObj.drive();
}

// const driver =  Driver({
//   animate: true,
//   opacity: 0.75,
//   padding: 5,
//   showButtons: true,
//   closeButtonText: '关闭',
//   prevButtonText: '上一步',
//   nextButtonText: '下一步'
// });

// driver.defineSteps([{
//   element: '#id1',
//   popover: {
//     title: 'title',
//     description: 'description',
//     position: 'left'
//   }
// }])
// driver.start()

// driver.highlight({
//   element: '#id2',
//   popover: {
//     title: 'title',
//     description: 'description',
//     position: 'left'
//   }
// })
</script>

<style>
.customer-popover {
  min-width: 360px;
  max-width: 500px;
  padding: 22px;
  .driver-popover-next-btn,
  .driver-popover-prev-btn,
  .pass-btn {
    color: var(--vp-c-brand-text);
    background-color: var(--vp-c-brand-1);
    border-color: var(--vp-c-brand-1);
    height: 32px;
    padding: 0 15px;
    font-size: 16px;
    border-radius: var(--premium-radius-control);
    corner-shape: squircle;
    corner-shape: superellipse(4);
    text-shadow: inherit;
    cursor: pointer;
    transition:
      transform 0.26s var(--vp-premium-press-ease),
      box-shadow 0.26s var(--vp-premium-ease);
    &:hover,
    &:focus {
      background-color: var(--vp-c-brand-2);
    }
    &:active {
      transform: scale(0.96);
      transition-duration: 0.08s;
    }
  }
  .driver-popover-description {
    margin-bottom: 20px;
    margin-top: 20px !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .customer-popover :is(.driver-popover-next-btn, .driver-popover-prev-btn, .pass-btn) {
    transition: none;
  }
  .customer-popover :is(.driver-popover-next-btn, .driver-popover-prev-btn, .pass-btn):active {
    transform: none;
  }
}
</style>
