---
title: "访问日志概述 | Cloud"
slug: /access-log-overview
sidebar_label: "访问日志概述"
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "访问日志记录集群上的搜索和查询活动。您可以使用自己的分析工具了解请求性能，以及应用如何使用您的数据。 | Cloud"
type: origin
token: zh-access-log-overview
sidebar_position: 99
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/access-log-overview/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';

# 访问日志概述

访问日志记录集群上的搜索和查询活动。您可以使用自己的分析工具了解请求性能，以及应用如何使用您的数据。

## 何时使用访问日志\{#when-to-use-access-logs}

- <strong>找出经常返回的 Entity。</strong>查看哪些 Entity 在搜索和查询结果中出现得最频繁。

- <strong>排查请求性能问题。</strong>比较日志记录的请求耗时，找出耗时较长的搜索和查询有哪些共同点。

- <strong>查看搜索结果得分。</strong>分析 Search 和 HybridSearch 请求中各条返回结果的得分。

## 访问日志如何工作\{#how-access-logs-work}

您可以指定 Zilliz Cloud 记录哪些内容，以及将日志转发到哪里。

1. <strong>选择记录内容。</strong>从 Search、HybridSearch 和 Query 中选择要记录的操作。调整采样率以控制日志量，并选择分析所需的请求和结果字段。

1. <strong>转发日志。</strong>对于阿里云集群，先在集群所属项目中准备阿里云对象存储服务（OSS）集成，再为集群启用访问日志转发。仅创建集成不会启动转发。

1. <strong>在自己的系统中分析日志。</strong>使用接收服务或分析工具存储、查询和可视化收到的日志。

## 使用注意事项\{#what-to-consider}

- <strong>日志条数可能少于实际请求数。</strong>部分请求可能未被采样，部分日志也可能被丢弃。解读请求数量和变化趋势时，请考虑这两种情况。

- <strong>返回结果只反映部分数据访问情况。</strong>统计返回的 Entity 可以了解每个 Entity 在已记录的结果中出现了多少次。仅凭这项统计，无法得知请求执行期间每个 Entity 被检查了多少次。

<Admonition type="info" title="说明">

同一集群无法同时启用访问日志和审计日志。慢日志可单独配置。如果您只想排查耗时达到或超过阈值的请求，请参阅[配置慢查询日志](./configure-slow-logs)。

</Admonition>

## 计费\{#billing}

访问日志功能目前处于公开预览阶段，可免费使用。

## 开始使用\{#get-started}

- [配置访问日志](./configure-access-logs)：查看前提条件，配置日志转发，并确认日志已送达。

- [访问日志参考](./access-log-reference)：查阅日志字段及其含义。
