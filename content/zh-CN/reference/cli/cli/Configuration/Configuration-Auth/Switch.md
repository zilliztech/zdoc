---
title: "switch | Cloud"
slug: /cli/cli/Switch
sidebar_label: "switch"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会切换到其他组织。 | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# switch

此操作会切换到其他组织。

<strong>注意：</strong> `zilliz auth switch` 是为向后兼容而保留的已弃用别名。在新脚本中，请使用此命令。

## 说明\{#description}

切换组织会清除当前的集群上下文，因此在运行集群命令前，请使用 `zilliz context set` 重新配置。

如果省略组织 ID，将显示交互式选择列表。在非交互式 Shell 中，请显式传入组织 ID。

组织数据在浏览器登录后可用。如果未找到组织数据，请先运行 `zilliz login`。

## 概要\{#synopsis}

```bash
zilliz switch [<ORG_ID>]
```

## 选项\{#options}

- **ORG_ID** (*string*) -

    指定要切换到的组织 ID 或名称。如果省略，将显示交互式选择列表。

## 示例\{#example}

```bash
# Select an organization interactively
zilliz switch

# Switch to a specific organization
zilliz switch org-xxxxxxxxxxxx
```