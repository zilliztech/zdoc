---
title: "role delete | Cloud"
slug: /cli/cli/Acl-role-delete
sidebar_label: "role delete"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はカスタムロールを削除します。 | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role delete

この操作はカスタムロールを削除します。

## Description\{#description}

`--yes` を指定しない限り、確認プロンプトが表示されます。組織ロールは削除できません。

## Synopsis\{#synopsis}

```bash
zilliz acl role delete <ROLE_ID>
[--project-id <value>]
[--yes]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **ROLE_ID** (*string*) -

    **[必須]**

    ロール ID を指定します。

- **--project-id** (*string*) -

    定義済みプロジェクトロールのプロジェクト境界を指定します。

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
# Delete a role after confirmation
zilliz acl role delete r-xxxxxxxx

# Skip the confirmation prompt
zilliz acl role delete r-xxxxxxxx --yes
```