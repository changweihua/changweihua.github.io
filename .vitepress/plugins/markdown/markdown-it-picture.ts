// markdown-it-picture.ts
import type MarkdownIt from 'markdown-it';
import fs from 'fs';
import path from 'path';
import { parseDocument } from 'htmlparser2';
import { findAll, isTag } from 'domutils';
import type { Element } from 'domhandler';
import Token from 'markdown-it/lib/token.mjs';
import render from 'dom-serializer';

// --------------------- 配置类型 ---------------------
export interface PicturePluginOptions {
  /** public 目录的绝对路径 */
  publicDir?: string;
  /** 生成的现代格式列表（按优先级排序） */
  formats?: ('avif' | 'webp' | 'jxl')[];
  /** 生成的宽度列表（必须与转换脚本一致） */
  widths?: number[];
  /** 默认的 sizes 属性，图片占满容器时通常为 100vw */
  defaultSizes?: string;
  /** CSS 类名 */
  figureClass?: string;
  pictureClass?: string;
  imgClass?: string;
  figcaptionClass?: string;
  /** 图片加载行为 */
  lazyLoading?: boolean;
  decoding?: 'async' | 'sync' | 'auto';
  /** 调试日志 */
  debug?: boolean;
}

type ResolvedOptions = Required<PicturePluginOptions>;

// --------------------- 默认值 ---------------------
const DEFAULT_OPTS: ResolvedOptions = {
  publicDir: path.join(process.cwd(), 'public'),
  formats: ['webp'],
  widths: [400, 800, 1200, 1600],
  defaultSizes: '100vw',
  figureClass: 'vp-image',
  pictureClass: 'vp-picture',
  imgClass: 'vp-img',
  figcaptionClass: 'vp-figcaption',
  lazyLoading: true,
  decoding: 'async',
  debug: false,
};

// --------------------- 工具函数 ---------------------
const fileExists = (() => {
  const cache = new Set<string>();
  return (p: string): boolean => {
    if (cache.has(p)) return true;
    const ok = fs.existsSync(p);
    // 只缓存正向命中：dev 下新生成的变体文件可以即时生效，不被旧的 false 缓存挡住
    if (ok) cache.add(p);
    return ok;
  };
})();

/** markdown-it normalizeLink 会把非 ASCII 字符转成 %XX，查磁盘前必须先解码 */
function safeDecodePath(p: string): string {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * 解析图片路径，返回文件系统路径和 web 路径
 */
function resolveImagePaths(
  src: string,
  env: any,
  options: Required<PicturePluginOptions>
): { fsPath: string; webSrc: string; isExternal: boolean } {
  // 外部URL或数据URL直接返回
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
    return { fsPath: src, webSrc: src, isExternal: true }
  }

  // 绝对路径 (/images/xxx.jpg)
  if (src.startsWith('/')) {
    const fsPath = path.join(options.publicDir, safeDecodePath(src.slice(1)))
    return { fsPath, webSrc: src, isExternal: false }
  }

  // 相对路径
  let baseDir = process.cwd()
  if (env?.filePath) {
    baseDir = path.dirname(env.filePath)
  }

  const fsPath = path.resolve(baseDir, safeDecodePath(src))

  // 尝试将路径转换为相对于public目录的web路径
  let webSrc = src
  try {
    const relativeToPublic = path.relative(options.publicDir, fsPath)
    if (!relativeToPublic.startsWith('..') && !path.isAbsolute(relativeToPublic)) {
      webSrc = '/' + relativeToPublic.replace(/\\/g, '/')
    }
  } catch {
    // 保持原样
  }

  return { fsPath, webSrc, isExternal: false }
}

function buildSrcset(
  fsBase: string,
  widths: number[],
  formatExt: string,
  publicDir: string
): string | null {
  const parts: string[] = [];
  for (const w of widths) {
    const filePath = `${fsBase}-${w}w.${formatExt}`;
    if (fileExists(filePath)) {
      const webPath = path.relative(publicDir, filePath).replace(/\\/g, '/');
      parts.push(`/${webPath} ${w}w`);
    }
  }
  return parts.length > 0 ? parts.join(', ') : null;
}

function getOriginalExt(fsPath: string): string {
  const ext = path.extname(fsPath).toLowerCase();
  return ext.replace('.', '');
}

// --------------------- HTML 片段生成 ---------------------
function buildPicture(
  fsPath: string,          // ✅ 文件系统路径
  webSrc: string,          // ✅ web 访问路径（以 / 开头）
  alt: string,
  title: string | undefined,
  sizes: string,
  opts: ResolvedOptions
): string {
  const baseName = fsPath.replace(/\.[^.]+$/, '');

  // 现代格式 <source> 列表
  const sources: string[] = [];
  const formatMap: { fmt: string; type: string }[] = [];
  const mimeTypes: Record<string, string> = {
    avif: 'image/avif',
    webp: 'image/webp',
    jxl: 'image/jxl',
  };
  // 严格按 opts.formats 声明顺序输出 <source>（<picture> 命中第一个支持的格式即停止）
  for (const fmt of opts.formats) {
    const type = mimeTypes[fmt];
    if (type) formatMap.push({ fmt, type });
  }

  for (const { fmt, type } of formatMap) {
    const srcset = buildSrcset(baseName, opts.widths, fmt, opts.publicDir);
    if (srcset) {
      sources.push(`<source srcset="${srcset}" sizes="${escapeHtml(sizes)}" type="${type}">`);
    }
  }

  // <img> 标签
  const imgAttrs: string[] = [
    `src="${escapeHtml(webSrc)}"`,
    `alt="${escapeHtml(alt)}"`,
  ];

  const originalSrcset = buildSrcset(baseName, opts.widths, getOriginalExt(fsPath), opts.publicDir);
  if (originalSrcset) {
    imgAttrs.push(`srcset="${originalSrcset}"`);
    imgAttrs.push(`sizes="${escapeHtml(sizes)}"`);
  }

  if (opts.imgClass) imgAttrs.push(`class="${escapeHtml(opts.imgClass)}"`);
  if (opts.lazyLoading) imgAttrs.push(`loading="lazy"`);
  if (opts.decoding !== 'auto') imgAttrs.push(`decoding="${opts.decoding}"`);

  const imgTag = `<img ${imgAttrs.join(' ')}>`;

  let content: string;
  if (sources.length > 0) {
    content = `<picture class="${opts.pictureClass}">\n  ${sources.join('\n  ')}\n  ${imgTag}\n</picture>`;
  } else {
    content = imgTag;
  }

  if (title) {
    content =
      `<figure class="${opts.figureClass}" role="figure" aria-label="${escapeHtml(title)}">\n  ` +
      content +
      `\n  <figcaption class="${opts.figcaptionClass}">${escapeHtml(title)}</figcaption>\n</figure>`;
  }

  return content;
}

// --------------------- htmlparser2 后处理 ---------------------
function transformHtml(imgHtml: string, opts: ResolvedOptions, env: any): string {
  // 🔧 保留原始标签大小写，避免破坏 Vue 组件名
  const doc = parseDocument(imgHtml, {
    decodeEntities: false,
    lowerCaseAttributeNames: false,
    lowerCaseTags: false,
  });

  // 查找所有 <img>（兼容大小写）
  const images = findAll(
    (n): n is Element => isTag(n) && n.tagName.toLowerCase() === 'img',
    doc
  );

  for (const imgNode of images) {
    const src = imgNode.attribs.src;
    if (!src) continue;

    // 跳过已被 image 规则处理过的图片（已在 <picture> 或 <figure> 内）
    if (imgNode.parent && isTag(imgNode.parent) &&
        (imgNode.parent.tagName.toLowerCase() === 'picture' ||
         imgNode.parent.tagName.toLowerCase() === 'figure')) {
      continue
    }

    // ✅ 使用统一路径解析
    const { fsPath, webSrc, isExternal } = resolveImagePaths(src, env, opts);
    if (isExternal) continue; // 外部图片不处理

    const alt = imgNode.attribs.alt || '';
    const title = imgNode.attribs.title || undefined;
    const sizes = imgNode.attribs.sizes || opts.defaultSizes;

    // 生成替换的 HTML
    const replacementHtml = buildPicture(fsPath, webSrc, alt, title, sizes, opts);
    const replacementNodes = parseDocument(replacementHtml, { decodeEntities: false }).children;

    // 在 DOM 中替换
    const parent = imgNode.parent;
    if (parent) {
      const idx = parent.children.indexOf(imgNode);
      if (idx !== -1) parent.children.splice(idx, 1, ...replacementNodes);
    }
  }

  // 使用 dom-serializer 序列化
  let result = render(doc, { decodeEntities: false });

  // 清理 Markdown 可能产生的无效嵌套 <p><picture>...</picture></p>
  result = result
    .replace(/<p>\s*(<(?:figure|picture)\b)/gi, '$1')
    .replace(/(<\/(?:figure|picture)>)\s*<\/p>/gi, '$1')
    .replace(/<p[^>]*>\s*<\/p>/g, '');

  return result;
}

// --------------------- Markdown-it 插件 ---------------------
export default function picturePlugin(
  md: MarkdownIt,
  userOpts?: Partial<PicturePluginOptions>
) {
  const opts: ResolvedOptions = { ...DEFAULT_OPTS, ...userOpts };

  // 1. 覆盖 Markdown 图片渲染（来自 ![alt](src)）
  const defaultImageRender = md.renderer.rules.image!;
  md.renderer.rules.image = (tokens: Token[], idx: number, _options, env, self) => {
    const token = tokens[idx];
    const attrs: Record<string, string> = {};
    if (token.attrs) {
      for (const [k, v] of token.attrs) attrs[k] = v;
    }

    const src = attrs.src;
    if (!src) return defaultImageRender(tokens, idx, _options, env, self);

    // ✅ 使用统一路径解析
    const { fsPath, webSrc, isExternal } = resolveImagePaths(src, env, opts);
    if (isExternal) {
      return defaultImageRender(tokens, idx, _options, env, self);
    }

    const alt = attrs.alt || token.content || '';
    const title = attrs.title || undefined;
    const sizes = attrs.sizes || opts.defaultSizes;

    return buildPicture(fsPath, webSrc, alt, title, sizes, opts);
  };

  // 2. 后处理 HTML 块中的 <img>（例如容器内）
  const originalRender = md.render.bind(md);
  md.render = function (src: string, env: any = {}) {
    const rawHtml = originalRender(src, env);
    return transformHtml(rawHtml, opts, env);
  };
}
