// scripts/split-misans.ts
// MiSans 字体按 unicode-range 分片生成（解决单字重全量 woff2 ~4.8MB、首屏多字重下载 15~20MB 的问题）
// 用法：npm run font:misans
//
// 产物：
//   1. public/fonts/misans/<hash>.woff2 —— 切片文件名即内容 hash，天然防缓存串版本
//   2. .vitepress/theme/styles/mi-sans.scss —— 直接生成合并后的 @font-face（带 unicode-range），
//      由 theme/index.ts 原有 import 引入，不额外增加一次 CSS 网络请求，也不用往 <head> 手动加 link
//
// 字重说明：
//   这套 MiSans 内部 OS/2.usWeightClass 是非标值（Regular=330, Medium=380, Semibold=520, Bold=630），
//   之前 SCSS 里 800 映射 Demibold 等规则是错乱的。这里统一按 CSS 标准字重声明 4 档：
//   400 Regular、500 Medium、600 Semibold、700 Bold。
//   CSS 中 font-weight:300 会按规范自动匹配 400，font-weight:800 自动匹配 700，不伪造加粗。
//   同时去掉 cn-font-split 默认生成的 local("MiSans")，避免访客本机同名旧字体干扰字重与字形。

import fs from 'fs'
import path from 'path'
import zlib from 'zlib'
import { fontSplit } from 'cn-font-split'

const SRC_DIR = path.join(process.cwd(), '.vitepress/assets/MiSans/woff2')
const OUT_DIR = path.join(process.cwd(), 'public/fonts/misans')
const SCSS_OUT = path.join(process.cwd(), '.vitepress/theme/styles/mi-sans.scss')
const URL_PREFIX = '/fonts/misans/'

const WEIGHTS = [
  { weight: 400, file: 'MiSans-Regular.woff2' },
  { weight: 500, file: 'MiSans-Medium.woff2' },
  { weight: 600, file: 'MiSans-Semibold.woff2' },
  { weight: 700, file: 'MiSans-Bold.woff2' },
]

async function main() {
  // 清空旧切片目录，避免历史遗留 hash 文件无限堆积撑大 dist
  fs.rmSync(OUT_DIR, { recursive: true, force: true })
  fs.mkdirSync(OUT_DIR, { recursive: true })

  const cssChunks: string[] = []
  let sliceCount = 0
  let sliceBytes = 0

  for (const { weight, file } of WEIGHTS) {
    const srcPath = path.join(SRC_DIR, file)
    if (!fs.existsSync(srcPath)) {
      throw new Error(`找不到源字体: ${srcPath}（请确认 .vitepress/assets/MiSans/woff2 下保留源字体文件）`)
    }

    let cssText = ''
    await fontSplit({
      input: srcPath,
      outDir: OUT_DIR,
      silent: true,
      css: {
        fontFamily: 'MiSans',
        fontWeight: String(weight),
        fontStyle: 'normal',
        fontDisplay: 'swap',
      },
      outputFile: async (fileName, data) => {
        if (fileName.endsWith('.css')) {
          cssText = typeof data === 'string' ? data : Buffer.from(data).toString('utf8')
          return
        }
        if (fileName.endsWith('.woff2')) {
          const dest = path.join(OUT_DIR, path.basename(fileName))
          await fs.promises.writeFile(dest, data)
          const sz = fs.statSync(dest).size
          sliceBytes += sz
          sliceCount++
        }
        // 其余 .proto / .html / .bin 报告文件全部忽略，不写入 public
      },
    })

    if (!cssText) throw new Error(`未捕获到 ${file} 生成的 CSS`)

    const cleaned = cssText
      // 去掉 local("MiSans") 以及可能存在的多个 local(...)
      .replace(/(?:local\([^)]*\),?\s*)+/g, '')
      // url("./xxxx.woff2") -> url("/fonts/misans/xxxx.woff2")
      .replace(/url\(["']?\.\//g, `url("${URL_PREFIX}`)
      .replace(/\)format\(/g, ') format(')
      // 清理顶部注释块，减小 CSS 体积
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim()

    cssChunks.push(`/* MiSans weight ${weight} */\n${cleaned}`)
    console.log(`✅ 字重 ${weight} (${file}) 切片完成`)
  }

  const header = `// 由 npm run font:misans (scripts/split-misans.ts) 自动生成，请勿手改
// 共 ${sliceCount} 个切片，切片文件位于 public/fonts/misans/，通过 unicode-range 按需下载
`
  const fullCss = header + cssChunks.join('\n') + '\n'
  fs.writeFileSync(SCSS_OUT, fullCss, 'utf8')

  const gzBytes = zlib.gzipSync(Buffer.from(fullCss)).length
  console.log('\n🎉 MiSans 分片生成完毕')
  console.log(`   切片数: ${sliceCount} 个 .woff2，总计 ${(sliceBytes / 1048576).toFixed(2)} MB（位于 public/fonts/misans/）`)
  console.log(`   mi-sans.scss 原始大小 ${(fullCss.length / 1024).toFixed(0)} KB，gzip 后约 ${(gzBytes / 1024).toFixed(0)} KB`)
}

main().catch((err) => {
  console.error('❌ 生成失败:', err)
  process.exit(1)
})
