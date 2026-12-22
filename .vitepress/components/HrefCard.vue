<script setup lang="ts">
interface Props {
    url: string
    title: string
    description: string
    logo: string
}

const props = withDefaults(defineProps<Props>(), {
    url: '',
    title: '',
    description: '',
    logo: '',
})
</script>


<template>
    <div class="href-card premium-surface premium-squircle premium-corner-card premium-press">
        <a :href="props.url" target="_blank">
            <p class="description">{{ props.title }}<br><span>{{ props.description }}</span></p>
            <div class="logo">
                <img alt="logo" width="70px" height="70px" :src="props.logo" />
            </div>
        </a>
    </div>
</template>

<style scoped>
/* 视觉层由 premium-surface / premium-squircle / premium-press 提供。
   hover 只提亮边框，文字颜色不变，保证正文可读性。 */
.href-card {
    padding: 8px 16px 8px 8px;
    margin-top: 15px;
}

.href-card:hover {
    border-color: color-mix(in srgb, var(--vp-c-brand-1) 55%, transparent);
}

/* 链接样式 */
.href-card a {
    display: flex;
    align-items: center;
    text-decoration: none;
}

/* 描述链接文字 */
.href-card .description {
    flex: 1;
    font-weight: 500;
    font-size: 16px;
    line-height: 25px;
    color: var(--vp-c-text-1);
    margin: 0 0 0 16px;
    transition: color 0.5s;
}

/* 描述链接文字2 */
.href-card .description span {
    font-size: 14px;
}

/* logo图片 */
.href-card .logo img {
    width: 80px;
    object-fit: contain;
}

</style>
