---
title: "group roles | Cloud"
slug: /cli/cli/Acl-group-roles
sidebar_label: "group roles"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会列出分配给组的角色。 | Cloud"
sidebar_position: 12
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group roles

此操作会列出分配给组的角色。

## 说明\{#description}

提供组 ID 以列出其角色。

## 概要\{#synopsis}

```bash
zilliz acl group roles <GROUP_ID>
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **GROUP_ID** (*string*) -

    **[必需]**

    指定组 ID。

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
zilliz acl group roles g-xxxxxxxx
```