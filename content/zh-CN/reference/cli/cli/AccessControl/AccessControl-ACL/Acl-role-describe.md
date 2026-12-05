---
title: "role describe | Cloud"
slug: /cli/cli/Acl-role-describe
sidebar_label: "role describe"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会显示角色及其策略。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role describe

此操作会显示角色及其策略。

## 说明\{#description}

角色通过其 ID 标识。当角色为预定义项目角色时，请提供 `--project-id`。

## 概要\{#synopsis}

```bash
zilliz acl role describe <ROLE_ID>
[--project-id <value>]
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
zilliz acl role describe r-xxxxxxxx
```