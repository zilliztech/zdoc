---
title: "role describe | Cloud"
slug: /cli/cli/Acl-role-describe
sidebar_label: "role describe"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はロールとそのポリシーを表示します。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role describe

この操作はロールとそのポリシーを表示します。

## Description\{#description}

ロールは ID で識別されます。定義済みのプロジェクトロールの場合は `--project-id` を指定してください。

## Synopsis\{#synopsis}

```bash
zilliz acl role describe <ROLE_ID>
[--project-id <value>]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **ROLE_ID** (*string*) -

    **[必須]**

    ロール ID を指定します。

- **--project-id** (*string*) -

    定義済みプロジェクトロールのプロジェクト境界を指定します。

- **--api-key** (*string*) -

    API キーを指定します。環境変数および設定ファイルより優先されます。

- **--no-header** (*boolean*) -

    出力形式が `table` または `csv` の場合に、ヘッダー行を省略するかどうかを指定します。

- **--query, -q** (*string*) -

    出力をフィルタリングする JMESPath 式を指定します。

- **--output, -o** (*string*) -

    出力形式を指定します。指定可能な値は `json`、`table`、`text`、`yaml`、`csv` です。

## Example\{#example}

```bash
zilliz acl role describe r-xxxxxxxx
```