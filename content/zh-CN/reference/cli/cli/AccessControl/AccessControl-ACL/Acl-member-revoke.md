---
title: "member revoke | Cloud"
slug: /cli/cli/Acl-member-revoke
sidebar_label: "member revoke"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会撤销成员的角色。 | Cloud"
sidebar_position: 9
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# member revoke

此操作会撤销成员的角色。

## 说明\{#description}

`--role` 接受角色 ID（`r-...`）或精确的角色名称。撤销操作不是幂等的：撤销不存在的绑定会被拒绝。

## 概要\{#synopsis}

```bash
zilliz acl member revoke <MEMBER>
[--role <value>]
[--project-id <value>]
[--yes]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **MEMBER** (*string*) -

    **[必需]**

    指定成员，可以是邮箱地址或用户 ID（`usr-...`）。

- **--role** (*string*) -

    指定角色 ID 或精确的角色名称。此项为必填。

- **--project-id** (*string*) -

    指定目标项目。

- **--yes, -y** (*boolean*) -

    跳过确认提示。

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
zilliz acl member revoke usr-xxxxxxxx --role r-xxxxxxxx --yes
```