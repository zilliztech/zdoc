---
title: "delete | Cloud"
slug: /cli/cli/Project-delete
sidebar_label: "delete"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会删除空项目。 | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

此操作会删除空项目。

## 说明\{#description}

只有不包含任何集群或其他资源的项目才能被删除。除非提供 `--yes`，否则命令会请求确认。

## 概要\{#synopsis}

```bash
zilliz project delete
--project-id <value>
[--output <value>]
[--no-header]
[--query <value>]
[--api-key <value>]
[--wait]
[--body <value>]
[--yes]
```

## 选项\{#options}

- **--project-id** (*string*) -

    **[必需]**

    指定要删除的项目 ID。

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

- **--yes, -y** (*boolean*) -

    跳过确认提示。

## 示例\{#example}

```bash
# Delete a project after confirmation
zilliz project delete --project-id proj-xxxxxxxx

# Skip the confirmation prompt
zilliz project delete --project-id proj-xxxxxxxx --yes
```