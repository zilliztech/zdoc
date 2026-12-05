---
title: "list | Cloud"
slug: /cli/cli/Alias-list
sidebar_label: "list"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作はすべての alias を一覧表示します。 | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list

この操作はすべての alias を一覧表示します。

## Synopsis\{#synopsis}

```bash
zilliz alias list [OPTIONS]
```

## Options\{#options}

- **--database** (*string*) -

    **[必須]**

    データベース名を指定します。

    If a クラスター is configured using `zilliz context set`, the データベース it belongs automatically applies if this option is left unconfigured.

- **--collection** (*string*) -

    Indicates the filter by コレクション name.

- **--output, -o** (*string*) -

    出力形式を指定します。指定可能な値は次のとおりです。

    - `json`,

    - `table`,

    - `text`,

    - `yaml`,

    - `csv`.

- **--no-header** (*boolean*) -

    出力が `table` または `csv` に設定されている場合に、ヘッダー行を省略するかどうかを指定します。

- **--query, -q** (*string*) -

    出力をフィルタリングする JMESPath 式を指定します。

## Example\{#example}

```bash
zilliz alias list --database default
```