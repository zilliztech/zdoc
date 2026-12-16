---
title: "データベースの説明 | Cloud"
slug: /database-concept
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データベースは、プロジェクト内でコレクションを格納する論理コンテナです。アプリケーション、テナント、環境ごとにデータを整理しながら、コレクション名と操作を選択したデータベースのスコープ内に保つことができます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-database-concept
sidebar_label: "データベースの説明"
sidebar_position: 31
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/database-concept/source.md"

---

import Admonition from '@theme/Admonition';

# データベースの説明

データベースは、プロジェクト内でコレクションを格納する論理コンテナです。アプリケーション、テナント、環境ごとにデータを整理しながら、コレクション名と操作を選択したデータベースのスコープ内に保つことができます。

Zilliz Cloud では、2つのデータベースモデルを使用します。

- **ベクトルデータベース内のデータベース**: Dedicated ベクトルデータベースでホストされるデータベースです。ベクトルデータベースのエンドポイントを通じて、スキーマ管理、データの書き込み、削除、検索、クエリ、その他のコレクション操作をサポートします。

- **Lake-Search の Search 用データベース**: Zilliz Cloud で管理されるプロジェクトレベルのデータベースです。ベクトルデータベースから独立しており、プロジェクトエンドポイントを通じて Lake-Search でクエリされます。

<Admonition type="info" title="Note">

このページでは、データベースモデルについて説明します。データベースを作成および管理するには、[サービングクラスター内のデータベース](./database) と [Lake-Search の Search 用データベース](./lake-search-database) を参照してください。

</Admonition>

## ベクトルデータベース内のデータベース\{#database-in-vector-databases}

ベクトルデータベース内のデータベースは、特定の Dedicated ベクトルデータベース内に作成されます。Dedicated クラスターが作成されると、それと同時にデフォルトのデータベースが作成されます。必要に応じて、同じベクトルデータベース内に追加のデータベースを作成できます。

ベクトルデータベース内のデータベースは、ホストしているクラスターのライフサイクルに連動します。

- ベクトルデータベースが一時停止されると、そのデータベースとコレクションは、クラスターが再開されるまで使用できなくなります。

- ベクトルデータベースが削除されると、そのデータベースとコレクションも削除されます。

このモデルは、データへの常時稼働かつ低レイテンシのアクセスを必要とする本番ワークロードに使用します。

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

## Lake-Search の Search 用データベース\{#database-for-search-in-lake-search}

Lake-Search の Search 用データベースは、Zilliz Cloud で管理されるプロジェクトレベルのデータベースです。ベクトルデータベースには連動しません。このデータベース内のデータを検索またはクエリする場合は、プロジェクトエンドポイントを使用し、Lake-Search を指定します。

このモデルは、データベースとコレクションの管理、インポート、検索、クエリをサポートします。insert、upsert、delete の各操作はサポートしていません。

このモデルは、クエリ頻度が低い、またはバースト的なワークロードで検索される大規模データセットに使用します。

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

|  | **サービングクラスター内のデータベース** | **Lake-Search の Search 用データベース** |
| --- | --- | --- |
| 最適な用途 | データへの常時稼働かつ低レイテンシのアクセスを必要とする本番ワークロードです。 | バースト的な検索やクエリを伴う大規模データセットです。 |
| ホスト先 | ベクトルデータベース | プラットフォームで管理されるプロジェクトリソース |
| エンドポイント | サービングクラスターのエンドポイント | プロジェクトエンドポイント |
| コンピューティングリソース | ホストしているベクトルデータベース | 指定した Lake-Search |
| データベースの作成/drop | はい | はい |
| コレクションの作成/drop | はい | はい |
| コレクションのロード/release | はい | 不要 |
| insert/upsert/delete | はい | いいえ |
| インポート | はい | はい |
| 検索とクエリ | はい | はい |
| ライフサイクル | ベクトルデータベースに連動 | ベクトルデータベースから独立 |

## 次のステップ\{#next-steps}

- [サービングクラスター内のデータベース](./database)

- [Lake-Search の Search 用データベース](./lake-search-database)
