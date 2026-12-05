---
title: "versions | Cloud"
slug: /cli/cli/Cluster-versions
sidebar_label: "versions"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会列出区域或备份可用的 Milvus 版本。 | Cloud"
sidebar_position: 12
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# versions

此操作会列出区域或备份可用的 Milvus 版本。

## 说明\{#description}

使用 `--region-id` 列出该区域中新集群可用的版本，或使用 `--backup-id` 列出备份在其源区域中可恢复到的版本。两者必须且只能提供一个。

## 概要\{#synopsis}

```bash
zilliz cluster versions
[--region-id <value>]
[--backup-id <value>]
[--output <value>]
[--no-header]
[--query <value>]
[--api-key <value>]
[--wait]
[--body <value>]
```

## 选项\{#options}

- **--region-id** (*string*) -

    指定目标区域 ID，例如 `aws-us-west-2`。除非提供 `--backup-id`，否则此项为必填。

- **--backup-id** (*string*) -

    指定备份 ID。列出该备份在其源区域中可恢复到的版本。

- **--output, -o** (*string*) -

    指定输出格式。可选值为 `json`、`table`、`text`、`yaml` 和 `csv`。

- **--no-header** (*boolean*) -

    指定当输出格式为 `table` 或 `csv` 时是否省略表头行。

- **--query, -q** (*string*) -

    指定用于筛选输出的 JMESPath 表达式。

- **--api-key** (*string*) -

    指定 API Key，优先于环境变量和配置文件。

- **--wait** (*boolean*) -

    等待异步任务完成。

- **--body** (*string*) -

    指定原始 JSON 请求体，或指向该请求体的 `file://` 路径。

## 示例\{#example}

```bash
# Versions available in a region
zilliz cluster versions --region-id aws-us-east-1

# Versions a backup can be restored to
zilliz cluster versions --backup-id backup-xxxxxxxx
```