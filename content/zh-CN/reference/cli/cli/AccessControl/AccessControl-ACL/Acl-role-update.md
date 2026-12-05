---
title: "role update | Cloud"
slug: /cli/cli/Acl-role-update
sidebar_label: "role update"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会更新自定义角色。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role update

此操作会更新自定义角色。

## 说明\{#description}

至少提供 `--name`、`--description`、`--policy` 或 `--policies-file` 中的一项。策略参数会替换现有语句。

组织角色为只读；当目标为组织角色时，命令会给出警告。

## 概要\{#synopsis}

```bash
zilliz acl role update <ROLE_ID>
[--name <value>]
[--description <value>]
[--project-id <value>]
[--policy <value>]
[--policies-file <value>]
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

- **--name** (*string*) -

    指定新的角色名称。

- **--description** (*string*) -

    指定新的角色描述。

- **--project-id** (*string*) -

    指定项目边界断言。

- **--policy** (*array*) -

    以 `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]` 形式指定替换策略语句。可重复使用以提供多条语句。

- **--policies-file** (*string*) -

    指定包含替换策略数组的 JSON 文件。使用 `-` 从标准输入读取。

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
# Rename a role and replace its policy
zilliz acl role update r-xxxxxxxx --name "Project Reader" --policy project_member:view
```