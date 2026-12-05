---
title: "create-vectorlake | Cloud"
slug: /cli/cli/Cluster-create-vectorlake
sidebar_label: "create-vectorlake"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会创建独立的 VectorLake 实例。 | Cloud"
sidebar_position: 11
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# create-vectorlake

此操作会创建独立的 VectorLake 实例。

## 说明\{#description}

实例将创建在指定的项目和区域中。可使用 `--session-ttl` 在空闲时自动挂起实例，并通过查询节点上限限制其容量。

使用 `--wait` 等待异步创建任务完成。

## 概要\{#synopsis}

```bash
zilliz cluster create-vectorlake
--project-id <value>
--region-id <value>
[--session-ttl <value>]
[--max-query-node-cu <value>]
[--max-query-node-replicas <value>]
[--api-key <value>]
[--wait]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **--project-id** (*string*) -

    **[必需]**

    指定拥有该实例的项目 ID。

- **--region-id** (*string*) -

    **[必需]**

    指定云区域，例如 `aws-us-east-1`。

- **--session-ttl** (*string*) -

    指定自动挂起的 TTL，例如 `30m`、`1h` 或 `90s`。最小值为 60 秒。

- **--max-query-node-cu** (*integer*) -

    指定查询节点的最大 CU。

- **--max-query-node-replicas** (*integer*) -

    指定查询节点的最大副本数。

- **--api-key** (*string*) -

    指定 API Key，优先于环境变量和配置文件。

- **--wait** (*boolean*) -

    等待异步任务完成。

- **--no-header** (*boolean*) -

    指定当输出格式为 `table` 或 `csv` 时是否省略表头行。

- **--query, -q** (*string*) -

    指定用于筛选输出的 JMESPath 表达式。

- **--output, -o** (*string*) -

    指定输出格式。可选值为 `json`、`table`、`text`、`yaml` 和 `csv`。

## 示例\{#example}

```bash
# Create a VectorLake instance in a project and region
zilliz cluster create-vectorlake --project-id proj-xxxxxxxx --region-id aws-us-east-1

# Cap the query nodes and suspend after 30 minutes of inactivity
zilliz cluster create-vectorlake --project-id proj-xxxxxxxx --region-id aws-us-east-1 \
  --session-ttl 30m --max-query-node-cu 4 --max-query-node-replicas 2
```