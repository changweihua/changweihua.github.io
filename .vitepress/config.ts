// .vitepress/config.ts
import type { HeadConfig, UserConfig } from 'vitepress'
import { fileURLToPath } from 'node:url'
import { groupIconVitePlugin } from 'vitepress-plugin-group-icons'
import MdH1 from 'vitepress-plugin-md-h1'
import { RssPlugin } from 'vitepress-plugin-rss'
import llmstxtPlugin from 'vitepress-plugin-llmstxt'

// 子配置
import { docsConfig } from './src/docs.ts'
import { head } from './src/head.ts'
import { markdown } from './src/markdown.ts'
import { RSS } from './src/rss.ts'
import { themeConfig } from './src/theme.ts'
import { handleHeadMeta } from './utils/handleHeadMeta.ts'
import { aliasLangPlugin } from './plugins/aliasLangPlugin.ts'

const customElements = ['mjx-container', 'mjx-assistive-mml', 'math', 'hover-tilt', 'my-button', 'm-hero-logo']

export default {
  ...docsConfig,
  head,
  themeConfig,
  markdown,
  sitemap: {
    hostname: 'https://changweihua.github.io',
    lastmodDateOnly: false
  },
  async transformHead(context): Promise<HeadConfig[]> {
    return handleHeadMeta(context)
  },
  transformPageData(pageData) {
    const { isNotFound, relativePath } = pageData
    if (isNotFound) {
      pageData.title = 'Not Found'
    }
    if (relativePath.includes('blog')) {
      pageData.titleTemplate = ':title | Blog'
    }
    // 纯内存派生 categories：不回写 md 文件、不使用随机 permalink、构建结果完全确定
    if (!pageData.frontmatter.categories) {
      const dirs = relativePath.split('/').slice(0, -1).filter(Boolean)
      if (dirs.length) pageData.frontmatter.categories = dirs
    }
    const pageHead = (pageData.frontmatter.head ??= [])
    const inject_content = pageData.frontmatter.inject_content
    if (inject_content && Array.isArray(inject_content)) {
      inject_content.forEach((item) => {
        const { type, contribution, content } = item
        const headEntry = [type, contribution || {}, content || ''].filter(Boolean)
        pageHead.push(headEntry as HeadConfig)
      })
      delete pageData.frontmatter.inject_content
    }
  },
  vite: {
    optimizeDeps: {
      exclude: ['vitest']
    },
    server: {
      watch: {
        ignored: ['**/__test__/**']
      }
    },
    plugins: [
      aliasLangPlugin({
        gitignore: 'txt'
      }),
      groupIconVitePlugin({
        customIcon: {
          ae: 'logos:adobe-after-effects'
        }
      }),
      MdH1({
        ignoreList: ['/gallery/'],
        beforeInject: (_frontmatter, id, _title) => {
          if (id.includes('/resume')) return false
          if (id.includes('/me.')) return false
        }
      }),
      RssPlugin(RSS),
      llmstxtPlugin({
        // 插件默认在 config.ignore 为空时不设置任何 ignore，会把 node_modules 里数千个 md 全量渲染成 excerpt，导致 dev/build 卡死与内存暴涨
        ignore: [
          '**/node_modules/**',
          '**/.vitepress/**',
          '**/.workbuddy/**',
          '**/.github/**',
          '**/public/**',
          '**/dist*/**',
          '**/scripts/**',
          '**/plugins/**',
          '**/src/**',
          '**/typings/**',
          '**/utils/**',
          '**/deploy/**',
          '**/mock/**',
          '**/fake/**'
        ]
      })
    ],
    build: {
      sourcemap: false,
      chunkSizeWarningLimit: 1000,
      cssMinify: 'lightningcss'
      // 不写手动 codeSplitting 分组：VitePress 客户端构建使用上游 chunkName（framework/theme + 自动拆包），
      // 重库依赖通过主题 defineAsyncComponent 建立动态导入边界来实现按需加载。
    },
    dev: {
      sourcemap: {
        css: true
      }
    },
    css: {
      lightningcss: {
        errorRecovery: true,
        targets: (await import('lightningcss')).browserslistToTargets(
          (await import('browserslist')).default('>= 0.25%')
        ),
        pseudoClasses: {},
        drafts: {
          customMedia: true
        },
        cssModules: {
          pattern: '[name]__[local]___[hash]'
        }
      },
      preprocessorMaxWorkers: 3,
      preprocessorOptions: {
        scss: {
          additionalData: `@use "@vp/theme/styles/variables.scss" as vars;`
        }
      }
    },
    ssr: {
      external: [
        'mark.js',
        'vue3-next-qrcode',
        'vitepress-plugin-tabs',
        'vitepress-plugin-detype',
        'vitepress-plugin-npm-commands',
        'hover-tilt'
      ],
      noExternal: [
        'vitepress-plugin-nprogress',
        'vitepress-component-medium-zoom',
        'vitepress-plugin-bprogress',
        'date-fns'
      ]
    },
    resolve: {
      alias: [
        {
          find: /^.*\/VPFooter\.vue$/,
          replacement: fileURLToPath(new URL('./components/LiquidPageFooter.vue', import.meta.url))
        },
        { find: '@', replacement: fileURLToPath(new URL('../src', import.meta.url)) },
        { find: 'public', replacement: fileURLToPath(new URL('../public', import.meta.url)) },
        { find: '@vp', replacement: fileURLToPath(new URL('../.vitepress', import.meta.url)) },
        { find: '@demo', replacement: fileURLToPath(new URL('../src/demos', import.meta.url)) },
        // mermaid 内部 dayjs / cytoscape 深路径兼容（替代 withMermaid 注入的别名）
        { find: 'dayjs/plugin/advancedFormat.js', replacement: 'dayjs/esm/plugin/advancedFormat' },
        { find: 'dayjs/plugin/customParseFormat.js', replacement: 'dayjs/esm/plugin/customParseFormat' },
        { find: 'dayjs/plugin/isoWeek.js', replacement: 'dayjs/esm/plugin/isoWeek' },
        { find: 'cytoscape/dist/cytoscape.umd.js', replacement: 'cytoscape/dist/cytoscape.esm.js' }
      ]
    }
  },
  vue: {
    template: {
      compilerOptions: {
        isCustomElement: (tag) => tag.includes('mjx-') || customElements.includes(tag)
      }
    }
  }
} satisfies UserConfig
