---
title: "create-vectorlake | Cloud"
slug: /cli/cli/Cluster-create-vectorlake
sidebar_label: "create-vectorlake"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はスタンドアロンの VectorLake インスタンスを作成します。 | Cloud"
sidebar_position: 11
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# create-vectorlake

この操作はスタンドアロンの VectorLake インスタンスを作成します。

## Description\{#description}

インスタンスは指定したプロジェクトとリージョンに作成されます。`--session-ttl` でアイドル時に自動サスペンドし、クエリノードの上限で容量を制限できます。

非同期の作成ジョブを待機するには `--wait` を指定します。

## Synopsis\{#synopsis}

```bash
zilliz cluster create-vectorlake
--project-id <value>
--region-id <value>
[--session-ttl <value>]
[--max-query-node-cu <value>]
[--max-query-node-replicas <value>]
[--api-key <value>]
[--wait]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[必須]**

    インスタンスを所有するプロジェクトの ID を指定します。

- **--region-id** (*string*) -

    **[必須]**

    クラウドリージョンを指定します（例: `aws-us-east-1`）。

- **--session-ttl** (*string*) -

    自動サスペンドの TTL を指定します（例: `30m`、`1h`、`90s`）。最小値は 60 秒です。

- **--max-query-node-cu** (*integer*) -

    クエリノードの最大 CU を指定します。

- **--max-query-node-replicas** (*integer*) -

    クエリノードの最大レプリカ数を指定します。

- **--api-key** (*string*) -

    API キーを指定します。環境変数および設定ファイルより優先されます。

- **--wait** (*boolean*) -

    非同期ジョブの完了を待機します。

- **--no-header** (*boolean*) -

    出力形式が `table` または `csv` の場合に、ヘッダー行を省略するかどうかを指定します。

- **--query, -q** (*string*) -

    出力をフィルタリングする JMESPath 式を指定します。

- **--output, -o** (*string*) -

    出力形式を指定します。指定可能な値は `json`、`table`、`text`、`yaml`、`csv` です。

## Example\{#example}

```bash
# Create a VectorLake instance in a project and region
zilliz cluster create-vectorlake --project-id proj-xxxxxxxx --region-id aws-us-east-1

# Cap the query nodes and suspend after 30 minutes of inactivity
zilliz cluster create-vectorlake --project-id proj-xxxxxxxx --region-id aws-us-east-1 \
  --session-ttl 30m --max-query-node-cu 4 --max-query-node-replicas 2
```