---
title: "role update | Cloud"
slug: /cli/cli/Acl-role-update
sidebar_label: "role update"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はカスタムロールを更新します。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role update

この操作はカスタムロールを更新します。

## Description\{#description}

`--name`、`--description`、`--policy`、`--policies-file` のいずれかを 1 つ以上指定します。ポリシーのフラグは既存のステートメントを置き換えます。

組織ロールは読み取り専用です。対象が組織ロールの場合は警告が表示されます。

## Synopsis\{#synopsis}

```bash
zilliz acl role update <ROLE_ID>
[--name <value>]
[--description <value>]
[--project-id <value>]
[--policy <value>]
[--policies-file <value>]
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

- **--name** (*string*) -

    新しいロール名を指定します。

- **--description** (*string*) -

    新しいロールの説明を指定します。

- **--project-id** (*string*) -

    プロジェクト境界のアサーションを指定します。

- **--policy** (*array*) -

    `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]` 形式の置き換えポリシーステートメントを指定します。複数指定する場合は繰り返します。

- **--policies-file** (*string*) -

    置き換えポリシー配列を含む JSON ファイルを指定します。`-` で標準入力から読み取ります。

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
# Rename a role and replace its policy
zilliz acl role update r-xxxxxxxx --name "Project Reader" --policy project_member:view
```