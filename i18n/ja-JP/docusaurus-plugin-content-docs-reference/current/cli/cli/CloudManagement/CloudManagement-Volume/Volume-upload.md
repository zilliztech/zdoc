---
title: "upload | Cloud"
slug: /cli/cli/Volume-upload
sidebar_label: "upload"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はローカルファイルまたはディレクトリをボリュームにアップロードします。 | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# upload

この操作はローカルファイルまたはディレクトリをボリュームにアップロードします。

## Description\{#description}

ファイルはボリュームのルート、または `--path` を指定した場合はそのディレクトリにアップロードされます。大きなファイルはマルチパートでアップロードされ、`--part-size` でパートサイズ（MiB）を指定します。

`--policy` は、対象に既存ファイルがある場合の動作を指定します: `overwrite`、`skip-if-exists`、`skip-if-same-size`、`size-and-mtime`。

## Synopsis\{#synopsis}

```bash
zilliz volume upload
--name <value>
--source <value>
[--path <value>]
[--concurrency <value>]
[--part-size <value>]
[--policy <value>]
[--max-retries <value>]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--name** (*string*) -

    **[必須]**

    ボリューム名を指定します。

- **--source** (*string*) -

    **[必須]**

    アップロードするローカルファイルまたはディレクトリを指定します。

- **--path** (*string*) -

    ボリューム内のディレクトリを指定します。デフォルトはボリュームのルートです。

- **--concurrency** (*integer*) -

    同時アップロードリクエスト数を指定します。

- **--part-size** (*integer*) -

    マルチパートのパートサイズを MiB で指定します（5〜5120）。デフォルトでは自動的に選択されます。

- **--policy** (*string*) -

    既存ファイルの処理方法を指定します: `overwrite`、`skip-if-exists`、`skip-if-same-size`、`size-and-mtime`。

- **--max-retries** (*integer*) -

    ストレージリクエスト失敗時の再試行回数を指定します。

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
# Upload a directory to the volume root
zilliz volume upload --name my-volume --source ./data

# Upload into a subdirectory and skip files that already exist
zilliz volume upload --name my-volume --source ./data --path imports/2026-12 --policy skip-if-exists
```