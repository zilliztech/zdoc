---
title: "delete | Cloud"
slug: /cli/cli/OnDemandCluster-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作会删除按需集群。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

此操作会删除按需集群。

## 概要\{#synopsis}

```bash
zilliz on-demand-cluster delete [OPTIONS]
```

## 选项\{#options}

- **--cluster-id** (*string*) -

    **[必需]**

    **[必填]**

    要删除的按需集群 ID。

## 示例\{#example}

```bash
zilliz on-demand-cluster delete --cluster-id in-xxxxxxxxxxxx
```