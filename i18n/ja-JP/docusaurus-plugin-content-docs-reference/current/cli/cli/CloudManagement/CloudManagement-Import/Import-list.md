---
title: "list | Cloud"
slug: /cli/cli/Import-list
sidebar_label: "list"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作は、クラスターのインポートジョブを一覧表示します。 | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list

この操作は、クラスターのインポートジョブを一覧表示します。

## Synopsis\{#synopsis}

```bash
zilliz import list
[--cluster-id <value>]
[--page-size <value>]
[--page <size>]
[--database <value>]
[--project-id <value>]
[--region-id <value>]
[--output <value>]
[--query <value>]
[--no-header]
```

## Options\{#options}

- **--cluster-id** (*string*) -

    `inxx-xxxxx` に似たクラスター ID を示します。

    `zilliz context set` を使用してクラスターが設定されている場合、このオプションが未設定であれば自動的に適用されます。

- **--page-size** (*integer*) -

    1 ページあたりの項目数を示します。デフォルト値は **10** です。

- **--page** (*integer*) -

    現在のページ番号を示します。デフォルト値は **1** です。

- **--database** (*string*) -

    指定されたクラスター内のデータベース名を示します。

    `zilliz context set` を使用してデータベースが設定されている場合、このオプションが未設定であれば自動的に適用されます。

- **--project-id** (*string*) -

    プロジェクト ID を指定します。`--region-id` と併用すると `--cluster-id` の代替になります。

- **--region-id** (*string*) -

    リージョン ID を指定します。`--project-id` と併用すると `--cluster-id` の代替になります。

- **--output, -o** (*string*) -

    出力形式を示します。指定可能な値:

    - `json`,

    - `table`,

    - `text`,

    - `yaml`,

    - `csv`.

- **--no-header** (*boolean*) -

    出力が `table` または `csv` に設定されている場合に、ヘッダー行を省略するかどうかを示します。

- **--query, -q** (*string*) -

    出力をフィルタリングするための JMESPath 式を示します。

## Example\{#example}

```bash
zilliz import list --cluster-id in01-xxxxxxxxxxxx
```