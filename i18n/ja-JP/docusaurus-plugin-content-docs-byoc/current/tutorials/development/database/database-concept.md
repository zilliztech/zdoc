---
title: "データベースの概要 | BYOC"
slug: /database-concept
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データベースは、プロジェクト内でコレクションを格納する論理コンテナです。アプリケーション、テナント、環境ごとにデータを整理しつつ、コレクション名と操作のスコープを選択したデータベースに限定できます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-database-concept
sidebar_label: "データベースの概要"
sidebar_position: 31
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/database-concept/source.md"

---

import Admonition from '@theme/Admonition';

# データベースの概要

データベースは、プロジェクト内でコレクションを格納する論理コンテナです。アプリケーション、テナント、環境ごとにデータを整理しつつ、コレクション名と操作のスコープを選択したデータベースに限定できます。

Zilliz Cloud では、2 つのデータベースモデルを使用します。

- **ベクトルデータベース内のデータベース**: Dedicated ベクトルデータベースでホストされるデータベースです。ベクトルデータベースのエンドポイントを通じて、スキーマ管理、データの書き込み、削除、検索、クエリ、その他のコレクション操作をサポートします。

- **Lake-Search での検索用データベース**: Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースから独立しており、Lake-Search を使用してプロジェクトエンドポイント経由でクエリされます。

<Admonition type="info" title="Note">

このページでは、データベースモデルについて説明します。データベースの作成と管理については、[サービングクラスター内のデータベース](./database) および [Lake-Search での検索用データベース](./lake-search-database) を参照してください。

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

## Lake-Search での検索用データベース\{#database-for-search-in-lake-search}

Lake-Search での検索用データベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースには紐づきません。このデータベース内のデータを検索またはクエリする際は、プロジェクトエンドポイントを使用し、Lake-Search を指定します。

このモデルでは、データベースとコレクションの管理、インポート、検索、クエリをサポートしています。insert、upsert、delete 操作はサポートしていません。

クエリの頻度が低い大規模データセットや、バースト的な検索ワークロードには、このモデルを使用してください。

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

|  | **サービングクラスター内のデータベース** | **Lake-Search での検索用データベース** |
| --- | --- | --- |
| 最適な用途 | 常時稼働で低レイテンシーなデータアクセスを必要とする本番ワークロード。 | バースト的な検索やクエリを伴う大規模データセット。 |
| ホスト先 | ベクトルデータベース | プラットフォーム管理のプロジェクトリソース |
| エンドポイント | サービングクラスターのエンドポイント | プロジェクトエンドポイント |
| コンピュートリソース | ホスト元のベクトルデータベース | 指定した Lake-Search |
| データベースの作成/drop | はい | はい |
| コレクションの作成/drop | はい | はい |
| コレクションの load/release | はい | 不要 |
| insert/upsert/delete | はい | いいえ |
| インポート | はい | はい |
| 検索とクエリ | はい | はい |
| ライフサイクル | ベクトルデータベースに紐づく | ベクトルデータベースから独立 |

## 次のステップ\{#next-steps}

- [サービングクラスター内のデータベース](./database)

- [Lake-Search での検索用データベース](./lake-search-database)
