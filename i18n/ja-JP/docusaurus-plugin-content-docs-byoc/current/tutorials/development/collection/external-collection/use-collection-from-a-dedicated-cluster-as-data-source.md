---
title: "Dedicated クラスターのコレクションをデータソースとして使用する | BYOC"
slug: /use-collection-from-a-dedicated-cluster-as-data-source
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "別の Zilliz Cloud Dedicated クラスター上のコレクションを、外部コレクションのデータソースとして使用できます。 | BYOC"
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

Zilliz Cloud では、`external_source` は `volume://<volume_name>/<path>` と `milvus://<instance_id>/<db_name>/<collection_name>` の 2 つのスキームを受け入れます。`milvus://` スキームは、同じプロジェクトおよびリージョン内にある、Milvus v3.0.x と互換性のある別の Dedicated クラスター上のコレクションを指します。スキームは小文字である必要があり、3 つのセグメントはすべて必須です（データベース名としての `default` を含む）。末尾のスラッシュは 1 つまで許容されます。

## 事前準備\{#before-you-start}

- 十分な権限を持つ **API キー**を取得していること（クラスター間ソースの場合は、ターゲットでの read/write 権限とソースでの読み取り権限）。ユーザー名:パスワード形式のトークンは使用できません。

- 別の Dedicated クラスターのコレクションの場合、ソースは、ターゲットと**同じプロジェクトおよびリージョン**内にある **Milvus v3.0.x と互換性のある Dedicated クラスター**上の通常のコレクション（別の外部コレクションではない）であり、ターゲットは、クエリークラスターを指定してプロジェクトエンドポイント経由でアクセスする Lake-Search の Search 用データベースです。

- クラスター間ソース（`milvus://`）は、現在のリリースでは SDK および RESTful API でのみ利用できます。コンソールはこのソースタイプをサポートしていません。`milvus://` スキームがサポートされるのは **AWS リージョンのみ**であることに注意してください。

## コレクションを作成する\{#create-the-collection}

`external_source` にソースコレクションの `milvus://` URI を設定してスキーマを作成します。各フィールドについて、`external_field` にソースコレクション内の対応するフィールド名を設定します。この例では、ソースのフィールド名をそのまま使用しています。`milvus://` ソースの形式はデフォルトで `milvus-table` になるため、`external_spec` は省略できます。

<Admonition type="info" title="Notes">

Python では、API キーと `option={"cluster_id": "<query cluster id>"}` を使用してプロジェクトエンドポイントに接続します。ここで、`<query cluster id>` は、ターゲットデータベースのコンピュートを提供する Lake-Search の ID です。プロジェクトエンドポイントの詳細については、[Search in Lake-Search への接続](./connect-for-lake-search) を参照してください。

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

ソースコレクションに StructArray フィールドがある場合、ターゲットの外部コレクションは、ソースの Struct サブフィールドのサブセットを射影できます。これには、ソース行内の NULL の StructArray 値、空のサブフィールド配列、個々の Struct 要素内の null 値（要素単位で null を許容するサブフィールド）、および Struct 内にネストされた Array サブフィールドが含まれます。

</NextChannel>

## describe で確認する\{#verify-with-describe}

コレクションを作成した後、describe を実行して、ソースコレクションにバインドされていることを確認します。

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

リフレッシュを実行すると、外部コレクションがリクエストで渡された `external_source` に再バインドされ、最新データが同期されます。`external_source` を省略すると永続化されたソースが再利用され、リフレッシュ時にはそのソースから最新データが引き続き同期されます。

リフレッシュジョブは、`RefreshInProgress` から `RefreshCompleted` または `RefreshFailed` に遷移します。リフレッシュの進行中に 2 つ目のリフレッシュを送信すると、拒否されます。リフレッシュはインデックスの構築が完了するまで待機するため、その所要時間はデータサイズに応じて長くなります。大規模なコレクションでは、数秒から数時間かかる場合があります。

リフレッシュリクエストを送信して進行状況を追跡する方法については、外部コレクションを作成する手順の [ステップ 5: データをリフレッシュする](./create-external-collection#step-5-refresh-data) を参照してください。

## トラブルシューティング\{#troubleshooting}

次の表に、発生する可能性があるエラーとその解決方法を示します。

| シナリオ | エラーメッセージ | 解決方法 |
| --- | --- | --- |
| URI の形式が不正またはセグメントが不足 | `invalid external_source: external_source must be milvus://<instance_id>/<db_name>/<collection_name>` | URI を 3 セグメントの形式に修正します。 |
| ソースインスタンスが存在しないか、読み取りできません | `Source cluster <id> does not exist or you do not have permission to read it.` | インスタンス ID と API キーの権限を確認します。 |
| ソースコレクションが存在しません | `Source collection <name> on cluster <id> is unavailable: ... collection not found ...` | データベース名とコレクション名を確認します。 |
| 形式の競合 | `external_spec.format must be "milvus-table" (or omitted) for a milvus:// source, got "parquet"` | `external_spec` を省略するか、その形式を `milvus-table` に設定します。 |
| 同時リフレッシュ | `Refresh job <id> is already in progress for collection <name>; wait for it to complete before refreshing again.` | 現在のリフレッシュジョブが完了するまで待機します。 |
