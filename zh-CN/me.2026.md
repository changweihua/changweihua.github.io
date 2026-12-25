---
layout: doc
pageClass: gallery-page-class
---

> [!IMPORTANT] 年度关键词
> 如果还在。
>
> 2026 笃行。

<AnnualBoardingPass
  year="2026"
  keyword="笃行"
  :stats="[
    { label: '年度项目', value: '行李跟踪' },
    { label: '上线里程碑', value: '首都机场手持端' },
    { label: '年度足迹', value: '圌山' },
    { label: '关键词', value: '笃行' }
  ]"
/>

<div class="bg-mc-rose-445 c-mc-blue-187 border border-mc-neutral-733 rounded-lg">
  Arbitrary depth colors
</div>

<button class="bg-mc-primary-457 c-white ring ring-mc-brand-630 hover:bg-mc-primary-620 rounded-lg">
  Semantic color
</button>

<div class="grid grid-cols-2 gap-4">

![圌山](/images/微信图片_20260116145503_19_67.jpg){data-zoomable}

![圌山](/images/微信图片_20260116145420_18_67.jpg){data-zoomable}

</div>

<br />

### 行李跟踪项目

- 2026 年 7 月
  - 项目沟通和环境搭建
- 2026 年 8 月
  - 全面参与，完成消息通知模块、超规行李提取和接收模块
- 2026 年 9 月
  - 负责首都机场手持端可视化装机模块的接口开发
- 2026 年 10 月
  - 修复和测试三亚机场的RFID模块
  - 首都机场手持端可视化装机模块上线
- 2026 年 11 月
  - 完成地服二期开发和上线工作
  - 对接和跟进SAAS国产化
- 2026 年 12 月
  - 跟进SAAS国产化
  - 修复现场提出的问题，跟进后续维护工作


### 无锡硕放机场安检答题系统 ###

- 2026 年 7 月
  - 需求跟进
  - 使用 AI 进行功能开发和测试

- 2026 年 8 月
  - 持续迭代优化，打造 QUIZ 平台

- 2026 年 9 月
  - 按计划迭代中，目前效果可以

- 2026 年 10 月
  - 持续迭代和代码审查

### 无锡硕放机场登机牌个性化系统

- 2026 年 5 月
  - 明确方案，基于.NET Framework 4.8 开发和虚拟串口开发
  - 适配多种打印机：富士通、爱普生
  - 完成全部功能开发和测试

- 2026 年 6 月
  - 登机牌个性化程序试运行中
  - 调研自助值机个性化打印登机牌(基于虚拟打印机)，目前已完成和通过单体测试

### AI

- 2026 年 4 月
  - 基于 MAF 和 Skill 调用 DeepSeek 大模型，实现航班动态查询
  - 完成 MiniataD 框架更新，.NET 版本升级至 .NET 10

- 2026 年 5 月
  - 实现聊天记录持久化
  - 实现 MCP Tool 调研
  - 实现 RAG 服务集成
  - 实现 TUI 版本

![基于MAF](/images/maf-000.png){data-zoomable}
![基于MAF](/images/maf-ds-skill-1.png){data-zoomable}
![基于MAF](/images/deepseek-api-agent.jpg){data-zoomable}

- 2026 年 6 月
  - 优化图形化界面，增加 Token 统计

![查询窗口](/images/ds-1.png){data-zoomable}
![结果窗口](/images/ds-2.png){data-zoomable}

- 2026 年 7 月
  - 实现多 Agent 切换
  - 实现会话存储
  - 使用 AI 持续优化

- 2026 年 8 月
  - 适配最新的 MAF 版本，优化功能

- 2026 年 9 月
  - 集成语音识别，可自由切换

- 2026 年 10 月
  - 搭建 AI 代理，实现请求拦截

- 2026 年 12 月
  - 持续优化项目

### TGS-SOLUTION

- 2026 年 3 月
  - 搭建项目框架，学习 SpringBoot 技术栈
- 2026 年 4 月
  - 深入功能开发，完成 .NET 功能迁移
  - 4.17 完成基本功能的迁移(包含前后端)

### 无锡硕放机场团体旅客保障系统

- 2026 年 1 月
  - 月初完成项目试运行
  - 完成新版设计和开发
  - 接入 NginxPulse 流量分析和日志平台
  - 接入无锡机场锡悦平台和工作人员小程序，完成功能顺滑迁移，达成预期目标
- 2026 年 2 月
  - 将图形验证码升级为基于 `cap.js` 的人机识别验证码，降低被暴力攻击的风险
  - API 接口增加随机解密功能，基于 AES & GCM & CBC 加密算法
- 2026 年 3 月
  - 升级 Ant Design Vue 4.\* 至 Ant Design Vue Next
  - 本地化 `cap.js` 组件
- 2026 年 4 月
  - 部署系统至生产环境，待测试通过后上线
- 2026 年 5 月
  - 与携程对接，实现数据互通
- 2026 年 11 月
  - 对接旅服平台新证书，引入 RSA 的 HS256 的签名认证

<div class="grid md:grid-cols-2 lg:grid-cols-4 masonry-container">

![示例图](/images/tgs-dashboard.jpeg){data-zoomable}

![示例图](/images/tgs-list.jpeg){data-zoomable}

![示例图](/images/11-2-2026_132732_192.168.10.160.jpeg){data-zoomable}

![示例图](/images/11-2-2026_13284_192.168.10.160.jpeg){data-zoomable}

</div>

### JotMe 记了么 ##

- 基于开源项目，二次开发
- 依托AI大模型，持续迭代

### 无锡硕放机场携带工具审批系统

- 2026 年 1 月
  - 紧急修复，兼容至 iOS 12 版本

### 无锡硕放机场进出港查询系统

- 2026 年 1 月
  - 指导完成 2026-01-13 的进出港人数统计数据的补采集

[CMONO.NET](@:https://changweihua.github.io)

## 年度概览

```markmap
# 2026
## Q1
- 无锡硕放机场团体旅客保障系统
- 无锡硕放机场携带工具审批系统
- 无锡硕放机场进出港查询系统
## Q2
- 无锡硕放机场团体旅客保障系统
- 基于 SpringBoot 4 的后端架构，与 .NET 功能一比一复原
- AI 学习，基于 MAF 1.*
- 无锡硕放机场登机牌个性化系统
## Q3
- 搭建自研的 Clean Arch 的 Spring Boot 4.1 项目目标，包含单模块和多模块两种
- 自研 WorkPulse 工作日志平台
- 借助 AI ，编写安检答题系统，包含(后台管理系统、小程序H5端)
- 航易行：上海机场、首都机场、三亚机场
## Q4
- 航易行：上海机场、首都机场、三亚机场
- 行李跟踪项目：国产化
```
