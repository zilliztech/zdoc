---
title: "role create | Cloud"
slug: /cli/cli/Acl-role-create
sidebar_label: "role create"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はカスタムプロジェクトロールを作成します。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role create

この操作はカスタムプロジェクトロールを作成します。

## Description\{#description}

ポリシーは繰り返し指定できる `--policy` の省略形式、または `--policies-file` の JSON 配列で指定します（併用不可）。省略形式は `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]` です。`create` などの操作は選択範囲を取らず、インスタンススコープの操作は取ります。

作成できるのはプロジェクトロールのみです。API はプロジェクトスコープに固定されており、組織ロールは読み取り専用です。

## Synopsis\{#synopsis}

```bash
zilliz acl role create
[--name <value>]
[--description <value>]
[--project-id <value>]
[--policy <value>]
[--policies-file <value>]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--name** (*string*) -

    ロール名を指定します。このオプションは必須です。

- **--description** (*string*) -

    ロールの説明を指定します。

- **--project-id** (*string*) -

    所有プロジェクトを指定します。省略時はターミナルでプロンプトが表示されます。

- **--policy** (*array*) -

    `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]` 形式のポリシーステートメントを指定します。複数指定する場合は繰り返します。`--policies-file` とは併用できません。

- **--policies-file** (*string*) -

    ポリシー配列を含む JSON ファイルを指定します。`-` で標準入力から読み取ります。`--policy` とは併用できません。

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
# Grant read access to a project and selected serving clusters
zilliz acl role create --project-id proj-xxxxxxxx --name "Data Reader" \
  --policy project_member:view \
  --policy serving_cluster:view=in01-a,in01-b \
  --policy 'serving_cluster_data:read=mydb/*@cluster=in01-abc'

# Load the policy array from JSON
zilliz acl role create --project-id proj-xxxxxxxx --name "Data Reader" --policies-file policy.json
```