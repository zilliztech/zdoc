---
title: "list | Cloud"
slug: /cli/cli/ExternalCollectionRefresh-list
sidebar_label: "list"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作列出外部 Collection 刷新作业（可按 Collection 进行筛选）。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list

此操作列出外部 Collection 刷新作业（可按 Collection 进行筛选）。

## 说明\{#description}

列出当前集群上下文中的外部 Collection 刷新作业。使用 `--name` 和 `--database` 缩小结果范围。

## 概要\{#synopsis}

```bash
zilliz external-collection refresh list
[--name <value>]
[--database <value>]
```

## 选项\{#options}

- **--name** (*string*) -

    按外部 Collection 名称筛选。

- **--database** (*string*) -

    指定 Database 名称。

## 示例\{#example}

```bash
zilliz -o json external-collection refresh list --name my_external_coll

# Example output
# {
#   "jobs": []
# }
```