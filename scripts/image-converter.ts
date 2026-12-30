// image-converter.ts
// 全仓库唯一的响应式图片变体生成脚本（只生成 -Nw.webp，不生成 AVIF / JXL / 无后缀派生 WebP）
// 用法：
//   npm run image:convert            # 增量生成/补齐 public 下所有源图的 4 档 -Nw.webp
//   npm run image:convert -- --force # 强制按当前参数重新编码全部 -Nw.webp
//   npm run image:build              # 等价别名，同样指向本脚本
//
// 关键约束：
// 1. 同一主文件名（stem）只选一个规范原图（png > jpg > jpeg > webp），严禁从派生有损 WebP 二次转码。
// 2. 4 档宽度固定为 400 / 800 / 1200 / 1600，使用 withoutEnlargement（不超过原图像素宽度）。
//    多个档位若因 withoutEnlargement 得到相同实际像素宽度，复用同一份编码 Buffer 写入全部 4 个文件名，
//    保证前端 srcset 里的 4 个 -Nw.webp 地址全部真实存在、绝不 404。
// 3. 全部原子写入（.tmp 后 rename），避免中断产生半截文件。

import fs from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import sharp from 'sharp'
import { getWebpOptions, IMAGE_ENCODER_VERSION, dedupeCanonicalSources } from './image-format-config'

sharp.concurrency(2)

const PUBLIC_DIR = path.join(process.cwd(), 'public')
const CACHE_FILE = path.join(process.cwd(), '.image-cache.json')
const WIDTHS = [400, 800, 1200, 1600]
const CONCURRENCY = 4

// 不处理 gif（避免动画 gif 被压成静态图）和 svg
const SOURCE_EXTS = ['.jpg', '.jpeg', '.png', '.webp']
const FORCE = process.argv.includes('--force')

const fileExists = (p: string): boolean => existsSync(p)

const findImages = async (dir: string): Promise<string[]> => {
  const images: string[] = []
  let entries
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return images
  }
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
      images.push(...(await findImages(fullPath)))
    } else if (entry.isFile() && SOURCE_EXTS.includes(path.extname(entry.name).toLowerCase())) {
      const stem = path.basename(entry.name, path.extname(entry.name))
      if (/-\d+w$/i.test(stem)) continue
      images.push(fullPath)
    }
  }
  return dedupeCanonicalSources(images)
}

async function writeFileAtomic(targetPath: string, data: Buffer): Promise<void> {
  const tmpPath = `${targetPath}.tmp-${process.pid}-${Math.random().toString(36).slice(2, 8)}`
  try {
    await fs.writeFile(tmpPath, data)
    await fs.rename(tmpPath, targetPath)
  } catch (e) {
    await fs.unlink(tmpPath).catch(() => {})
    throw e
  }
}

async function generateWebpWidths(input: string, base: string): Promise<void> {
  const meta = await sharp(input).metadata()
  const swapDims = meta.orientation !== undefined && meta.orientation >= 5 && meta.orientation <= 8
  const rotatedWidth = (swapDims ? meta.height : meta.width) || 0

  const bufferByOutWidth = new Map<number, Buffer>()
  for (const w of WIDTHS) {
    const outW = rotatedWidth > 0 ? Math.min(w, rotatedWidth) : w
    let buf = bufferByOutWidth.get(outW)
    if (!buf) {
      buf = await sharp(input)
        .rotate()
        .resize(w, null, { withoutEnlargement: true })
        .webp(getWebpOptions())
        .toBuffer()
      bufferByOutWidth.set(outW, buf)
    }
    await writeFileAtomic(`${base}-${w}w.webp`, buf)
  }
}

async function processImage(filePath: string, cache: Record<string, any>): Promise<'changed' | 'skipped' | 'error'> {
  const ext = path.extname(filePath).toLowerCase()
  if (!SOURCE_EXTS.includes(ext)) return 'skipped'

  const dir = path.dirname(filePath)
  const base = path.join(dir, path.basename(filePath, ext))

  try {
    const stat = await fs.stat(filePath)
    const { mtimeMs, size } = stat

    const outputsExist = WIDTHS.every(w => fileExists(`${base}-${w}w.webp`))
    const cached = cache[filePath]
    if (
      !FORCE &&
      cached &&
      cached.encoderVersion === IMAGE_ENCODER_VERSION &&
      cached.mtimeMs === mtimeMs &&
      cached.size === size &&
      outputsExist
    ) {
      return 'skipped'
    }

    await generateWebpWidths(filePath, base)

    cache[filePath] = {
      mtimeMs,
      size,
      encoderVersion: IMAGE_ENCODER_VERSION,
      widths: WIDTHS,
    }
    return 'changed'
  } catch (e) {
    console.error(`❌ 处理失败 ${filePath}:`, (e as Error).message)
    return 'error'
  }
}

async function runWithConcurrency(items: string[], cache: Record<string, any>, limit: number) {
  const errors: string[] = []
  let done = 0, skip = 0, failed = 0
  const queue = [...items]
  const startedAt = Date.now()
  const worker = async () => {
    while (queue.length > 0) {
      const item = queue.shift()!
      try {
        const r = await processImage(item, cache)
        if (r === 'changed') done++
        else if (r === 'skipped') skip++
        else failed++
      } catch (e) {
        errors.push(`${e}`)
        failed++
      }
      const processed = done + skip + failed
      if (processed % 50 === 0 || processed === items.length) {
        console.log(`📊 进度 ${processed}/${items.length} | 更新 ${done} 跳过 ${skip} 失败 ${failed} | 耗时 ${((Date.now() - startedAt) / 1000).toFixed(1)}s`)
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()))
  return { done, skip, failed, errors }
}

async function loadCache() {
  try {
    return JSON.parse(await fs.readFile(CACHE_FILE, 'utf-8'))
  } catch {
    return {}
  }
}

async function saveCache(cache: Record<string, any>) {
  await fs.writeFile(CACHE_FILE, JSON.stringify(cache, null, 2))
}

(async () => {
  console.log('🖼️  WebP 响应式变体生成（唯一脚本）')
  console.log(`📁 图片目录: ${PUBLIC_DIR} | 宽度: [${WIDTHS.join(', ')}] | FORCE: ${FORCE}`)

  const cache = await loadCache()
  const images = await findImages(PUBLIC_DIR)
  console.log(`🔍 规范源图（去重后）: ${images.length} 个`)

  const { done, skip, failed, errors } = await runWithConcurrency(images, cache, CONCURRENCY)
  await saveCache(cache)

  console.log(`✅ 完成：更新 ${done}，跳过 ${skip}，失败 ${failed}，队列异常 ${errors.length}`)
  if (errors.length > 0) console.log('错误详情:', errors.slice(0, 10))
  if (failed > 0) process.exitCode = 1
})()
