---
title: "ベクトル Lakebase のデータベース | Cloud"
slug: /vector-lakebase-database
sidebar_label: "ベクトル Lakebase のデータベース"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ベクトル Lakebase 検索用のデータベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースとは紐付けられていません。このページでは、プロジェクトエンドポイントを使用してデータベースを作成、表示、削除する方法について説明します。 | Cloud"
type: origin
token: KTWtw4V6SiTpDMkeGMQc8lChn8b
sidebar_position: 3
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# ベクトル Lakebase のデータベース

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Enterprise プラン以上でのみ利用できます。

</FeatureNote>

ベクトル Lakebase 検索用のデータベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースとは紐付けられていません。このページでは、プロジェクトエンドポイントを使用してデータベースを作成、表示、削除する方法について説明します。

<Admonition type="info" title="Notes">

このページは、ベクトル Lakebase 検索で使用されるプロジェクトレベルのデータベースを対象としています。ベクトルデータベースでホストされるデータベースについては、[ベクトルデータベース内のデータベース](./database) を参照してください。データベースモデルの比較については、[データベースの説明](./database-concept) を参照してください。

</Admonition>

## 事前準備\{#before-you-begin}

次の条件を満たしていることを確認してください。

- **Project Admin** のアクセス権を持っていること。ロールと権限の詳細については、[プラットフォームユーザーの管理](./manage-platform-users#project-users) を参照してください。

- プロジェクトエンドポイント（例：`https://{project-id}.{region}.api.zillizcloud.com`）を用意していること。

- プロジェクトへのアクセス権を持つ API キーがあること。

各プロジェクトで、ベクトル Lakebase 検索用のデータベースを最大 100 個作成できます。

## サポートされる操作\{#supported-operations}

| 操作 | サポート |
| --- | --- |
| データベースの作成/drop | はい |
| コレクションの作成/drop | はい |
| コレクションのロード/release | 不要 |
| 検索/query | はい |
| インポート | はい |
| 挿入/upsert/delete | いいえ |

ベクトル Lakebase データベース内のすべてのコレクション（管理コレクションと外部コレクションを含む）では、インデックスの削除はサポートされていません。

## データベースを作成する\{#create-database}

このデータベースは、プロジェクト内の Compute クラスター間で共有されるプロジェクトレベルのリソースです。

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/create" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{
    "dbName": "my_database"
  }'
```

Zilliz Cloud コンソールからデータベースを作成することもできます。

<Procedures>

1. プロジェクトに移動します。

1. **ベクトル Lakebase** をクリックします。

1. **データベース** をクリックします。

1. **Create データベース** をクリックします。

1. データベース名を入力します。

1. **Create** をクリックします。

</Procedures>

## データベースを表示する\{#view-databases}

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/list" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{}'
```

Zilliz Cloud コンソールでデータベースを表示するには、プロジェクトに移動し、**ベクトル Lakebase** をクリックしてから、**データベース** をクリックします。

## データベースを削除する\{#drop-database}

<Admonition type="danger" title="Danger">

データベースを削除すると、直ちに削除され、復元することはできません。この操作は元に戻せません。

</Admonition>

データベースを削除する前に、データベース内のすべてのコレクションを先に削除してください。

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/drop" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{
    "dbName": "my_database"
  }'
```

Zilliz Cloud コンソールからデータベースを削除するには、プロジェクトに移動し、**ベクトル Lakebase** をクリックし、**データベース** をクリックして、対象のデータベースを削除します。

## 次のステップ\{#next-steps}

- [データベースの説明](./database-concept)

- [ベクトルデータベース内のデータベース](./database)
