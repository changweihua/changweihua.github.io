import fs from 'fs'
import path from 'path'
import type sharp from 'sharp'

/**
 * WebP 编码统一配置（全仓库唯一宽度变体生成脚本为 scripts/image-converter.ts）
 *
 * 为什么主力用 WebP 而不是全量 AVIF：
 * - AVIF 在 PNG 截图上需要 q80 + 4:4:4 才不失真，体积与编码耗时大幅上升（全量 4 档约 285MB，编码近 1 小时），
 *   直接冲击 GitHub Pages 1GB 部署上限。
 * - WebP q80 对照片与截图都稳定，编码为毫秒~百毫秒级，4 档 -Nw.webp 总量可控。
 */
export const WEBP_CONFIG = {
  quality: 80,
  effort: 4,
} as const

export function getWebpOptions(): sharp.WebpOptions {
  return { ...WEBP_CONFIG }
}

// 编码参数或源图选择规则变更时递增此版本号，让脚本缓存自动失效重生成
export const IMAGE_ENCODER_VERSION = '2026-12-webp-v1-q80-effort4'

// 同源图优先级：无损原图优先于 JPG，绝不在有原图时选用派生的有损 WebP
export const SOURCE_PRIORITY = ['.png', '.jpg', '.jpeg', '.bmp', '.tiff', '.webp']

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
 * 消除 foo.jpg 与派生 foo.webp 并发覆盖同一个 foo-400w.webp 的竞态问题。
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
  return picked.toSorted()
}
