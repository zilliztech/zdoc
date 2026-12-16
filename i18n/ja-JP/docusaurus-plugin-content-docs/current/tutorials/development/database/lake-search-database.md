---
title: "Lake-Search のデータベース | Cloud"
slug: /lake-search-database
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Lake-Search の Search 用データベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースとは紐付けられていません。このページでは、プロジェクトエンドポイントを介してデータベースを作成、表示、削除する方法を説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-lake-search-database
sidebar_label: "Lake-Search のデータベース"
sidebar_position: 82
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/lake-search-database/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Lake-Search のデータベース

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は Enterprise プラン以上でのみ利用できます。

</FeatureNote>

Lake-Search の Search 用データベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースとは紐付けられていません。このページでは、プロジェクトエンドポイントを介してデータベースを作成、表示、削除する方法を説明します。

<Admonition type="info" title="Notes">

このページは、Lake-Search の Search で使用するプロジェクトレベルのデータベースを対象としています。ベクトルデータベースでホストされるデータベースについては、[Serving クラスターのデータベース](./database) を参照してください。データベースモデルの比較については、[データベースの解説](./database-concept) を参照してください。

</Admonition>

## 事前準備\{#before-you-begin}

以下を満たしていることを確認してください。

- **Project Admin** のアクセス権を持っていること。ロールと権限の詳細については、[プラットフォームユーザーの管理](./manage-platform-users#project-users) を参照してください。

- プロジェクトエンドポイント（例: `https://{project-id}.{region}.api.zillizcloud.com`）を用意していること。

- プロジェクトへのアクセス権を持つ API キーを保有していること。

各プロジェクトでは、Lake-Search の Search 用データベースを最大 100 個作成できます。

## サポートされる操作\{#supported-operations}

| 操作 | サポート状況 |
| --- | --- |
| データベースの作成/drop | はい |
| コレクションの作成/drop | はい |
| コレクションのロード/release | 不要 |
| 検索/query | はい |
| インポート | はい |
| 挿入/upsert/delete | いいえ |

Lake-Search データベース内のすべてのコレクション（マネージドコレクションおよび外部コレクションを含む）では、インデックスの削除はサポートされていません。

## データベースを作成する\{#create-database}

このデータベースは、プロジェクト内の Lake-Search クラスターによって共有されるプロジェクトレベルのリソースです。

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

1. **Lake-Search** をクリックします。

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

Zilliz Cloud コンソールでデータベースを表示するには、プロジェクトに移動し、**Lake-Search** をクリックしてから **データベース** をクリックします。

## データベースを削除する\{#drop-database}

<Admonition type="danger" title="Danger">

データベースを削除すると、そのデータベースは直ちに削除され、復元できません。この操作は取り消せません。

</Admonition>

データベースを削除する前に、まずデータベース内のすべてのコレクションを削除してください。

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/drop" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{
    "dbName": "my_database"
  }'
```

Zilliz Cloud コンソールからデータベースを削除するには、プロジェクトに移動し、**Lake-Search** をクリックし、**Databases** をクリックして、対象のデータベースを削除します。

## 次のステップ\{#next-steps}

- [データベースの解説](./database-concept)

- [Serving クラスターのデータベース](./database)
