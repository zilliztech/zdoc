---
title: "describe | Cloud"
slug: /cli/cli/StorageIntegration-describe
sidebar_label: "describe"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作は、ストレージ統合を ID で詳細表示し、現在の設定、ステータス、検証メッセージを確認できるようにします。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# describe

この操作は、ストレージ統合を ID で詳細表示し、現在の設定、ステータス、検証メッセージを確認できるようにします。

## Synopsis\{#synopsis}

```bash
zilliz storage-integration describe --integration-id <string>
```

## Options\{#options}

- **--integration-id** (*string*) -

    **[必須]**

    ストレージ統合 ID を指定します。

## Example\{#example}

```bash
zilliz storage-integration describe --integration-id int-xxxxxxxx
```