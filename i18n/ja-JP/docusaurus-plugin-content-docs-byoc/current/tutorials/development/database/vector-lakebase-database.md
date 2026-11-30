---
title: "ベクトル Lakebase のデータベース | BYOC"
slug: /vector-lakebase-database
sidebar_label: "ベクトル Lakebase のデータベース"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ベクトル Lakebase 検索用のデータベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースには関連付けられていません。このページでは、プロジェクトエンドポイント経由でデータベースの作成、参照、削除を行う方法について説明します。 | BYOC"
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

ベクトル Lakebase 検索用のデータベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースには関連付けられていません。このページでは、プロジェクトエンドポイント経由でデータベースの作成、参照、削除を行う方法について説明します。

<Admonition type="info" title="Notes">

このページでは、ベクトル Lakebase 検索で使用するプロジェクトレベルのデータベースについて説明します。ベクトルデータベースでホストされるデータベースについては、[ベクトルデータベース内のデータベース](./database) を参照してください。データベースモデルの比較については、[データベースの概要](./database-concept) を参照してください。

</Admonition>

## 事前準備\{#before-you-begin}

以下を満たしていることを確認してください。

- **Project Admin** 権限を持っていること。ロールと権限の詳細については、[プラットフォームユーザーの管理](./manage-platform-users#project-users) を参照してください。

- プロジェクトエンドポイント（例: `https://{project-id}.{region}.api.zillizcloud.com`）を取得していること。

- プロジェクトへのアクセス権を持つ API キーを持っていること。

各プロジェクトでは、ベクトル Lakebase 検索用のデータベースを最大 100 個作成できます。

## サポートされる操作\{#supported-operations}

| 操作 | サポート |
| --- | --- |
| データベースの作成/drop | 可 |
| コレクションの作成/drop | 可 |
| コレクションのロード/release | 不要 |
| 検索/query | 可 |
| インポート | 可 |
| Insert/upsert/delete | 不可 |

ベクトル Lakebase データベース内のすべてのコレクション（マネージドコレクションおよび外部コレクションを含む）は、インデックスの削除をサポートしていません。

## データベースの作成\{#create-database}

このデータベースは、プロジェクト内のコンピュートクラスターで共有されるプロジェクトレベルのリソースです。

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

## データベースの参照\{#view-databases}

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/list" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{}'
```

Zilliz Cloud コンソールでデータベースを参照するには、プロジェクトに移動し、**ベクトル Lakebase** をクリックしてから、**データベース** をクリックします。

## データベースの削除\{#drop-database}

<Admonition type="danger" title="Danger">

データベースを削除すると、直ちに削除され、復元できません。この操作は元に戻せません。

</Admonition>

データベースを削除する前に、まずデータベース内のすべてのコレクションを削除する必要があります。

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

- [データベースの概要](./database-concept)

- [ベクトルデータベース内のデータベース](./database)
