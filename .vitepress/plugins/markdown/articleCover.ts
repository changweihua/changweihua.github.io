import type { MarkdownIt, Token } from 'markdown-it'
import { resolveCover } from '../../utils/article-cover.ts'

const ARTICLE_COVER_INSERTED = Symbol('articleCoverInserted')

export interface ArticleCoverPluginOptions {
  /** 返回 true 的页面才插入封面 */
  include?: (relativePath: string) => boolean
  /** 插入位置：H1 之后或文章最前面 */
  position?: 'after-title' | 'before-title'
  /** 包裹图片的段落 class */
  className?: string
  /** 覆盖 alt；不传时使用 frontmatter.coverAlt / 标题 / 默认文案 */
  alt?: string
  /** true = 只给没有 frontmatter.cover、也没有正文首图的文章补图 */
  onlyIfMissing?: boolean
}

interface ResolvedOptions {
  include: (relativePath: string) => boolean
  position: 'after-title' | 'before-title'
  className: string
  alt?: string
  onlyIfMissing: boolean
}

function isBlogArticle(relativePath: string): boolean {
  if (!relativePath) return false
  const normalized = relativePath.replace(/\\/g, '/')
  return normalized.includes('/blog/') && !/\/blog\/(?:index|README)\.md$/i.test(normalized)
}

function findInsertIndex(tokens: Token[], position: 'after-title' | 'before-title'): number {
  if (position === 'before-title') return 0

  for (let i = 0; i < tokens.length - 2; i++) {
    const open = tokens[i]
    const inline = tokens[i + 1]
    const close = tokens[i + 2]
    if (open.type === 'heading_open' && open.tag === 'h1' && inline.type === 'inline' && close.type === 'heading_close') {
      return i + 3
    }
  }
  return 0
}

function createCoverTokens(state: any, src: string, alt: string, className: string): Token[] {
  const paragraphOpen = new state.Token('paragraph_open', 'p', 1)
  paragraphOpen.attrSet('class', className)

  const inline = new state.Token('inline', '', 0)
  const image = new state.Token('image', 'img', 0)
  image.attrs = [
    ['src', src],
    ['alt', alt],
    ['loading', 'lazy'],
    ['decoding', 'async']
  ]
  const altToken = new state.Token('text', '', 0)
  altToken.content = alt
  image.children = [altToken]
  inline.children = [image]

  return [paragraphOpen, inline, new state.Token('paragraph_close', 'p', -1)]
}

/**
 * 在 markdown-it 解析阶段同步插入文章封面。
 * 不覆写 fence，不碰 renderer.image，和现有 picture 插件共存。
 */
export function articleCoverPlugin(md: MarkdownIt, userOptions: ArticleCoverPluginOptions = {}) {
  const options: ResolvedOptions = {
    include: isBlogArticle,
    position: 'after-title',
    className: 'article-cover',
    onlyIfMissing: true,
    ...userOptions
  }

  md.core.ruler.push('article_cover', (state) => {
    const env = state.env as any
    const relativePath = env?.relativePath ?? ''
    if (!options.include(relativePath)) return
    if (env?.[ARTICLE_COVER_INSERTED]) return

    // VitePress 渲染 excerpt 时会复用 env，但 state.src 是摘要而非 env.content。
    // 这里跳过摘要渲染，避免博客卡片里也插入一张封面。
    if (env?.content && state.src !== env.content) return

    const frontmatter = (env?.frontmatter ?? {}) as Record<string, unknown>
    const resolved = resolveCover(state.src, frontmatter, relativePath)

    if (options.onlyIfMissing && resolved.source !== 'generated') return

    const title = typeof frontmatter.title === 'string' ? frontmatter.title : ''
    const alt = options.alt || resolved.coverAlt || title || '文章封面'
    const tokens = createCoverTokens(state, resolved.cover, alt, options.className)
    const insertIndex = findInsertIndex(state.tokens, options.position)

    state.tokens.splice(insertIndex, 0, ...tokens)
    env[ARTICLE_COVER_INSERTED] = true
  })
}

export default articleCoverPlugin
