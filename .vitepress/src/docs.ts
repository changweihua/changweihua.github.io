import { DefaultTheme, UserConfig } from 'vitepress'
import { enConfig, zhConfig } from './configs/index.ts'

const docsConfig: UserConfig<DefaultTheme.Config> = {
  base: '/',
  title: 'CMONO.NET',
  titleTemplate: ':title | CMONO.NET',
  description: '个人在线',
  appearance: true,
  // VitePress 2 只收集 SSR 阶段渲染的图标；以下图标只在 ClientOnly 区域出现
  icons: {
    include: [
      'solar:tag-bold',
      'solar:user-bold',
      'solar:stopwatch-bold',
      'solar:clock-circle-bold',
      'solar:refresh-bold',
      'solar:clock-circle-outline'
    ]
  },
  lang: 'zh-CN',
  head: [
    // ["link", { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
    ['link', { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
    // 设置 描述 和 关键词
    ['meta', { name: 'keywords', content: 'react react-admin ant 后台管理系统' }],
    [
      'meta',
      {
        name: 'description',
        content:
          '此框架使用与二次开发，前端框架使用react，UI框架使用ant-design，全局数据状态管理使用redux，ajax使用库为axios。用于快速搭建中后台页面。'
      }
    ]
  ],
  ignoreDeadLinks: [
    // ignore exact url "/playground"
    '/playground',
    // ignore all localhost links
    /^https?:\/\/localhost/,
    // ignore all links include "/repl/""
    /\/repl\//,
    // custom function, ignore all links include "ignore"
    (url) => {
      return url.toLowerCase().includes('ignore')
    }
  ],
  locales: {
    // 若果配置了root，则双击title的时候不会返回/路径下了，只会返回在link路径下
    // root: { label: "简体中文", lang: "zh-CN", link: "/zh-CN/",  ...zhConfig },
    'zh-CN': { label: '简体中文', lang: 'zh-CN', link: '/zh-CN/', ...zhConfig },
    'en-US': { label: 'English', lang: 'en-US', link: '/en-US/', ...enConfig }
  }
}

export { docsConfig }
