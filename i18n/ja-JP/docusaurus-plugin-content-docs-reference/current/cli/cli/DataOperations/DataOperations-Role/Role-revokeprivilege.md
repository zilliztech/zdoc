---
title: "revoke-privilege | Cloud"
slug: /cli/cli/Role-revokeprivilege
sidebar_label: "revoke-privilege"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作は、ロールから権限を取り消します。 | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# revoke-privilege

この操作は、ロールから権限を取り消します。

<Admonition type="info" title="Notes">

このコマンドは Dedicated クラスターでのみ使用できます。

</Admonition>

## Synopsis\{#synopsis}

```bash
zilliz role revoke-privilege
--role <value>
--privilege <value>
[--database <value>]
--collection <value>
[--output <json | table | text | yaml | csv>]
[--no-header]
[--query <value>]
```

## Options\{#options}

- **--role** (*string*) -

    **[必須]**

    ロール名を示します。

- **--privilege** (*string*) -

    **[必須]**

    権限名を示します。

- **--database** (*string*) -

    データベース名を示します。

- **--collection** (*string*) -

    **[必須]**

    コレクション名、またはすべてのコレクションを表す `*` を指定します。このオプションは必須です。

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
zilliz role revoke-privilege --role my_role --collection my_col --privilege Search
```