---
title: "status | Cloud"
slug: /cli/cli/Import-status
sidebar_label: "status"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作は import job のステータスを取得します。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# status

この操作は import job のステータスを取得します。

## Synopsis\{#synopsis}

```bash
zilliz import status
--job-id <value>
[--cluster-id <value>]
[--project-id <value>]
[--region-id <value>]
[--output <value>]
[--query <value>]
[--no-header]
```

## Options\{#options}

- **--job-id** (*string*) -

    **[必須]**

    `job-xxxxx` に似た import job ID を指定します。

- **--cluster-id** (*string*) -

    Indicates the ID of the involved クラスター in the specified import job, which is similar to `inxx-xxxxx`.

    If a クラスター is configured using `zilliz context set`, it automatically applies if this option is left unconfigured.

- **--project-id** (*string*) -

    プロジェクト ID を指定します。`--region-id` と併用すると `--cluster-id` の代替になります。

- **--region-id** (*string*) -

    リージョン ID を指定します。`--project-id` と併用すると `--cluster-id` の代替になります。

- **--output, -o** (*string*) -

    出力形式を指定します。指定可能な値:

    - `json`,

    - `table`,

    - `text`,

    - `yaml`,

    - `csv`.

- **--no-header** (*boolean*) -

    出力が `table` または `csv` に設定されている場合に、ヘッダー行を省略するかどうかを指定します。

- **--query, -q** (*string*) -

    出力をフィルタリングするための JMESPath 式を指定します。

## Example\{#example}

```bash
zilliz import status --job-id job-xxxx --cluster-id in01-xxxxxxxxxxxx
```