// vite.config.ts
import { defineConfig } from 'vite'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { viteDemoPreviewPlugin } from '@vitepress-code-preview/plugin'
import vueStyledPlugin from '@vue-styled-components/plugin'
import UnoCSS from 'unocss/vite'
import IconsResolver from 'unplugin-icons/resolver'
import Icons from 'unplugin-icons/vite'
import Components from 'unplugin-vue-components/vite'
import versionInjector from 'unplugin-version-injector/vite'
import mkcert from 'vite-plugin-mkcert'
import { Schema, ValidateEnv } from '@julr/vite-plugin-validate-env'
import { envParse } from 'vite-plugin-env-parse'
import { loadEnv } from 'vite'
import { FileSystemIconLoader } from 'unplugin-icons/loaders'
import { fileURLToPath } from 'node:url'
import versionPlugin from './plugins/vite-plugin-version.ts'

function getEnvValue(mode: string, target: string) {
  const value = loadEnv(mode, process.cwd())[target]
  return value
}

/**
 * 包装 viteDemoPreviewPlugin：
 * 原版 transform / handleHotUpdate 对所有 .md 无条件跑 remark-parse + remark-stringify，
 * 即使文件里没有任何 :::demo 代码块。remark-stringify 会把多行 <Component ... /> 当成段落文本，
 * 把 < 转义成 \<、吞掉缩进，导致块级自定义组件（如 AnnualBoardingPass）无法渲染或吞掉后续正文。
 * 这里前置过滤：只把包含 :::demo 的 md 交给它处理，其余文件原样放行。
 */
function safeDemoPreviewPlugin() {
  const plugin = viteDemoPreviewPlugin() as any
  const rawTransform = plugin.transform.bind(plugin)
  const rawHandleHotUpdate = plugin.handleHotUpdate?.bind(plugin)

  plugin.transform = function (code: string, id: string, ...rest: any[]) {
    if (!id.endsWith('.md') || !code.includes(':::demo')) return undefined
    return rawTransform(code, id, ...rest)
  }

  if (rawHandleHotUpdate) {
    plugin.handleHotUpdate = async function (ctx: any, ...rest: any[]) {
      if (ctx.file.endsWith('.md')) {
        const content = await ctx.read()
        if (!content.includes(':::demo')) return undefined
        return rawHandleHotUpdate({ ...ctx, read: () => content }, ...rest)
      }
      return rawHandleHotUpdate(ctx, ...rest)
    }
  }

  return plugin
}

export default defineConfig(({ mode }) => {
  const isProduction = mode === 'production'

  // 公共插件（始终启用）
  const sharedPlugins = [
    vueJsx(),
    // 代码预览插件：仅处理含 :::demo 的 md，避免无 demo 页面被 remark 重写破坏自定义组件标签
    safeDemoPreviewPlugin(),
    Components({
      dirs: ['./src/components', '.vitepress/components'],
      dts: 'typings/components.d.ts',
      include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
      resolvers: [
        IconsResolver({
          prefix: 'icon',
          strict: true,
          customCollections: ['cmono'] // 需要注册你的集合名
        })
      ]
    }),
    Icons({
      compiler: 'vue3',
      autoInstall: true,
      scale: 1.2,
      defaultStyle: '',
      defaultClass: '',
      customCollections: {
        cmono: FileSystemIconLoader('./src/assets/icons/mono')
      }
    }),
    UnoCSS(),
    vueStyledPlugin(),
    versionInjector(),
    versionPlugin({
      versionKey: 'my_app_version',
      timeKey: 'my_build_time',
      generateVersionJson: true,
      gitCommand: 'git describe --tags --always',
      onBuildComplete: (info) => {
        console.log('构建完成，版本:', info.version)
      }
    })
  ]

  // 仅开发环境启用的插件
  const devPlugins = isProduction
    ? []
    : [
        ValidateEnv({
          validator: 'builtin',
          schema: {
            VITE_APP_PRIMARY_COLOR: Schema.string()
          }
        }),
        envParse(),
        {
          name: 'dev-error-handler',
          configureServer(server: any) {
            server.middlewares.use('/api', (req: any, _res: any, next: any) => {
              console.log(`🔍 API Request: ${req.method} ${req.url}`)
              next()
            })
          }
        },
        mkcert({
          savePath: './certs',
          autoUpgrade: false,
          force: false
        })
      ]

  const prodPlugins = isProduction ? [] : []

  return {
    plugins: [...sharedPlugins, ...devPlugins, ...prodPlugins],

    experimental: {
      // bundledDev: true,
      importGlobRestoreExtension: true,
      hmrPartialAccept: true
    },

    html: {
      additionalAssetSources: {
        'html-import': {
          srcAttributes: ['src']
        },
        img: {
          srcAttributes: ['data-src-dark', 'data-src-light']
        }
      }
    },

    resolve: {
      alias: [
        { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
        { find: 'public', replacement: fileURLToPath(new URL('./public', import.meta.url)) },
        { find: '@vp', replacement: fileURLToPath(new URL('./.vitepress', import.meta.url)) },
        { find: '@demo', replacement: fileURLToPath(new URL('./src/demos', import.meta.url)) }
      ]
    },

    server: {
      host: '0.0.0.0',
      port: 4200,
      open: true,
      hmr: {
        overlay: true
      }
    },

    build: {
      rolldownOptions: {
        checks: {
          invalidAnnotation: false
        },
        output: {
          // codeSplitting 由 VitePress 统一管理（framework/theme + 自动拆包）
          // chunkFileNames: 'assets/js/[name]-[hash:8].js',
          //   entryFileNames: 'assets/js/entry-[name]-[hash:8].js',
          //assetFileNames: 'assets/[ext]/[name]-[hash:8].[ext]',

          //minifyInternalExports: true, // 启用内部导出重命名，可增强压缩效果

          //legalComments: 'none', // 去除许可证注释，减小体积
        }
      },
      cssMinify: 'lightningcss'
    },

    clearScreen: false,

    // 注意：以下构建配置已全部移至 .vitepress/config.ts，此处不再保留
    // 但为了开发服务器正常运行，可保留空的 build 或完全省略
    define: {
      __VUE_PROD_DEVTOOLS__: false,
      __VUE_OPTIONS_API__: true,
      'process.env': {},
      'process.env.RSS_BASE': JSON.stringify(`${getEnvValue(mode, 'VITE_APP_RSS_BASE_URL')}`)
    },

    optimizeDeps: {
      entries: ['zh-CN/**/*.md', 'zh-CN/**/*.vue', '.vitepress/**/*.ts', '.vitepress/**/*.vue'],
      include: [
        'mermaid',
        'dayjs',
        'debug',
        '@braintree/sanitize-url',
        'cytoscape',
        'cytoscape-cose-bilkent',
        // 第一次已构建的（可省略，但列出能加快扫描）
        'echarts',
        'lodash-es',
        'three',
        'animejs',
        'medium-zoom',
        '@vueuse/components',
        'deepmerge-ts',
        'vitepress-component-medium-zoom',
        'vitepress-plugin-llmstxt/client',
        // 第二次才发现的，强制提前构建
        'dompurify',
        'marked'
      ],
      exclude: ['vitepress']
    }
  }
})
