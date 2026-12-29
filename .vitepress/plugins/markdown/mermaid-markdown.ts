/**
 * 检查 token 是否为 mermaid 代码块，是则返回渲染后的组件标签，否则返回 null。
 * 由 .vitepress/src/markdown.ts 的集中式 fence dispatcher 调用，不覆写 md.renderer.rules.fence。
 */
export function renderMermaidBlock(tokens: any[], idx: number): string | null {
  const token = tokens[idx]
  const language = token.info.trim()
  if (language === 'mermaid' || language === 'mmd') {
    const content = encodeURIComponent(token.content)
    return `<ClientOnly><MermaidDiagram id="mermaid-${idx}" graph="${content}" /></ClientOnly>`
  }
  return null
}
