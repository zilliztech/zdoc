---
title: "role list | Cloud"
slug: /cli/cli/Acl-role-list
sidebar_label: "role list"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はスコープ内で利用可能なロールを一覧表示します。 | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role list

この操作はスコープ内で利用可能なロールを一覧表示します。

## Description\{#description}

プロジェクトロールには `--project-id` を使用し（ターミナルでは省略時にプロンプトが表示されます）、組織ロールには `--type org` を使用します。この CLI では組織ロールは読み取り専用で、作成・更新・削除はできません。

## Synopsis\{#synopsis}

```bash
zilliz acl role list
[--type <value>]
[--project-id <value>]
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--type** (*string*) -

    ロールのスコープを指定します: `project` または `org`。

- **--project-id** (*string*) -

    ロールを一覧表示するプロジェクトを指定します。

- **--page** (*integer*) -

    ページ番号を指定します。

- **--page-size** (*integer*) -

    1 ページあたりの項目数を指定します（最大 100）。

- **--all, -a** (*boolean*) -

    すべてのページの結果を取得します。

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
# Roles in a project
zilliz acl role list --project-id proj-xxxxxxxx

# Roles in the organization
zilliz acl role list --type org
```