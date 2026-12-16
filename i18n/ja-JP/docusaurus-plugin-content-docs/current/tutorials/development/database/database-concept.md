---
title: "データベースの説明 | Cloud"
slug: /database-concept
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データベースは、プロジェクト内のコレクションの論理コンテナです。アプリケーション、テナント、環境ごとにデータを整理しやすくなり、コレクション名と操作を選択したデータベースのスコープ内に保つことができます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-database-concept
sidebar_label: "データベースの説明"
sidebar_position: 31
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/database-concept/source.md"

---

import Admonition from '@theme/Admonition';

# データベースの説明

データベースは、プロジェクト内のコレクションの論理コンテナです。アプリケーション、テナント、環境ごとにデータを整理しやすくなり、コレクション名と操作を選択したデータベースのスコープ内に保つことができます。

Zilliz Cloud では、2つのデータベースモデルを使用します。

- **ベクトルデータベース内のデータベース**: Dedicated ベクトルデータベースによってホストされるデータベースです。ベクトルデータベースのエンドポイントを通じて、スキーマ管理、データの書き込み、削除、検索、クエリ、その他のコレクション操作をサポートします。

- **Search in Lake-Search 用のデータベース**: Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースとは独立しており、プロジェクトエンドポイント経由で Lake-Search を使用してクエリされます。

<Admonition type="info" title="Note">

このページでは、データベースモデルについて説明します。データベースを作成および管理するには、[Serving クラスター内のデータベース](./database) および [Search in Lake-Search 用のデータベース](./lake-search-database) を参照してください。

</Admonition>

## ベクトルデータベース内のデータベース\{#database-in-vector-databases}

ベクトルデータベース内のデータベースは、特定の Dedicated ベクトルデータベース内に作成されます。Dedicated クラスターを作成すると、それに伴ってデフォルトのデータベースが作成されます。必要に応じて、同じベクトルデータベース内に追加のデータベースを作成できます。

ベクトルデータベース内のデータベースは、ホスト元のクラスターのライフサイクルに紐づきます。

- ベクトルデータベースが一時停止されると、クラスターが再開されるまで、そのデータベースとコレクションは利用できなくなります。

- ベクトルデータベースが削除されると、そのデータベースとコレクションも削除されます。

このモデルは、常時稼働かつ低レイテンシーなデータアクセスを必要とする本番ワークロードに使用します。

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

## Search in Lake-Search 用のデータベース\{#database-for-search-in-lake-search}

Search in Lake-Search 用のデータベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースには関連付けられていません。このデータベース内のデータを検索またはクエリする場合は、プロジェクトエンドポイントを使用し、Lake-Search を指定します。

このモデルは、データベースとコレクションの管理、インポート、検索、クエリをサポートします。挿入、upsert、削除の操作はサポートしていません。

このモデルは、クエリの頻度が低かったり、バースト的なワークロードで検索されたりする大規模データセットに使用します。

```plaintext
Project
├── Serving Cluster
│   └── Database (default)
│       ├── Collection_01
│       └── Collection_02
└── Databases for Lake-Search
    ├── Database
    │   └── External_Collection_01
    └── Database
        └── Managed_Collection_01
```

## 比較\{#comparison}

|  | **Serving クラスター内のデータベース** | **Search in Lake-Search 用のデータベース** |
| --- | --- | --- |
| 最適な用途 | 常時稼働かつ低レイテンシーなデータアクセスを必要とする本番ワークロードです。 | バースト的な検索やクエリを伴う大規模データセットです。 |
| ホスト先 | ベクトルデータベース | プラットフォームで管理されるプロジェクトリソース |
| エンドポイント | Serving クラスターのエンドポイント | プロジェクトエンドポイント |
| コンピューティングリソース | ホスト元のベクトルデータベース | 指定された Lake-Search |
| データベースの作成/drop | 可 | 可 |
| コレクションの作成/drop | 可 | 可 |
| コレクションのロード/release | 可 | 不要 |
| Insert/upsert/delete | 可 | 不可 |
| インポート | 可 | 可 |
| 検索とクエリ | 可 | 可 |
| ライフサイクル | ベクトルデータベースに連動 | ベクトルデータベースから独立 |

## 次のステップ\{#next-steps}

- [Serving クラスター内のデータベース](./database)

- [Search in Lake-Search 用のデータベース](./lake-search-database)
