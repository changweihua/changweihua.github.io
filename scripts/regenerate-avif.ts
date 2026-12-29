// regenerate-avif.ts
// 用法：
//   npm run image:avif:rebuild              # 按统一参数从规范原图全量重建 public 下所有现有 AVIF
//   npm run image:avif:rebuild -- --dry-run # 只检查源图映射与预估变化，不写文件
//
// 与 image:convert 的区别：只重写 .avif 文件，不动 .webp 和原图，适合修复 AVIF 失真。

import fs from 'node:fs/promises'
import { statSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { getAvifOptions, resolveCanonicalSource, clearDirListCache } from './image-format-config'

const PUBLIC_DIR = path.join(process.cwd(), 'public')
const DRY_RUN = process.argv.includes('--dry-run')
const CONCURRENCY = Math.max(4, Math.min(8, os.cpus().length))

// 每个 sharp 编码实例只开 1 个线程，由外层 worker 池并行，避免 aom 多线程互相争抢卡死
sharp.concurrency(1)

async function findAvifFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!entry.name.startsWith('.') && entry.name !== 'node_modules') out.push(...(await findAvifFiles(full)))
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.avif')) {
      out.push(full)
    }
  }
  return out
}

async function main() {
  const startedAt = Date.now()
  const avifFiles = (await findAvifFiles(PUBLIC_DIR)).toSorted()
  console.log(`🖼️  AVIF 全量重建: 共发现 ${avifFiles.length} 个 .avif 文件，并发 ${CONCURRENCY}${DRY_RUN ? ' (dry-run)' : ''}`)

  let done = 0
  let failed = 0
  let missingOrig = 0
  let oldBytes = 0
  let newBytes = 0
  const errors: string[] = []

  const queue = [...avifFiles]
  const worker = async () => {
    while (queue.length > 0) {
      const avifPath = queue.shift()!
      try {
        const base = path.basename(avifPath, '.avif')
        const m = base.match(/^(.*)-(\d+)w$/)
        const stem = m ? m[1] : base
        const targetWidth = m ? Number(m[2]) : null
        const dir = path.dirname(avifPath)
        const origPath = resolveCanonicalSource(dir, stem)
        const curSize = statSync(avifPath).size

        if (!origPath) {
          missingOrig++
          oldBytes += curSize
          newBytes += curSize
          console.warn(`  ⚠️ 找不到原图，保留原 AVIF: ${path.relative(process.cwd(), avifPath)}`)
          continue
        }

        const srcExt = path.extname(origPath).toLowerCase()
        const buf = await sharp(origPath)
          .rotate() // 先应用 EXIF 方向再剥元数据
          .resize(targetWidth, null, { withoutEnlargement: true })
          .avif(getAvifOptions(srcExt))
          .toBuffer()

        // 校验输出非空且可解码
        const meta = await sharp(buf).metadata()
        if (!meta.width || buf.length === 0) throw new Error('生成的 AVIF 为空或无法解析')

        oldBytes += curSize
        newBytes += buf.length

        if (!DRY_RUN) {
          // 原子替换：先写临时文件再 rename，避免中断产生半截文件
          const tmpPath = `${avifPath}.tmp-${process.pid}-${done}`
          await fs.writeFile(tmpPath, buf)
          await fs.rename(tmpPath, avifPath)
        }

        done++
        if (done % 50 === 0) {
          console.log(
            `  进度 ${done}/${avifFiles.length} | 当前增量 ${((newBytes - oldBytes) / 1e6).toFixed(2)} MB | 耗时 ${((Date.now() - startedAt) / 1000).toFixed(0)}s`
          )
        }
      } catch (e) {
        failed++
        errors.push(`${path.basename(avifPath)}: ${(e as Error).message}`)
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  clearDirListCache()

  const deltaMB = (newBytes - oldBytes) / 1e6
  console.log('\n✅ AVIF 重建完成')
  console.log(`   成功: ${done}  失败: ${failed}  缺原图保留原文件: ${missingOrig}`)
  console.log(`   AVIF 总大小: ${(oldBytes / 1e6).toFixed(3)} MB → ${(newBytes / 1e6).toFixed(3)} MB (变化 ${deltaMB >= 0 ? '+' : ''}${deltaMB.toFixed(3)} MB)`)
  console.log(`   预计站点 dist 总大小约为: ${(990.144 + deltaMB).toFixed(2)} MB（CI 阈值为 1000 MB）`)
  if (errors.length > 0) console.log('   错误明细:', errors.slice(0, 20))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
