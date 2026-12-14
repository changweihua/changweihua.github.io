// .vitepress/theme/mermaid-theme.ts
import { MermaidConfig } from 'mermaid'

// 色板与站点主题保持一致：浅色 Latte，深色 Frappé（Catppuccin）
export const lightMermaidConfig: MermaidConfig = {
  theme: 'base',
  themeVariables: {
    primaryColor: '#eff1f5',
    primaryBorderColor: '#7287fd',
    primaryTextColor: '#4c4f69',
    secondaryColor: '#e6e9ef',
    secondaryBorderColor: '#ccd0da',
    secondaryTextColor: '#5c5f77',
    lineColor: '#7287fd',
    fontSize: '16px',
    nodeBkg: '#eff1f5',
    mainBkg: '#eff1f5',
    nodeTextColor: '#4c4f69',
    labelBackground: '#e6e9ef',
    labelBorderColor: '#ccd0da',
    labelTextColor: '#5c5f77',
    clusterBkg: '#e6e9ef',
    clusterBorder: '#ccd0da',
    titleColor: '#4c4f69',
    noteBkgColor: 'rgba(223, 142, 29, 0.14)',
    noteTextColor: '#4c4f69',
    noteBorderColor: '#df8e1d',
    successColor: '#40a02b',
    warningColor: '#fe640b',
    errorColor: '#d20f39',
    infoColor: '#1e66f5'
  }
}

// 深色主题配置
export const darkMermaidConfig: MermaidConfig = {
  theme: 'dark',
  themeVariables: {
    primaryColor: '#303446',
    primaryBorderColor: '#babbf1',
    primaryTextColor: '#c6d0f5',
    secondaryColor: '#292c3c',
    secondaryBorderColor: '#414559',
    secondaryTextColor: '#b5bfe2',
    lineColor: '#babbf1',
    fontSize: '16px',
    nodeBkg: '#303446',
    mainBkg: '#303446',
    nodeTextColor: '#c6d0f5',
    labelBackground: '#292c3c',
    labelBorderColor: '#414559',
    labelTextColor: '#b5bfe2',
    clusterBkg: '#292c3c',
    clusterBorder: '#414559',
    titleColor: '#c6d0f5',
    noteBkgColor: 'rgba(229, 200, 144, 0.14)',
    noteTextColor: '#c6d0f5',
    noteBorderColor: '#e5c890',
    successColor: '#a6d189',
    warningColor: '#ef9f76',
    errorColor: '#e78284',
    infoColor: '#8caaee'
  }
}
