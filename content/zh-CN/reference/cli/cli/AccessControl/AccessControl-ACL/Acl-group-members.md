---
title: "group members | Cloud"
slug: /cli/cli/Acl-group-members
sidebar_label: "group members"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会列出组的成员。 | Cloud"
sidebar_position: 11
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group members

此操作会列出组的成员。

## 说明\{#description}

提供组 ID 以列出其成员。

## 概要\{#synopsis}

```bash
zilliz acl group members <GROUP_ID>
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **GROUP_ID** (*string*) -

    **[必需]**

    指定组 ID。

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
zilliz acl group members g-xxxxxxxx --all
```