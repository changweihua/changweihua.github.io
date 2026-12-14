<template>
  <div class="card premium-squircle premium-press">
    <p class="card-title">再见浓眉！地震级3方交易达成！</p>
    <p class="small-desc">
      湖人，独行侠，爵士一笔史诗级地震三方交易达成！湖人送走浓眉，克里斯蒂，希菲诺，得到东契奇，克勒贝尔，莫里斯。独行侠送走东契奇，克勒贝尔，莫里斯，2025年次轮签，得到浓眉，克里斯蒂，2029年首轮签，爵士为第三方参与者，在这笔交易中得到了希菲诺和2025年次轮。
    </p>
    <div class="go-corner">
      <div class="go-arrow">→</div>
    </div>
  </div>
</template>

<style scoped>
.card-title {
  color: var(--vp-c-text-1);
  font-size: 1.2em;
  line-height: normal;
  font-weight: 700;
  margin-bottom: 0.5em;
}

.small-desc {
  font-size: 0.8em;
  font-weight: 400;
  line-height: 1.3em;
  color: var(--vp-c-text-2);
}

.small-desc {
  font-size: 1em;
}

.go-corner {
  display: flex;
  align-items: center;
  justify-content: center;
  position: absolute;
  width: 2em;
  height: 2em;
  overflow: hidden;
  top: 0;
  right: 0;
  background: linear-gradient(135deg, var(--vp-c-brand-1), var(--vp-c-brand-2));
  border-radius: 0 var(--premium-radius-control) 0 var(--premium-radius-card);
}

.go-arrow {
  margin-top: -4px;
  margin-right: -4px;
  color: white;
  font-family: courier, sans;
}

.card {
  display: block;
  position: relative;
  max-height: 320px;
  border-radius: var(--premium-radius-card);
  corner-shape: squircle;
  corner-shape: superellipse(4);
  padding: 2em 1.2em;
  margin: 12px;
  text-decoration: none;
  z-index: 0;
  overflow: hidden;
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--vp-c-brand-soft) 55%, var(--vp-c-bg-soft)),
    var(--vp-c-bg-soft)
  );
  font-family: Arial, Helvetica, sans-serif;
}

.card:before {
  content: "";
  position: absolute;
  z-index: -1;
  top: -16px;
  right: -16px;
  background: linear-gradient(135deg, var(--vp-c-brand-1), var(--vp-c-brand-2));
  height: 32px;
  width: 32px;
  border-radius: var(--premium-radius-pill);
  transform: scale(1);
  transform-origin: 50% 50%;
  transition: transform 0.35s var(--vp-premium-ease);
}

.card:hover:before {
  transform: scale(32);
}

.card:hover .small-desc {
  transition: color 0.26s var(--vp-premium-ease);
  color: var(--vp-c-text-2);
}

.card:hover .card-title {
  transition: color 0.26s var(--vp-premium-ease);
  color: var(--vp-c-brand-1);
}

@media (prefers-reduced-motion: reduce) {
  .card:before,
  .card:hover .small-desc,
  .card:hover .card-title {
    transition: none;
    transform: none;
  }
}
</style>
