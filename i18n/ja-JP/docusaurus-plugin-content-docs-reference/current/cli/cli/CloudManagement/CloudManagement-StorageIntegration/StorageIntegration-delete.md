---
title: "delete | Cloud"
slug: /cli/cli/StorageIntegration-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作は、ID によってストレージ統合を削除します。外部バケットの認証情報を Zilliz Cloud で利用できないようにする必要がある場合に使用します。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

この操作は、ID によってストレージ統合を削除します。外部バケットの認証情報を Zilliz Cloud で利用できないようにする必要がある場合に使用します。

## Synopsis\{#synopsis}

```bash
zilliz storage-integration delete --integration-id <string>
```

## Options\{#options}

- **--integration-id** (*string*) -

    **[必須]**

    ストレージ統合 ID を指定します。

## Example\{#example}

```bash
zilliz storage-integration delete --integration-id int-xxxxxxxx
```