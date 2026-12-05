---
title: "role list | Cloud"
slug: /cli/cli/Acl-role-list
sidebar_label: "role list"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会列出作用域内可用的角色。 | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role list

此操作会列出作用域内可用的角色。

## 说明\{#description}

使用 `--project-id` 列出项目角色（在终端中省略时会提示输入），或使用 `--type org` 列出组织角色。此 CLI 中的组织角色为只读：无法创建、更新或删除。

## 概要\{#synopsis}

```bash
zilliz acl role list
[--type <value>]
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

- **--type** (*string*) -

    指定角色作用域：`project` 或 `org`。

- **--project-id** (*string*) -

    指定要列出角色的项目。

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
# Roles in a project
zilliz acl role list --project-id proj-xxxxxxxx

# Roles in the organization
zilliz acl role list --type org
```