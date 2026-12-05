---
title: "role principals | Cloud"
slug: /cli/cli/Acl-role-principals
sidebar_label: "role principals"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会列出绑定到角色的主体。 | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role principals

此操作会列出绑定到角色的主体。

## 说明\{#description}

响应中的每个主体以单个 `principalId` 值表示。

## 概要\{#synopsis}

```bash
zilliz acl role principals <ROLE_ID>
[--project-id <value>]
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **ROLE_ID** (*string*) -

    **[必需]**

    指定角色 ID。

- **--project-id** (*string*) -

    指定预定义项目角色的项目边界。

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
zilliz acl role principals r-xxxxxxxx --all
```