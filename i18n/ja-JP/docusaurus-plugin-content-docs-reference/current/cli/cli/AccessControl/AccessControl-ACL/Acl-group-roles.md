---
title: "group roles | Cloud"
slug: /cli/cli/Acl-group-roles
sidebar_label: "group roles"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はグループに割り当てられたロールを一覧表示します。 | Cloud"
sidebar_position: 12
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group roles

この操作はグループに割り当てられたロールを一覧表示します。

## Description\{#description}

グループ ID を指定してロールを一覧表示します。

## Synopsis\{#synopsis}

```bash
zilliz acl group roles <GROUP_ID>
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **GROUP_ID** (*string*) -

    **[必須]**

    グループ ID を指定します。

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
zilliz acl group roles g-xxxxxxxx
```