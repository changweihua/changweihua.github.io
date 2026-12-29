import fs from 'fs'
import path from 'path'
import type sharp from 'sharp'

/**
 * AVIF 编码统一配置（供 image-converter.ts / optimize-images.ts / regenerate-avif.ts 共用）
 *
 * 为什么 PNG 和 JPG 分开配：
 * - PNG 多为截图、流程图、UI 界面，含细彩线和彩色小字。默认 quality:70 + 4:2:0 会把色度分辨率砍半，
 *   实测可见 PSNR 只有 25~27dB（红箭头变淡、彩色文字发虚）。q80 + 4:4:4 后 PSNR 提升到 36~44dB。
 * - JPG 多为照片，对色度子采样不敏感，保持 q70 + 默认 4:2:0 控制产物总体积（GitHub Pages 上限 1GB）。
 */
export const AVIF_CONFIG = {
  png: { quality: 80, effort: 4, chromaSubsampling: '4:4:4' },
  photo: { quality: 70, effort: 6 },
} as const

// 编码参数或源图选择规则变更时递增此版本号，让脚本缓存自动失效重生成
export const IMAGE_ENCODER_VERSION = '2026-12-avif-v2-png-q80-444-photo-q70'

export function getAvifOptions(sourceExt: string): sharp.AvifOptions {
  return sourceExt.toLowerCase() === '.png' ? { ...AVIF_CONFIG.png } : { ...AVIF_CONFIG.photo }
}

// 同源图优先级：无损原图优先于 JPG，绝不在有原图时选用派生的有损 WebP
export const SOURCE_PRIORITY = ['.png', '.jpg', '.jpeg', '.bmp', '.tiff', '.gif', '.webp']

const dirListCache = new Map<string, Map<string, string>>()

function getDirFileMap(dir: string): Map<string, string> {
  let map = dirListCache.get(dir)
  if (!map) {
    map = new Map<string, string>()
    try {
      for (const name of fs.readdirSync(dir)) {
        if (!map.has(name.toLowerCase())) map.set(name.toLowerCase(), name)
      }
    } catch {
      // 目录不存在返回空表
    }
    dirListCache.set(dir, map)
  }
  return map
}

/** 清空目录列表缓存（批量写文件后调用） */
export function clearDirListCache(): void {
  dirListCache.clear()
}

/**
 * 给定目录与去扩展名的主文件名，找到唯一的规范原图路径。
 * 优先级：png > jpg > jpeg > ... > webp；找不到返回 null。
 */
export function resolveCanonicalSource(dir: string, stem: string): string | null {
  const files = getDirFileMap(dir)
  for (const ext of SOURCE_PRIORITY) {
    const real = files.get(`${stem}${ext}`.toLowerCase())
    if (real) {
      const p = path.join(dir, real)
      if (fs.existsSync(p) && fs.statSync(p).isFile()) return p
    }
  }
  return null
}

/**
 * 把一批候选源文件按「目录 + 主文件名」去重，每个输出基名只保留一个规范原图。
 * 消除 foo.jpg 与 foo.webp 并发覆盖同一个 foo-400w.avif 的竞态问题。
 */
export function dedupeCanonicalSources(filePaths: string[]): string[] {
  const groups = new Map<string, string[]>()
  for (const fp of filePaths) {
    const ext = path.extname(fp).toLowerCase()
    const stem = path.basename(fp, ext).toLowerCase()
    const key = `${path.dirname(fp).toLowerCase()}::${stem}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(fp)
  }
  const picked: string[] = []
  for (const group of groups.values()) {
    group.sort((a, b) => {
      const ia = SOURCE_PRIORITY.indexOf(path.extname(a).toLowerCase())
      const ib = SOURCE_PRIORITY.indexOf(path.extname(b).toLowerCase())
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
    })
    picked.push(group[0])
  }
  return picked.sort()
}
