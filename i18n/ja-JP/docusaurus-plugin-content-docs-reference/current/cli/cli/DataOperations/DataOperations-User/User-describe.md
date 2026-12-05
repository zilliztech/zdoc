---
title: "describe | Cloud"
slug: /cli/cli/User-describe
sidebar_label: "describe"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作はユーザーの詳細を取得します。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# describe

この操作はユーザーの詳細を取得します。

<Admonition type="info" title="Notes">

This command is available for Dedicated クラスター only. You can run `zilliz context set` to switch among クラスター.

</Admonition>

## Synopsis\{#synopsis}

```bash
zilliz user describe
--user <value>
[--output <json | table | text | yaml | csv]
[--no-header]
[--query <value>]
```

## Options\{#options}

- **--user** (*string*) -

    **[必須]**

    ユーザー名を示します。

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
zilliz user describe --user my_user
```