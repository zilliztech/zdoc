---
title: "delete | Cloud"
slug: /cli/cli/OnDemandCluster-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作はオンデマンドクラスターを削除します。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

この操作はオンデマンドクラスターを削除します。

## Synopsis\{#synopsis}

```bash
zilliz on-demand-cluster delete [OPTIONS]
```

## Options\{#options}

- **--cluster-id** (*string*) -

    **[必須]**

    削除するオンデマンドクラスター ID。

## Example\{#example}

```bash
zilliz on-demand-cluster delete --cluster-id in-xxxxxxxxxxxx
```