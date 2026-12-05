---
title: "group list | Cloud"
slug: /cli/cli/Acl-group-list
sidebar_label: "group list"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作は組織の SCIM グループを一覧表示します。 | Cloud"
sidebar_position: 10
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group list

この操作は組織の SCIM グループを一覧表示します。

## Description\{#description}

`--name` でグループ名を絞り込めます。

## Synopsis\{#synopsis}

```bash
zilliz acl group list
[--name <value>]
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--name** (*string*) -

    グループ名でフィルタリングします。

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
zilliz acl group list
zilliz acl group list --name platform
```