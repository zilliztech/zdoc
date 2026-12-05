---
title: "list | Cloud"
slug: /cli/cli/Import-list
sidebar_label: "list"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "此操作列出集群的导入任务。 | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list

此操作列出集群的导入任务。

## 概要\{#synopsis}

```bash
zilliz import list
[--cluster-id <value>]
[--page-size <value>]
[--page <size>]
[--database <value>]
[--project-id <value>]
[--region-id <value>]
[--output <value>]
[--query <value>]
[--no-header]
```

## 选项\{#options}

- **--cluster-id** (*string*) -

    表示集群 ID，类似于 `inxx-xxxxx`。

    如果使用 `zilliz context set` 配置了集群，则在未配置此选项时会自动应用该配置。

- **--page-size** (*integer*) -

    表示每页的项目数。默认值为 **10**。

- **--page** (*integer*) -

    表示当前页码。默认值为 **1**。

- **--database** (*string*) -

    表示指定集群中的 Database 名称。

    如果使用 `zilliz context set` 配置了 Database，则在未配置此选项时会自动应用该配置。

- **--project-id** (*string*) -

    指定项目 ID。与 `--region-id` 一起使用时，可作为 `--cluster-id` 的替代。

- **--region-id** (*string*) -

    指定区域 ID。与 `--project-id` 一起使用时，可作为 `--cluster-id` 的替代。

- **--output, -o** (*string*) -

    表示输出格式。可能的值包括：

    - `json`,

    - `table`,

    - `text`,

    - `yaml`,

    - `csv`。

- **--no-header** (*boolean*) -

    表示当输出设置为 `table` 或 `csv` 时，是否省略表头行。

- **--query, -q** (*string*) -

    表示用于过滤输出的 JMESPath 表达式。

## 示例\{#example}

```bash
zilliz import list --cluster-id in01-xxxxxxxxxxxx
```