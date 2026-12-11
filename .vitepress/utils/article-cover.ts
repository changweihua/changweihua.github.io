import { createHash } from 'node:crypto'
import { Avatar, Style } from '@dicebear/core'
import shapes from '@dicebear/styles/shapes.json' with { type: 'json' }
import landscape from '@dicebear/styles/landscape.json' with { type: 'json' }
import waves from '@dicebear/styles/waves.json' with { type: 'json' }
import rings from '@dicebear/styles/rings.json' with { type: 'json' }
import stripes from '@dicebear/styles/stripes.json' with { type: 'json' }

// marbles 是人脸风格，不适合做抽象封面
const STYLE_DEFINITIONS = [shapes, landscape, waves, rings, stripes]
const coverStyles = STYLE_DEFINITIONS.map((definition) => new Style(definition as any))

type Frontmatter = Record<string, unknown>

export interface ResolvedCover {
  cover: string
  coverAlt?: string
  source: 'frontmatter' | 'body' | 'generated'
}

function ensureLeadingSlash(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/')
  return normalized.startsWith('/') ? normalized : `/${normalized}`
}

export function calculateHash(content: string): string {
  return createHash('md5').update(content).digest('hex').slice(0, 8)
}

export function hashArticlePath(filePath: string): string {
  return calculateHash(ensureLeadingSlash(filePath))
}

export function createRandomCover(hash: string): string {
  const index = parseInt(hash.slice(0, 2), 16) % coverStyles.length
  return new Avatar(coverStyles[index], { seed: hash, size: 400 }).toDataUri()
}

export function findFirstImage(src: string): string {
  const match = src.match(/!\[(.*?)\]\((.*?)\)/)
  return match?.[2] ?? ''
}

export function resolveCover(
  src: string | undefined,
  frontmatter: Frontmatter,
  filePath: string
): ResolvedCover {
  const frontmatterCover = typeof frontmatter.cover === 'string' ? frontmatter.cover.trim() : ''
  if (frontmatterCover) {
    return {
      cover: frontmatterCover,
      coverAlt: typeof frontmatter.coverAlt === 'string' ? frontmatter.coverAlt : undefined,
      source: 'frontmatter'
    }
  }

  const bodyCover = src ? findFirstImage(src) : ''
  if (bodyCover) {
    return {
      cover: bodyCover,
      coverAlt: typeof frontmatter.coverAlt === 'string' ? frontmatter.coverAlt : undefined,
      source: 'body'
    }
  }

  const hash = hashArticlePath(filePath)
  return {
    cover: createRandomCover(hash),
    coverAlt: '随机生成的封面',
    source: 'generated'
  }
}
