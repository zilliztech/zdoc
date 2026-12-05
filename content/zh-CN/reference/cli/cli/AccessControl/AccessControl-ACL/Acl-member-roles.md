---
title: "member roles | Cloud"
slug: /cli/cli/Acl-member-roles
sidebar_label: "member roles"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会列出分配给成员的角色。 | Cloud"
sidebar_position: 7
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# member roles

此操作会列出分配给成员的角色。

## 说明\{#description}

成员可以是邮箱地址或用户 ID（`usr-...`）。

## 概要\{#synopsis}

```bash
zilliz acl member roles <MEMBER>
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **MEMBER** (*string*) -

    **[必需]**

    指定成员，可以是邮箱地址或用户 ID（`usr-...`）。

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
zilliz acl member roles user@example.com
```