---
title: "Dedicated クラスターのコレクションをデータソースとして使用する | Cloud"
slug: /use-collection-from-a-dedicated-cluster-as-data-source
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "別の Zilliz Cloud Dedicated クラスター上のコレクションを、外部コレクションのデータソースとして使用できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-use-collection-from-a-dedicated-cluster-as-data-source
sidebar_label: "ソースとしてのコレクション"
sidebar_position: 59
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/use-collection-from-a-dedicated-cluster-as-data-source/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Dedicated クラスターのコレクションをデータソースとして使用する

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は Enterprise（SaaS）でのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は AWS で利用できます。Google Cloud および Microsoft Azure では利用できません。

</FeatureNote>

別の Zilliz Cloud Dedicated クラスター上のコレクションを、外部コレクションのデータソースとして使用できます。

Zilliz Cloud では、`external_source` は `volume://<volume_name>/<path>` と `milvus://<instance_id>/<db_name>/<collection_name>` の2つのスキームを受け付けます。`milvus://` スキームは、同じプロジェクトおよびリージョン内にある、Milvus v3.0.x と互換性のある別の Dedicated クラスター上のコレクションを指します。スキームは小文字である必要があり、3つのセグメントはすべて必須です（データベース名として `default` を含む）。また、末尾のスラッシュは1つまで許容されます。

## 事前準備\{#before-you-start}

- 十分な権限（ターゲットでの read/write、およびクロスクラスターソースの場合はソースでの読み取り）を持つ **API キー**を取得しており、ユーザー名:パスワード形式のトークンが受け付けられないこと。

- 別の Dedicated クラスターのコレクションを使用する場合、ソースは、ターゲットと同じプロジェクトおよびリージョン内にある **Milvus v3.0.x と互換性のある Dedicated クラスター**上の通常のコレクション（別の外部コレクションではない）であり、ターゲットは、クエリクラスターを指定してプロジェクトエンドポイント経由でアクセスする Search in Lake-Search 用のデータベースであること。

- クロスクラスターソース（`milvus://`）は、現在のリリースでは SDK と RESTful API を通じてのみ利用でき、コンソールはこのソースタイプをサポートしていないこと。また、`milvus://` スキームが **AWS リージョン** でのみサポートされていることに注意すること。

## コレクションを作成する\{#create-the-collection}

`external_source` をソースコレクションの `milvus://` URI に設定してスキーマを作成します。各フィールドについて、`external_field` をソースコレクション内の対応するフィールドの名前に設定します。この例ではソースのフィールド名を維持しています。`milvus://` ソースの形式はデフォルトで `milvus-table` になるため、`external_spec` は省略できます。

<Admonition type="info" title="Notes">

Python では、API キーと `option={"cluster_id": "<query cluster id>"}` を指定してプロジェクトエンドポイントに接続します。ここで、`<query cluster id>` は、ターゲットデータベースにコンピューティングを提供する Lake-Search の ID です。プロジェクトエンドポイントの詳細については、[Search in Lake-Search への接続](./connect-for-lake-search) を参照してください。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType

# Connect to the project endpoint with an API key and the query cluster ID
client = MilvusClient(
    uri="https://{project-id}.{region}.api.zillizcloud.com",
    token="YOUR_API_KEY",
    db_name="my_database",
    option={"cluster_id": "<query cluster id>"},
)

# Point the schema to the source collection; external_spec is omitted
schema = MilvusClient.create_schema(
    external_source="milvus://in01-xxxxxxxxxxxxxxx/default/products",
)

# Map each field to the field with the same name in the source collection
schema.add_field(
    field_name="product_id",
    datatype=DataType.INT64,
    external_field="product_id",
)
schema.add_field(
    field_name="product_name",
    datatype=DataType.VARCHAR,
    max_length=512,
    external_field="product_name",
)
schema.add_field(
    field_name="embedding",
    datatype=DataType.FLOAT_VECTOR,
    dim=768,
    external_field="embedding",
)

client.create_collection(
    collection_name="products_external",
    schema=schema,
)
```

</TabItem>

<TabItem value='bash'>

```bash
export PROJECT_ENDPOINT="https://{project-id}.{region}.api.zillizcloud.com"
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "dbName": "my_database",
    "collectionName": "products_external",
    "schema": {
        "externalSource": "milvus://in01-xxxxxxxxxxxxxxx/default/products",
        "fields": [
            {
                "fieldName": "product_id",
                "dataType": "Int64",
                "externalField": "product_id"
            },
            {
                "fieldName": "product_name",
                "dataType": "VarChar",
                "elementTypeParams": {
                    "max_length": "512"
                },
                "externalField": "product_name"
            },
            {
                "fieldName": "embedding",
                "dataType": "FloatVector",
                "elementTypeParams": {
                    "dim": "768"
                },
                "externalField": "embedding"
            }
        ]
    }
}'
```

</TabItem>
</Tabs>

<NextChannel action="include">

ソースコレクションに StructArray フィールドがある場合、ターゲットの外部コレクションは、ソースの Struct サブフィールドのサブセットを射影できます。これは、ソース行の NULL の StructArray 値、空のサブフィールド配列、個々の Struct 要素内の null 値（要素で null を許容するサブフィールド）、および Struct 内のネストされた Array サブフィールドを対象とします。

</NextChannel>

## describe で確認する\{#verify-with-describe}

コレクションを作成したら、describe を実行して、ソースコレクションにバインドされていることを確認します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
res = client.describe_collection(
    collection_name="products_external",
)

print(res)
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/collections/describe" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "dbName": "my_database",
    "collectionName": "products_external"
}'
```

</TabItem>
</Tabs>

`describe_collection` は、渡したとおりの `external_source` URI を返します。`external_spec` には、`format`（`milvus-table`）とソースバインディング（ソースインスタンス、データベース、コレクション）が含まれます。フィールド ID はソースコレクションから保持されます（`preserve_field_ids=true`）。認証情報は返されません。

## データをリフレッシュする\{#refresh-data}

リフレッシュでは、外部コレクションをリクエストで渡された `external_source` に再バインドし、最新のデータを同期します。`external_source` を省略すると、永続化されたソースが再利用され、リフレッシュはそのソースから引き続き最新のデータを同期します。

リフレッシュジョブは、`RefreshInProgress` から `RefreshCompleted` または `RefreshFailed` に遷移します。リフレッシュの実行中に別のリフレッシュを送信すると拒否されます。リフレッシュはインデックスの構築が完了するまで待機するため、その所要時間はデータサイズに応じて変化し、大規模なコレクションでは数秒から数時間になります。

リフレッシュリクエストを送信して進行状況を追跡する方法については、「外部コレクションを作成する」の [ステップ 5: データをリフレッシュする](./create-external-collection#step-5-refresh-data) を参照してください。

## トラブルシューティング\{#troubleshooting}

次の表に、発生する可能性のあるエラーとその解決方法を示します。

| シナリオ | エラーメッセージ | 解決方法 |
| --- | --- | --- |
| URI の形式が不正、またはセグメントが不足している | `invalid external_source: external_source must be milvus://<instance_id>/<db_name>/<collection_name>` | URI を 3 セグメント形式に修正します。 |
| ソースインスタンスが存在しない、または読み取りできない | `Source cluster <id> does not exist or you do not have permission to read it.` | インスタンス ID と API キーの権限を確認します。 |
| ソースコレクションが存在しない | `Source collection <name> on cluster <id> is unavailable: ... collection not found ...` | データベース名とコレクション名を確認します。 |
| 形式の競合 | `external_spec.format must be "milvus-table" (or omitted) for a milvus:// source, got "parquet"` | `external_spec` を省略するか、その形式を `milvus-table` に設定します。 |
| 同時リフレッシュ | `Refresh job <id> is already in progress for collection <name>; wait for it to complete before refreshing again.` | 現在のリフレッシュジョブが完了するまで待機します。 |
