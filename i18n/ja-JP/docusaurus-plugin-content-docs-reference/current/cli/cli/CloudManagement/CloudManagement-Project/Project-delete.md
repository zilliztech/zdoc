---
title: "delete | Cloud"
slug: /cli/cli/Project-delete
sidebar_label: "delete"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作は空のプロジェクトを削除します。 | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

この操作は空のプロジェクトを削除します。

## Description\{#description}

クラスターやその他のリソースが含まれていないプロジェクトのみ削除できます。`--yes` を指定しない限り、確認プロンプトが表示されます。

## Synopsis\{#synopsis}

```bash
zilliz project delete
--project-id <value>
[--output <value>]
[--no-header]
[--query <value>]
[--api-key <value>]
[--wait]
[--body <value>]
[--yes]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[必須]**

    削除するプロジェクトの ID を指定します。

- **--output, -o** (*string*) -

    出力形式を指定します。指定可能な値は `json`、`table`、`text`、`yaml`、`csv` です。

- **--no-header** (*boolean*) -

    出力形式が `table` または `csv` の場合に、ヘッダー行を省略するかどうかを指定します。

- **--query, -q** (*string*) -

    出力をフィルタリングする JMESPath 式を指定します。

- **--api-key** (*string*) -

    API キーを指定します。環境変数および設定ファイルより優先されます。

- **--wait** (*boolean*) -

    非同期ジョブの完了を待機します。

- **--body** (*string*) -

    生の JSON リクエストボディ、またはその `file://` パスを指定します。

- **--yes, -y** (*boolean*) -

    確認プロンプトをスキップします。

## Example\{#example}

```bash
# Delete a project after confirmation
zilliz project delete --project-id proj-xxxxxxxx

# Skip the confirmation prompt
zilliz project delete --project-id proj-xxxxxxxx --yes
```