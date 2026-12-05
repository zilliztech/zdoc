---
title: "group list | Cloud"
slug: /cli/cli/Acl-group-list
sidebar_label: "group list"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会列出组织的 SCIM 组。 | Cloud"
sidebar_position: 10
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group list

此操作会列出组织的 SCIM 组。

## 说明\{#description}

使用 `--name` 按组名称筛选。

## 概要\{#synopsis}

```bash
zilliz acl group list
[--name <value>]
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **--name** (*string*) -

    按组名称筛选。

- **--page** (*integer*) -

    指定页码。

- **--page-size** (*integer*) -

    指定每页的条目数（最多 100）。

- **--all, -a** (*boolean*) -

    获取所有分页结果。

- **--api-key** (*string*) -

    指定 API Key，优先于环境变量和配置文件。

- **--no-header** (*boolean*) -

    指定当输出格式为 `table` 或 `csv` 时是否省略表头行。

- **--query, -q** (*string*) -

    指定用于筛选输出的 JMESPath 表达式。

- **--output, -o** (*string*) -

    指定输出格式。可选值为 `json`、`table`、`text`、`yaml` 和 `csv`。

## 示例\{#example}

```bash
zilliz acl group list
zilliz acl group list --name platform
```