---
title: "データベースの概要 | BYOC"
slug: /database-concept
sidebar_label: "データベースの概要"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "データベースは、プロジェクト内でコレクションを格納する論理コンテナです。アプリケーション、テナント、環境ごとにデータを整理しつつ、コレクション名と操作のスコープを選択したデータベースに限定できます。 | BYOC"
type: origin
token: B7SFwbn76iUM06kkYzBcffE8nYf
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


# データベースの概要

データベースは、プロジェクト内でコレクションを格納する論理コンテナです。アプリケーション、テナント、環境ごとにデータを整理しつつ、コレクション名と操作のスコープを選択したデータベースに限定できます。

Zilliz Cloud では、2 つのデータベースモデルを使用します。

- **ベクトルデータベース内のデータベース**: Dedicated ベクトルデータベースでホストされるデータベースです。ベクトルデータベースのエンドポイントを通じて、スキーマ管理、データの書き込み、削除、検索、クエリ、その他のコレクション操作をサポートします。

- **ベクトル Lakebase 検索用のデータベース**: Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースとは独立しており、プロジェクトエンドポイントと ベクトル Lakebase を使用してクエリされます。

<Admonition type="info" title="Note">

このページでは、データベースモデルについて説明します。データベースの作成と管理については、[ベクトルデータベース内のデータベース](./database) および [ベクトル Lakebase 検索用のデータベース](./vector-lakebase-database) を参照してください。

</Admonition>

## ベクトルデータベース内のデータベース\{#database-in-vector-databases}

ベクトルデータベース内のデータベースは、特定の Dedicated ベクトルデータベース内に作成されます。Dedicated クラスターを作成すると、デフォルトのデータベースも同時に作成されます。必要に応じて、同じベクトルデータベース内に追加のデータベースを作成できます。

ベクトルデータベース内のデータベースは、ホスティングクラスターのライフサイクルに連動します。

- ベクトルデータベースが一時停止されると、クラスターが再開されるまで、そのデータベースとコレクションは使用できなくなります。

- ベクトルデータベースが削除されると、そのデータベースとコレクションも削除されます。

常時稼働で低レイテンシーなデータアクセスを必要とする本番ワークロードには、このモデルを使用してください。

```plaintext
Project
└── Serving Cluster
    ├── Database (default)
    │   ├── Collection_01
    │   └── Collection_02
    └── Database
        ├── Collection_03
        └── Collection_04
```

## ベクトル Lakebase 検索用のデータベース\{#database-for-vector-lakebase-search}

ベクトル Lakebase 検索用のデータベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースには関連付けられていません。このデータベース内のデータを検索またはクエリする際は、プロジェクトエンドポイントを使用し、ベクトル Lakebase を指定します。

このモデルでは、データベースとコレクションの管理、インポート、検索、クエリをサポートしています。insert、upsert、delete 操作はサポートしていません。

クエリの頻度が低い大規模データセットや、バースト的な検索ワークロードには、このモデルを使用してください。

```plaintext
Project
├── Serving Cluster
│   └── Database (default)
│       ├── Collection_01
│       └── Collection_02
└── Databases for on-demand search
    ├── Database
    │   └── External_Collection_01
    └── Database
        └── Managed_Collection_01
```

## 比較\{#comparison}

|  | **ベクトルデータベース内のデータベース** | **ベクトル Lakebase 検索用のデータベース** |
| --- | --- | --- |
| 最適な用途 | 常時稼働で低レイテンシーなデータアクセスを必要とする本番ワークロードです。 | バースト的な検索やクエリを伴う大規模データセットです。 |
| ホスト先 | ベクトルデータベース | プラットフォームで管理されるプロジェクトリソース |
| エンドポイント | サービングクラスターのエンドポイント | プロジェクトエンドポイント |
| コンピューティングリソース | ホスティングベクトルデータベース | 指定された ベクトル Lakebase |
| データベースの作成/drop | 可 | 可 |
| コレクションの作成/drop | 可 | 可 |
| コレクションのロード/release | 可 | 不要 |
| Insert/upsert/delete | 可 | 不可 |
| インポート | 可 | 可 |
| 検索とクエリ | 可 | 可 |
| ライフサイクル | ベクトルデータベースに連動 | ベクトルデータベースから独立 |

## 次のステップ\{#next-steps}

- [ベクトルデータベース内のデータベース](./database)

- [ベクトル Lakebase 検索用のデータベース](./vector-lakebase-database)
