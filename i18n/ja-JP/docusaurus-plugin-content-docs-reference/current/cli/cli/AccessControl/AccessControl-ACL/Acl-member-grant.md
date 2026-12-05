---
title: "member grant | Cloud"
slug: /cli/cli/Acl-member-grant
sidebar_label: "member grant"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はメンバーにロールを付与します。 | Cloud"
sidebar_position: 8
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# member grant

この操作はメンバーにロールを付与します。

## Description\{#description}

`--role` はロール ID（`r-...`）または正確なロール名を受け付けます。プロジェクトロールを名前で付与する場合は `--project-id` が必要です（ターミナルではプロンプトが表示されます）。組織ロールを名前で付与する場合は不要です。

付与は冪等ではありません。既存のバインディングを再付与すると拒否されます。

## Synopsis\{#synopsis}

```bash
zilliz acl member grant <MEMBER>
[--role <value>]
[--project-id <value>]
[--yes]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **MEMBER** (*string*) -

    **[必須]**

    メンバーをメールアドレスまたはユーザー ID（`usr-...`）で指定します。

- **--role** (*string*) -

    ロール ID または正確なロール名を指定します。このオプションは必須です。

- **--project-id** (*string*) -

    対象プロジェクトを指定します。

- **--yes, -y** (*boolean*) -

    確認プロンプトをスキップします。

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
zilliz acl member grant user@example.com --role "Data Reader"
zilliz acl member grant usr-xxxxxxxx --role r-xxxxxxxx --project-id proj-xxxxxxxx
```