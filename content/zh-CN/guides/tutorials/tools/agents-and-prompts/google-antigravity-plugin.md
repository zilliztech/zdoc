---
title: "Antigravity 插件 | Cloud"
slug: /google-antigravity-plugin
sidebar_label: "Antigravity 插件"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud 官方 Google Antigravity 插件（zilliz）将 Zilliz Cloud 与 Milvus 向量数据库的全生命周期管理能力,直接带到 Antigravity App、Antigravity IDE 扩展以及 agy CLI 中。 | Cloud"
type: origin
token: zh-google-antigravity-plugin
sidebar_position: 8
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/google-antigravity-plugin/source.md"
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Antigravity 插件

**Zilliz Cloud** 官方 **Google Antigravity** 插件（**zilliz**）将 Zilliz Cloud 与 Milvus 向量数据库的全生命周期管理能力,直接带到 Antigravity App、Antigravity IDE 扩展以及 **agy** CLI 中。

## 概述

无需在云控制台、对象存储脚本、评估 Notebook 与监控看板之间来回切换,你只需用自然语言描述目标,Antigravity 即可端到端地完成全部编排。

插件由 **24 个渐进式披露（progressive-disclosure）的 Agent Skills** 与独立的 **zilliz-cli** 二进制程序驱动:Antigravity 只加载当前任务确切需要的那一个 Skill——在执行经过校验的控制面与数据面操作的同时,保持上下文窗口精简。

下表详细列出了你可以使用该插件完成的操作。

| **生命周期领域** | **包含的 Skill** | **自然语言任务示例** |
| --- | --- | --- |
| **入门与配置** | quickstart、setup、status | 安装并验证 zilliz-cli,引导浏览器 OAuth 登录,绑定活跃集群上下文,并检查整体工作区健康状态。 |
| **云算力与项目** | cluster、on-demand-cluster、project-region、billing | 开通 Free、Serverless、Dedicated 或 Vector Lake 集群（例如位于 **ali-cn-hangzhou）**,扩缩 CU/副本数,暂停/恢复集群,并查询用量或账单。 |
| **Schema、索引与混合搜索** | database、collection、partition、index、vector、external-collection | 使用 AUTOINDEX 与原生 BM25 函数设计多向量 Schema,插入/upsert 数据,并对稠密搜索与 RRF/加权混合搜索进行基准对比。 |
| **Volume 与批量导入** | volume、storage-integration、import、job | 创建托管 Volume,并发上传多分片 Parquet 数据集,连接 GCS/S3/Azure 存储桶,并监控异步导入任务。 |
| **Day-2 运维、诊断与备份** | monitoring、diagnose、backup | 审计 collection 加载状态,检查 **SEARCH_LATENCY_P99** 指标,排查慢查询,并在变更前创建集群备份。 |
| **安全、网络与架构** | acl、user-role、privatelink、ask-zilliz | 配置云级 RBAC 与 Milvus 数据库角色,管理 PrivateLink 端点,规划 CU 规格,并生成符合语言习惯的 **pymilvus** RAG 与 Agent Memory 代码。 |

## 前提条件

- 已安装 **Google Antigravity**（Antigravity App 2.0 及以上版本、IDE 扩展或 **agy** CLI）。

- 一个 **Zilliz Cloud 账号**。

    <Admonition type="info" title="注意">

    - [点击此处免费注册 Zilliz Cloud 账号。](https://cloud.zilliz.com.cn)

    - 在运行 Zilliz CLI 登录之前,请先在浏览器中登录一次 [https://cloud.zilliz.com.cn](https://cloud.zilliz.com.cn),以便 Zilliz Cloud 为你初始化默认组织。

    </Admonition>

- **无需本地 Python 运行时**:插件为 macOS、Linux 和 Windows 内置了经过审计的安装脚本,用于安装独立的 **zilliz-cli** 二进制程序,并强制执行 SHA-256 校验和验证。

## 初始步骤

本节将介绍如何安装 Zilliz Cloud 的 Google Antigravity 插件、启动 CLI 自动化设置,并完成 OAuth 2.0 登录。

<Procedures>

1. 安装 Zilliz Cloud 的 Google Antigravity 插件。

    你可以通过 Antigravity Marketplace 界面、交互式 TUI 或终端来安装该插件:

    - **方式 A — Antigravity App（推荐）**

        <Procedures>

        1. 打开左侧边栏。

        1. 点击 **Customizations**。

        1. 选择 **Marketplace** 标签页。

        1. 搜索 **Zilliz Cloud**。

        1. 点击 **Add**。

        </Procedures>

    - **方式 B — Antigravity CLI 交互式提示**

        在活跃会话中运行 **/plugin**,切换到 **Discover**,选中 **zilliz**,按下 <strong>Ctrl + S（</strong>或运行下方内联命令）。

    - **方式 C — Shell CLI（agy）**

        直接从官方 Marketplace 或 GitHub 仓库安装:

        ```bash
        # Install from the official Antigravity Marketplace
        agy plugin install zilliz

        # Or install directly from the official GitHub repository subdirectory
        agy plugin install https://github.com/zilliztech/zilliz-plugin/tree/main/plugins/zilliz

        # Verify installation
        agy plugin list
        ```

1. 启动 CLI 自动化设置,并完成 OAuth 2.0 登录。

    <Procedures>

    1. 在 Antigravity App 中,打开 **Customizations > Installed > Zilliz Cloud**,点击第一个入门提示 Chip:
*"配置 zilliz-cli,检查我的认证状态,并选择一个 Zilliz Cloud 集群"*

    1. 如果 **zilliz** 尚未加入 PATH,Antigravity 会自动运行内置的本地安装脚本（macOS/Linux 上的 **skills/setup/scripts/install-cli.sh**,Windows 上的 **install-cli.ps1**）,对照官方 GitHub Release 的 **sha256sums.txt** 校验压缩包,并将 **zilliz** 安装到 **~/.local/bin/zilliz**。

    1. **在你自己的终端中完成 OAuth 登录**（按设计,**zilliz login** 会阻塞非交互式的 agent stdin,因此凭据不会进入聊天记录）:

        ```bash
        # Run in your own terminal window
        zilliz login
        # Select "Login with browser (recommended)" and approve the Auth0 Device Code prompt
        ```

        你的 OAuth 会话凭据将以严格的 **0600** 文件权限保存在本地 **~/.zilliz/credentials**。返回 Antigravity 并输入 *"好了,验证我的登录状态并列出我的集群"*——Antigravity 会通过 **zilliz whoami** 确认你的登录状态,并为你绑定活跃的集群上下文。

    </Procedures>

</Procedures>

## Antigravity 中的端到端工作流\{#antigravity}

本节将介绍几种工作流,展示如何用自然语言开通集群、导入数据、执行搜索、调优召回率,以及诊断慢查询或高延迟问题。

### 工作流 1:Day-0 GCP 集群开通与 Parquet 批量导入\{#1day-0-gcp-parquet}

**提示词**

```plaintext
在 ali-cn-hangzhou 创建一个 Serverless 集群,创建一个托管 Volume,上传我本地的 ./gcp_kb/*.parquet 分片,并将它们批量导入名为 gcp_engineering_kb 的混合搜索 collection——使用 768 维 COSINE 稠密向量与原生 BM25 稀疏向量。
```

**效果**

在上述提示词下,Antigravity 会串联 **cluster**、**volume**、**collection**、**import** 和 **job** 等 Skill:开通集群、并发上传 Parquet 分片、监控异步导入任务直至完成,并通过 **zilliz collection get-stats** 核对实体数量是否精确一致。

### 工作流 2:借助 Antigravity Artifacts 交互式调优混合搜索召回\{#2-antigravity-artifacts}

**提示词**

```plaintext
在 gcp_engineering_kb 上,针对 "如何处理 Vertex AI Gemini 批量预测限流与 ERR_DSQ_429?" 分别对仅稠密 COSINE 搜索与无过滤 RRF 混合搜索进行基准对比,渲染一个交互式 Artifact 并排对比 Top-5 排名,并生成可用于生产的 pymilvus 代码。
```

**效果**

在上述提示词下,Antigravity 会以 `--output json` 执行这两条查询,并渲染一个并排对比的 Artifact。你可以直接在 Artifact 上添加行内评论——例如 *"将混合搜索权重调整为 [0.7, 0.3],并添加 year >= 2025 过滤条件以排除已弃用的 SDK 文档"*——Antigravity 会自动重新运行 `zilliz vector hybrid-search` 命令,将目标 runbook 提升至第 1 位,并更新你随时可交付的 **pymilvus** 代码片段。

### 工作流 3:Day-2 P99 延迟排查与变更前安全快照\{#3day-2-p99}

**提示词**

```plaintext
诊断我的活跃 Zilliz Cloud 集群上的慢查询或高延迟问题,检查 SEARCH_LATENCY_P99,并在我们修改索引之前创建一个安全备份快照。
```

**效果**

在上述提示词下,Antigravity 会对集群状态、collection 加载状态、索引覆盖情况与 P99 延迟指标执行只读健康检查,给出可操作的诊断结论;并在你确认后,通过 `zilliz backup create` 与 `zilliz backup describe` 命令创建并验证集群备份。

## 故障排查

- **首次登录时 OAuth 回调报错（HTTP 400 / code 20014）。**

    你的邮箱尚未初始化 Zilliz Cloud 组织。请先在浏览器中登录一次 [https://cloud.zilliz.com.cn](https://cloud.zilliz.com.cn) 以完成免费账号初始化,然后重新运行 **zilliz login**。

- **Command not found: zilliz（找不到 zilliz 命令）**

    确保 **~/.local/bin** 已加入 shell 的 PATH（**export PATH="&#36;HOME/.local/bin:&#36;PATH"**）,或者让 Antigravity 运行 **setup** Skill 的检查。

- **升级 zilliz-cli**

    你可以随时在终端运行 **zilliz upgrade**,获取经过校验和验证的最新二进制发行版。
