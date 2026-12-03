---
lastUpdated: true
commentabled: true
recommended: true
title: 界面清爽！一款现代化的 Docker 管理面板！
description: 界面清爽！一款现代化的 Docker 管理面板！
date: 2026-12-01 08:35:00
pageClass: blog-page-class
cover: /covers/docker.svg
---

凭借着 Docker 的容器化优势，很多小伙伴会在自建服务器上运行服务。但是，随着服务器上跑的容器越来越多，日常维护的工作量也跟着上来了。

每次排查容器异常、翻看运行日志、清理无用镜像，频繁切换命令行难免麻烦。市面上 Docker 面板不少，但很多要么界面老旧，要么捆绑大量无关功能，对配置不高的机器很不友好。

今天，给大家介绍一款现代化的 Docker 管理面板，主打界面清爽！

## 项目简介 ##

`arcane` —— 一款开源自托管的 Docker 管理面板，UI 设计现代清爽，资源占用低，低配主机也能流畅运行。

![示例图](/images/arcane-1.jpeg){data-zoomable}

对比 Portainer 这类老牌面板，arcane 胜在简洁、轻量化，上手几乎没有门槛，很适合 Homelab 玩家和个人服务器日常运维。

*功能特色*：

- 开箱即用&轻量化：Docker Compose 直接部署，无需额外依赖，不用复杂配置，应用资源开销很小，低配小主机、迷你服务器也能流畅跑
- 核心资源管理：支持容器、镜像、数据卷、网络统一管理，可快速查看列表、状态与基础信息
- 容器基础运维能力：一键启停、重启、删除容器，实时查看容器日志，查看容器资源占用情况
- 多主机管理：支持 Agent 接入多台 Docker 主机，统一管理多服务器
- 清爽现代化 UI：界面简约干净，没有多余花哨模块，布局直观，操作上手快，视觉体验舒服

*技术栈*：Go + SvelteKit + SQLite

## 快速上手 ##

### 生成加密密钥并复制保存 ###

```bash
docker run --rm ghcr.io/getarcaneapp/manager:latest /app/arcane generate secret
```

### 创建 docker-compose.yaml 文件 ###

```yml
services:
  arcane:
    image: ghcr.io/getarcaneapp/manager:latest
    container_name: arcane
    ports:
      - "3552:3552"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - arcane-data:/app/data
      - /opt/docker:/opt/docker
    environment:
      - ARCANE_APP_URL=http://localhost:3552
      - PUID=1000
      - PGID=1000
      - ARCANE_ENCRYPTION_KEY=<your-encryption-key>
      - ARCANE_PROJECTS_DIRECTORY=/opt/docker
    cgroup: host
    restart: unless-stopped

volumes:
  arcane-data:
```

### 将前面生成的加密密钥替换 `<your-encryption-key>` ###

### 启动运行项目 ###

```bash
docker compose up -d
```

### 启动成功后，浏览器访问 ###

```txt
http://{IP/域名}:3552
初始账号：`arcane`.
```

### 初始账号密码 ###

arcane 在首次启动时会生成密码，并将其写入 `/app/data/initial-admin-password`.

可通过如下命令将密码拷贝到宿主机并查看：

```bash
docker compose cp arcane:/app/data/initial-admin-password .

cat initial-admin-password
```

## 功能体验

总的来说，arcane 作为一款新兴的轻量 Docker 管理面板，定位非常清晰。没有堆砌繁杂的附加功能，专注容器、镜像、数据卷、网络这些核心资源管理，界面现代清爽，资源占用低，对低配小主机十分友好。

如果你只是需要一个干净好看的 Web 界面，用来替代频繁敲 Docker 命令，不追求大量高级特性，arcane 会是一个很不错的备选方案，感兴趣的朋友可以去体验一下~

项目地址：[https://github.com/getarcaneapp/arcane](https://github.com/getarcaneapp/arcane)
