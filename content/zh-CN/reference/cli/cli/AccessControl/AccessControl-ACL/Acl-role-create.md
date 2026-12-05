---
title: "role create | Cloud"
slug: /cli/cli/Acl-role-create
sidebar_label: "role create"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会创建自定义项目角色。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role create

此操作会创建自定义项目角色。

## 说明\{#description}

策略可以通过可重复的 `--policy` 简写或 `--policies-file` JSON 数组提供，二者互斥。简写格式为 `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]`；`create` 等操作不接受选择范围，而实例级操作需要选择范围。

只能创建项目角色：API 固定为项目作用域，组织角色为只读。

## 概要\{#synopsis}

```bash
zilliz acl role create
[--name <value>]
[--description <value>]
[--project-id <value>]
[--policy <value>]
[--policies-file <value>]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **--name** (*string*) -

    指定角色名称。此项为必填。

- **--description** (*string*) -

    指定角色描述。

- **--project-id** (*string*) -

    指定所属项目。省略时会在终端中提示输入。

- **--policy** (*array*) -

    以 `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]` 形式指定策略语句。可重复使用以提供多条语句。与 `--policies-file` 互斥。

- **--policies-file** (*string*) -

    指定包含策略数组的 JSON 文件。使用 `-` 从标准输入读取。与 `--policy` 互斥。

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
# Grant read access to a project and selected serving clusters
zilliz acl role create --project-id proj-xxxxxxxx --name "Data Reader" \
  --policy project_member:view \
  --policy serving_cluster:view=in01-a,in01-b \
  --policy 'serving_cluster_data:read=mydb/*@cluster=in01-abc'

# Load the policy array from JSON
zilliz acl role create --project-id proj-xxxxxxxx --name "Data Reader" --policies-file policy.json
```