---
title: "role delete | Cloud"
slug: /cli/cli/Acl-role-delete
sidebar_label: "role delete"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会删除自定义角色。 | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role delete

此操作会删除自定义角色。

## 说明\{#description}

除非提供 `--yes`，否则命令会请求确认。组织角色无法删除。

## 概要\{#synopsis}

```bash
zilliz acl role delete <ROLE_ID>
[--project-id <value>]
[--yes]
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
# Delete a role after confirmation
zilliz acl role delete r-xxxxxxxx

# Skip the confirmation prompt
zilliz acl role delete r-xxxxxxxx --yes
```