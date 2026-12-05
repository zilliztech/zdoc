---
title: "export | Cloud"
slug: /cli/cli/Backup-export
sidebar_label: "export"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作はバックアップを外部ストレージにエクスポートします。 | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# export

この操作はバックアップを外部ストレージにエクスポートします。

## Description\{#description}

Zilliz Cloud では、バックアップはデータのコピーであり、データ損失やシステム障害が発生した場合に、クラスター全体または特定のコレクションを復元できます。

バックアップファイルは、インテグレーション ID で識別される統合ストレージサービスにエクスポートできます。この操作は非同期であり、ジョブが作成されます。ジョブの進行状況を取得するには、[`zilliz job describe`](./Job-describe) を実行できます。

<Admonition type="info" title="Notes">

この機能は **Dedicated** クラスターでのみ利用できます。

</Admonition>

## Synopsis\{#synopsis}

```bash
zilliz backup export
--cluster-id <value>
--backup-id <value>
--integration-id <value>
[--directory <value>]
[--output <value>]
[--query <value>]
[--no-header]
```

## Options\{#options}

- **--cluster-id** (*string*) -

    **[必須]**

    `inxx-xxxxx` のようなクラスター ID を示します。

    `zilliz context set` を使用してクラスターが設定されている場合、このオプションを設定しなくても自動的に適用されます。

- **--backup-id** (*string*) -

    **[必須]**

    `backupx-xxxxx` のようなバックアップ ID を示します。

- **--integration-id** (*string*) -

    **[必須]**

    `integ-xxxxx` のようなストレージインテグレーション ID を示します。

- **--directory** (*string*) -

    外部ストレージ内の対象ディレクトリを示します。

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
zilliz backup export --cluster-id in01-xxxx \
--backup-id backup-xxxx \
--integration-id integ-xxxx
```