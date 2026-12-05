---
title: "drop | Cloud"
slug: /cli/cli/Database-drop
sidebar_label: "drop"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作はデータベースを削除します。（Dedicated のみ） | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# drop

この操作はデータベースを削除します。（Dedicated のみ）

<Admonition type="info" title="Notes">

このコマンドは Dedicated クラスターに適用されます。

</Admonition>

## Synopsis\{#synopsis}

```bash
zilliz database drop
--name <value>
[--output <json | table | text | yaml | csv>]
[--no-header]
[--query <value>]
```

## Options\{#options}

- **--name** (*string*) -

    **[必須]**

    削除するデータベース名を指定します。

- **--output, -o** (*string*) -

    出力形式を指定します。指定可能な値:

    - `json`,

    - `table`,

    - `text`,

    - `yaml`,

    - `csv`.

- **--no-header** (*boolean*) -

    出力が `table` または `csv` に設定されている場合に、ヘッダー行を省略するかどうかを指定します。

- **--query, -q** (*string*) -

    出力をフィルタリングするための JMESPath 式を指定します。

- **--yes, -y** (*boolean*) -

    確認プロンプトをスキップするかどうかを指定します。

## Example\{#example}

```bash
zilliz database drop --name my_database
```