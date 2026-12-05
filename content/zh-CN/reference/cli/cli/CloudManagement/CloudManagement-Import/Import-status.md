---
title: "status | Cloud"
slug: /cli/cli/Import-status
sidebar_label: "status"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "此操作获取导入作业的状态。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# status

此操作获取导入作业的状态。

## 概要\{#synopsis}

```bash
zilliz import status
--job-id <value>
[--cluster-id <value>]
[--project-id <value>]
[--region-id <value>]
[--output <value>]
[--query <value>]
[--no-header]
```

## 选项\{#options}

- **--job-id** (*string*) -

    **[必需]**

    表示导入作业 ID，类似于 `job-xxxxx`。

- **--cluster-id** (*string*) -

    表示指定导入作业中相关集群的 ID，类似于 `inxx-xxxxx`。

    如果使用 `zilliz context set` 配置了集群，则在未配置此选项时会自动应用该集群。

- **--project-id** (*string*) -

    指定项目 ID。与 `--region-id` 一起使用时，可作为 `--cluster-id` 的替代。

- **--region-id** (*string*) -

    指定区域 ID。与 `--project-id` 一起使用时，可作为 `--cluster-id` 的替代。

- **--output, -o** (*string*) -

    表示输出格式。可能的值包括：

    - `json`，

    - `table`，

    - `text`，

    - `yaml`，

    - `csv`。

- **--no-header** (*boolean*) -

    表示当输出设置为 `table` 或 `csv` 时，是否省略标题行。

- **--query, -q** (*string*) -

    表示用于过滤输出的 JMESPath 表达式。

## 示例\{#example}

```bash
zilliz import status --job-id job-xxxx --cluster-id in01-xxxxxxxxxxxx
```