---
title: "Lake-Search のデータベース | BYOC"
slug: /lake-search-database
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Lake-Search の Search で使用するデータベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースには関連付けられていません。このページでは、プロジェクトエンドポイントを通じてデータベースを作成、表示、削除する方法について説明します。 | BYOC"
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

この機能は、Enterprise プラン以上でのみ利用できます。

</FeatureNote>

Lake-Search の Search で使用するデータベースは、Zilliz Cloud が管理するプロジェクトレベルのデータベースです。ベクトルデータベースには関連付けられていません。このページでは、プロジェクトエンドポイントを通じてデータベースを作成、表示、削除する方法について説明します。

<Admonition type="info" title="Notes">

このページは、Lake-Search の Search で使用するプロジェクトレベルのデータベースを対象としています。ベクトルデータベースでホストされるデータベースについては、[Serving クラスターのデータベース](./database) を参照してください。データベースモデルの比較については、[データベースの説明](./database-concept) を参照してください。

</Admonition>

## 事前準備\{#before-you-begin}

以下を満たしていることを確認してください。

- **Project Admin** 権限を持っていること。ロールと権限の詳細については、[プラットフォームユーザーの管理](./manage-platform-users#project-users) を参照してください。

- プロジェクトエンドポイント（例：`https://{project-id}.{region}.api.zillizcloud.com`）を持っていること。

- プロジェクトへのアクセス権を持つ API キーを持っていること。

各プロジェクトには、Lake-Search の Search 用データベースを最大 100 個作成できます。

## サポートされる操作\{#supported-operations}

| 操作 | サポート |
| --- | --- |
| Create/drop データベース | はい |
| Create/drop コレクション | はい |
| Load/release コレクション | 不要 |
| Search/query | はい |
| インポート | はい |
| Insert/upsert/delete | いいえ |

Lake-Search データベース内のすべてのコレクション（マネージドコレクションおよび外部コレクションを含む）では、インデックスの削除はサポートされていません。

## データベースを作成する\{#create-database}

このデータベースは、プロジェクト内の Lake-Search クラスターで共有されるプロジェクトレベルのリソースです。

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

Zilliz Cloud コンソールでデータベースを表示するには、プロジェクトに移動し、**Lake-Search** をクリックしてから、**データベース** をクリックします。

## データベースを削除する\{#drop-database}

<Admonition type="danger" title="Danger">

データベースを削除すると、直ちに削除され、復元できません。この操作は元に戻せません。

</Admonition>

データベースを削除する前に、そのデータベース内のすべてのコレクションを先に削除してください。

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/drop" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{
    "dbName": "my_database"
  }'
```

Zilliz Cloud コンソールからデータベースを削除するには、プロジェクトに移動し、**Lake-Search** をクリックし、**データベース** をクリックして、対象のデータベースを削除します。

## 次のステップ\{#next-steps}

- [データベースの説明](./database-concept)

- [Serving クラスターのデータベース](./database)
