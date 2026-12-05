---
title: "member roles | Cloud"
slug: /cli/cli/Acl-member-roles
sidebar_label: "member roles"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はメンバーに割り当てられたロールを一覧表示します。 | Cloud"
sidebar_position: 7
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# member roles

この操作はメンバーに割り当てられたロールを一覧表示します。

## Description\{#description}

メンバーはメールアドレスまたはユーザー ID（`usr-...`）で指定できます。

## Synopsis\{#synopsis}

```bash
zilliz acl member roles <MEMBER>
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **MEMBER** (*string*) -

    **[必須]**

    メンバーをメールアドレスまたはユーザー ID（`usr-...`）で指定します。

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
zilliz acl member roles user@example.com
```