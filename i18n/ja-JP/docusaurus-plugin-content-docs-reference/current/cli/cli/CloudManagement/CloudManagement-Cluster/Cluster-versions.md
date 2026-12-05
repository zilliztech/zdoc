---
title: "versions | Cloud"
slug: /cli/cli/Cluster-versions
sidebar_label: "versions"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はリージョンまたはバックアップで利用可能な Milvus バージョンを一覧表示します。 | Cloud"
sidebar_position: 12
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# versions

この操作はリージョンまたはバックアップで利用可能な Milvus バージョンを一覧表示します。

## Description\{#description}

`--region-id` を指定するとそのリージョンで新しいクラスターに利用可能なバージョンを、`--backup-id` を指定するとバックアップをソースリージョンで復元できるバージョンを一覧表示します。どちらか一方のみを指定してください。

## Synopsis\{#synopsis}

```bash
zilliz cluster versions
[--region-id <value>]
[--backup-id <value>]
[--output <value>]
[--no-header]
[--query <value>]
[--api-key <value>]
[--wait]
[--body <value>]
```

## Options\{#options}

- **--region-id** (*string*) -

    対象リージョン ID を指定します（例: `aws-us-west-2`）。`--backup-id` を指定しない場合は必須です。

- **--backup-id** (*string*) -

    バックアップ ID を指定します。このバックアップをソースリージョンで復元できるバージョンを一覧表示します。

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

## Example\{#example}

```bash
# Versions available in a region
zilliz cluster versions --region-id aws-us-east-1

# Versions a backup can be restored to
zilliz cluster versions --backup-id backup-xxxxxxxx
```