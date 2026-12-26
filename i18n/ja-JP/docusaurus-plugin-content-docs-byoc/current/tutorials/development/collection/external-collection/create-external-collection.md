---
title: "外部コレクションを作成する | BYOC"
slug: /create-external-collection
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "外部コレクションは、AWS S3 や Iceberg などの外部ストレージシステムまたはデータベーステーブルからデータを Milvus にコピーせずにアクセスする、Milvus のデータコレクションの一種です。データレイク上のクエリレイヤーとして機能しながら、Milvus のクエリインターフェースとの互換性を維持します。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-create-external-collection
sidebar_label: "外部コレクションを作成する"
sidebar_position: 1
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/collections/create-an-external-collection.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 外部コレクションを作成する

外部コレクションは、AWS S3 や Iceberg などの外部ストレージシステムまたはデータベーステーブルのデータを Zilliz Cloud にコピーせずにアクセスできる、Zilliz Cloud のデータコレクションの一種です。データレイク上のクエリレイヤーとして機能しながら、Zilliz Cloud のクエリインターフェースとの互換性を維持します。

<Admonition type="info" icon="📘" title="Notes">

この機能には Storage V3 が必要です。有効化の手順と互換性に関する考慮事項については、[Storage V3](https://milvus.io/docs/storage-v3.md) を参照してください。

</Admonition>

## 概要\{#overview}

一般的な AI データパイプラインでは、ユーザーが AWS S3 などのストレージシステムに Parquet やその他の形式でデータをすでに保存している場合があります。Zilliz Cloud でこの外部保存データを利用するには、通常、Extract-Transform-Load（ETL）パイプラインを使用して Zilliz Cloud 独自のストレージにインポートする必要があります。

このようにデータを Zilliz Cloud に持ち込むワークフローでは、同期が困難な重複データが作成され、データの整合性を確保するためのエンジニアリング保守負担が増加します。

![データをコンピューティングに移動するワークフロー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/7cc29fe0e24e7e4313f0f2e6b8d55154b90e5428eab22a3cab66921df045f361.png)

これらの問題を解決するため、Zilliz Cloud は外部コレクションを提供しています。これにより、データの同期や ETL パイプラインを気にすることなく、Zilliz Cloud から外部保存データにアクセスできます。

![コンピューティングをデータに移動するワークフロー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/8d7e054b57e9071441af433351aeb032e3932f76d58f8f242d9d8a32945224dd.png)

一度作成すると、外部コレクションはデータに直接アクセスでき、データを保存している同じ場所にそのまま保持できます。バックグラウンドでは、Zilliz Cloud がマニフェストファイルを作成して、Zilliz Cloud のメタデータと外部データファイルの行の間のマッピングを記録します。マニフェストファイルの準備ができたら、マネージドコレクションの場合と同様に、外部コレクションにインデックスを作成できます。

データが変更されたときに、1 秒未満で完了するリフレッシュを手動でトリガーするとメタデータが更新され、Zilliz Cloud を常に最新の状態に保つことができます。

## ステップ 1: スキーマを作成する\{#step-1-create-schema}

マネージドコレクションを作成する場合と同様に、外部コレクションを作成する前にスキーマも作成する必要があります。ただし、スキーマはマネージドコレクションのスキーマとは若干異なります。

### 事前準備\{#preparation}

- 十分な権限（クロスクラスターソースの場合はターゲットに対する read/write、およびソースに対する読み取り）を持つ **API キー**を取得していること。ユーザー名：パスワード形式のトークンは受け付けられません。

    詳細については、[API キー](./manage-api-keys) を参照してください。

- データファイルソース（parquet、iceberg-table、lance-table、vortex）では、オブジェクトストレージバケットを連携し、対象のデータファイルを含む外部ボリュームを作成していること。

    詳細については、[AWS](./integrate-with-aws-s3)、[GCP](./integrate-with-gcp)、[Azure](./integrate-with-azure-blob-storage) のドキュメントを参照してください。

    詳細については、[外部ボリューム](./external-volume) を参照してください。

- 別の Dedicated クラスターのコレクションの場合、ソースは、ターゲットと同じ**プロジェクトおよびリージョン**にある **Milvus v3.0.x と互換性のある Dedicated クラスター**上の通常のコレクション（別の外部コレクションではありません）であり、ターゲットは、クエリクラスターを備えたプロジェクトエンドポイント経由でアクセスされる Lake-Search の検索用データベースであること。

- クロスクラスターソース（`milvus://`）は、現在のリリースでは SDK および RESTful API を通じてのみ利用できます。コンソールはまだこのソースタイプをサポートしていません。クラウドプロバイダー：**AWS リージョンがサポートされています。**

### サポートされるデータソース\{#support-data-sources}

Zilliz Cloud は次のデータソースをサポートしており、選択した形式で対応する外部ソースを指定する必要があります。

- `parquet`

    対象の Parquet ファイルを含むフォルダーに `external_source` を設定します。

- `vortex`,

    バージョン 0.56 の Vortex 列指向ファイルを含むフォルダーに `external_source` を設定します。

- `lance-table`

    **_transactions**、**_versions**、**data** などのサブフォルダーを含むフォルダーパスに `external_source` を設定します。

- `iceberg-table`

    Iceberg テーブルの `metadata.json` ファイルに `external_source` を設定し、次の例のようにスナップショット ID を渡します。

    ```python
    external_spec={
        "format": "iceberg-table",
        "snapshot_id": "473984310232959286"
    }
    ```

- `milvus-table`

    `external_source` を `milvus://` URI に設定します。Zilliz Cloud では、`external_source` は `volume://<volume_name>/<path>` と `milvus://<instance_id>/<db_name>/<collection_name>` の 2 つのスキームを受け付けます。`milvus://` スキームは、同じプロジェクトおよびリージョンにある、Milvus v3.0.x と互換性のある別の Dedicated クラスター上のコレクションを指します。スキームは小文字で、3 つのセグメントはすべて必須（データベース名として `default` を含む）であり、末尾のスラッシュは 1 つまで許容されます。

    このソースでは、`external_spec` は省略可能です。これを省略するか、その `format` フィールドを省略した場合、形式はデフォルトで `milvus-table` になります。詳細については、[Serving クラスターのコレクションをデータソースとして使用する](./use-collection-from-a-dedicated-cluster-as-data-source) を参照してください。

### スキーマを設定する\{#set-up-schema}

対象のデータファイルを含む外部ボリュームを用意したら、コレクションの列を Parquet ファイル（`parquet`）、Lance テーブル（`lance-table`）、Iceberg テーブル（`iceberg-table`）、または 0.56.0 形式の Vortex ファイル（`vortex`）にマッピングするスキーマを作成します。

クロスクラスターソースの場合は、代わりに `external_source` を `milvus://` URI に設定します。このようなソースでは、`external_spec` パラメーターは省略可能です。これを省略するか、その `format` フィールドを省略した場合、形式はデフォルトで `milvus-table` になります。`snapshot_id` および `extfs` の設定は、`milvus://` ソースには適用されません。

<NextChannel action="include">

ソースコレクションに StructArray フィールドがある場合、ターゲットの外部コレクションは、ソースの Struct サブフィールドのサブセットを射影できます。これには、ソース行内の NULL の StructArray 値、空のサブフィールド配列、個々の Struct 要素内の null 値（要素で null を許容するサブフィールド）、および Struct 内のネストされた Array サブフィールドが含まれます。

</NextChannel>

<Admonition type="info" icon="📘" title="Notes">

外部ソースの末尾には、フォルダーであることを示すスラッシュ (/) を付ける必要があります。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
schema = MilvusClient.create_schema(
    external_source='volume://my_volume/path/to/a/folder/',
    external_spec='{"format": "parquet"}'
)
```

</TabItem>

<TabItem value='java'>

```java
JsonObject externalSpec = new JsonObject();
externalSpec.addProperty("format", "parquet");
CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .externalSource("volume://my_volume/path/to/a/folder/")
        .externalSpec(externalSpec)
        .build();
```

</TabItem>

<TabItem value='go'>

```go
schema := entity.NewSchema().
    WithName("product_embeddings").
    WithExternalSource("volume://my_volume/path/to/a/folder/").
    WithExternalSpec(`{"format": "parquet"}`)
```

</TabItem>

<TabItem value='rust'>

```rust
let schema = CollectionSchema::new()
    .enable_dynamic_field(false)
    .external_source("volume://my_volume/path/to/a/folder/")
    .external_spec(json!({"format": "parquet"}));
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::CollectionSchema schema;
schema.SetEnableDynamicField(false);
schema.SetExternalSource("volume://my_volume/path/to/a/folder/");
schema.SetExternalSpec(nlohmann::json{{"format", "parquet"}});
```

</TabItem>

<TabItem value='javascript'>

```javascript
const external_source = 'volume://my_volume/path/to/a/folder/';
const external_spec = '{"format": "parquet"}';
```

</TabItem>

<TabItem value='bash'>

```bash
export fields='[
    {
        "fieldName": "product_id",
        "dataType": "Int64",
        "isPrimary": true
    },
    {
        "fieldName": "embedding",
        "dataType": "FloatVector",
        "elementTypeParams": {
            "dim": "768"
        }
    },
    {
        "fieldName": "product_name",
        "dataType": "VarChar",
        "elementTypeParams": {
            "max_length": 512
        }
    }
]'
```

</TabItem>

</Tabs>

## ステップ 2: フィールドを追加する\{#step-2-add-fields}

スキーマの準備ができたら、次のようにフィールドを追加できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
schema.add_field(
    field_name="product_id",
    datatype=DataType.INT64,
    # highlight-next
    external_field="id" # field name in the external data file
)
schema.add_field(
    field_name="product_name",
    datatype=DataType.VARCHAR,
    max_length=512,
    # highlight-next
    external_field="name"
)
schema.add_field(
    field_name="embedding",
    datatype=DataType.FLOAT_VECTOR,
    dim=768,
    # highlight-next
    external_field="vector"
)
```

</TabItem>

<TabItem value='java'>

```java
schema.addField(AddFieldReq.builder()
        .fieldName("product_id")
        .dataType(DataType.Int64)
        .externalField("id")
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("product_name")
        .dataType(DataType.VarChar)
        .maxLength(512)
        .externalField("name")
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("embedding")
        .dataType(DataType.FloatVector)
        .dimension(768)
        .externalField("vector")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
schema = schema.
    WithField(
        entity.NewField().
            WithName("product_id").
            WithDataType(entity.FieldTypeInt64).
            WithExternalField("id"),
    ).
    WithField(
        entity.NewField().
            WithName("product_name").
            WithDataType(entity.FieldTypeVarChar).
            WithMaxLength(512).
            WithExternalField("name"),
    ).
    WithField(
        entity.NewField().
            WithName("embedding").
            WithDataType(entity.FieldTypeFloatVector).
            WithDim(768).
            WithExternalField("vector"),
    )
```

</TabItem>

<TabItem value='rust'>

```rust
let schema = schema
    .add_field(
        FieldSchema::new()
            .name("product_id")
            .data_type(DataType::Int64)
            .external_field("id"),
    )
    .add_field(
        FieldSchema::new()
            .name("product_name")
            .data_type(DataType::VarChar)
            .max_length(512)
            .external_field("name"),
    )
    .add_field(
        FieldSchema::new()
            .name("embedding")
            .data_type(DataType::FloatVector)
            .dimension(768)
            .external_field("vector"),
    );
```

</TabItem>

<TabItem value='c++'>

```cpp
schema.AddField(milvus::FieldSchema("product_id", milvus::DataType::INT64, "").WithExternalField("id"));
schema.AddField(milvus::FieldSchema("product_name", milvus::DataType::VARCHAR, "").WithMaxLength(512).WithExternalField("name"));
schema.AddField(milvus::FieldSchema("embedding", milvus::DataType::FLOAT_VECTOR, "").WithDimension(768).WithExternalField("vector"));
```

</TabItem>

<TabItem value='javascript'>

```javascript
const schema = [
    { name: 'product_id', data_type: 'Int64', external_field: 'id' },
    { name: 'product_name', data_type: 'VarChar', max_length: 512, external_field: 'name' },
    { name: 'embedding', data_type: 'FloatVector', dim: 768, external_field: 'vector' },
];
```

</TabItem>

<TabItem value='bash'>

```bash
export schema="{
    \"externalSource\": \"volume://my_volume/path/to/a/folder\",
    \"externalSpec\": \"{\\\"format\\\": \\\"parquet\\\"}\",
    \"fields\": $fields
}"
```

</TabItem>

</Tabs>

<Admonition type="info" icon="📘" title="Notes">

- トップレベルのフィールドに加えて、外部コレクションには、外部データソースの Struct 列または Struct のリスト列から要素を読み取る StructArray フィールドを含めることができます。詳細については、[外部コレクションで StructArray フィールドを使用する](./create-struct-array#use-a-structarray-field-in-an-external-collection) を参照してください。
- 動的フィールドは、`milvus-table` 形式を使用する外部コレクションでのみ使用できます。この形式では、非表示の `$meta` 列がソーススナップショットによって提供されます。他の形式の外部コレクションで動的フィールドを有効にすると失敗します。詳細については、[動的フィールドを有効にする](./enable-dynamic-field) を参照してください。

</Admonition>

<NextChannel action="include">

### 事前計算済みのスパースベクトルをマッピングする\{#map-precomputed-sparse-vectors}

外部コレクションは、値がソースデータ内で事前計算されているスパースベクトルフィールドを公開できます。フィールドを `SPARSE_FLOAT_VECTOR` として宣言し、他のフィールドの場合と同様に、`external_field` でソース列にマッピングします。

```python
schema.add_field(
    field_name="sparse_vec",
    datatype=DataType.SPARSE_FLOAT_VECTOR,
    external_field="sparse_vec" # column name in the external data file
)
```

ソースファイル形式がサポートしている場合は、ソース列に次のいずれかの表現形式でスパースベクトルを格納できます：

| 表現形式 | 説明 |
| --- | --- |
| Arrow `map<index, weight>` | 整数のインデックスと浮動小数点数の重みを持つ Arrow Map 列です。 |
| Arrow `struct<indices: list<I>, values: list<V>>` | インデックスと重みの並列リストを持つ Struct 列です。子リストには `list` または `large_list` を使用できます。 |
| バイナリ | 連続する `(uint32, float32)` のインデックスと重みのペアをエンコードした生のバイト列です。別途 `dim` は必要ありません。 |

インデックス（`I`）の型には `int32`、`uint32`、`int64`、または `uint64` を使用でき、重み（`V`）の型には `float32` または `float64` を使用できます。

外部データを読み取ると、ソースファイルを変更せずに、行はインデックスが昇順になるように正規化されます。次のソース行は拒否されます：

- 重複するインデックスを含む行。
- `[0, UINT32_MAX)` の範囲外のインデックスを含む行。
- 負または非有限の重み、あるいは float32 に収まらない重みを含む行。
- 完全な `(uint32, float32)` ペアを含まないバイナリ行。

null の扱いは、行全体については許容的ですが、行内では厳格です：null 許容フィールドは null 行を受け入れ、空の行は空のスパースベクトルのままで、2 つの子リストが両方とも null である null 以外の Struct も空のベクトルを表します。ただし、子リストの 1 つだけが null である Struct、またはリスト内のインデックスもしくは重みが null である Struct は拒否されます。

<Admonition type="info" icon="📘" title="Notes">

- 作成済みの外部コレクションにスパースベクトルフィールドを追加する場合は、他のフィールドと同じスキーマ進化ルールに従います。`external_field` でマッピングし、コレクションをリフレッシュします。進化の制限については、[外部コレクションのスキーマを変更する](./alter-external-collection-schema) を参照してください。

</Admonition>

</NextChannel>

## ステップ 3: コレクションを作成する\{#step-3-create-a-collection}

スキーマにすべてのフィールドを追加したら、外部コレクションを作成できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType
import time

# connect the database
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.use_database(
    db_name="my_database"
)
# create the collection
client.create_collection(
    collection_name="test_collection",
    schema=schema
)
```

</TabItem>

<TabItem value='java'>

```java
import com.google.gson.JsonObject;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.*;
import io.milvus.v2.service.utility.request.GetRefreshExternalCollectionProgressReq;
import io.milvus.v2.service.utility.request.RefreshExternalCollectionReq;
import io.milvus.v2.service.utility.response.GetRefreshExternalCollectionProgressResp;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionJobInfo;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionResp;
import java.util.concurrent.TimeUnit;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);
client.useDatabase("my_database");
CreateCollectionReq createReq = CreateCollectionReq.builder()
        .collectionName("test_collection")
        .collectionSchema(schema)
        .build();
client.createCollection(createReq);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "github.com/milvus-io/milvus/client/v3/entity"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
    "context"
    "fmt"
    "github.com/milvus-io/milvus/client/v3/index"
    "time"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()
milvusAddr := "YOUR_CLUSTER_ENDPOINT"
token := "YOUR_CLUSTER_TOKEN"
client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: milvusAddr,
    APIKey: token,
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
err = client.UseDatabase(ctx, milvusclient.NewUseDatabaseOption("my_database"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("test_collection", schema))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let client = ClientV2::new(
    &ConnectConfig::new()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN"),
)
.await?;

client.use_database("my_database").await?;

client
    .create_collection(
        CreateCollectionRequest::builder()
            .collection_name("test_collection")
            .schema(schema)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <thread>
#include <chrono>

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"));
status = client->UseDatabase("my_database");
status = client->CreateCollection(milvus::CreateCollectionRequest()
    .WithCollectionName("test_collection")
    .WithCollectionSchema(std::make_shared<milvus::CollectionSchema>(schema)));
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({
    address: "YOUR_CLUSTER_ENDPOINT",
    token: "YOUR_CLUSTER_TOKEN",
});

await client.useDatabase({ db_name: "my_database" });

await client.createCollection({
    collection_name: "test_collection",
    schema,
    external_source,
    external_spec,
});
```

</TabItem>

<TabItem value='bash'>

```bash
export PROJECT_ENDPOINT='YOUR_CLUSTER_ENDPOINT'
export TOKEN='YOUR_CLUSTER_TOKEN'

curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"dbName\": \"my_database\",
    \"collectionName\": \"test_collection\",
    \"schema\": $schema
}"
```

</TabItem>

</Tabs>

## ステップ 4: インデックスを作成する\{#step-4-create-indexes}

マネージドコレクションの場合と同様に、外部コレクションのフィールドにインデックスを作成できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
index_params = client.prepare_index_params()
# Add indexes
index_params.add_index(
    field_name="embedding",
    index_type="AUTOINDEX",
    metric_type="COSINE"
)
index_params.add_index(
    field_name="product_name",
    index_type="AUTOINDEX"
)
client.create_index(
    db_name="my_database",
    collection_name="test_collection",
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
IndexParam indexParamForIdField = IndexParam.builder()
        .fieldName("product_name")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .build();
IndexParam indexParamForVectorField = IndexParam.builder()
        .fieldName("embedding")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build();
List<IndexParam> indexParams = new ArrayList<>();
indexParams.add(indexParamForIdField);
indexParams.add(indexParamForVectorField);
CreateIndexReq createIndexReq = CreateIndexReq.builder()
        .databaseName("my_database")
        .collectionName("test_collection")
        .indexParams(indexParams)
        .build();
client.createIndex(createIndexReq);
```

</TabItem>

<TabItem value='go'>

```go
collectionName := "test_collection"

indexTask, err := client.CreateIndex(ctx,
    milvusclient.NewCreateIndexOption(collectionName, "embedding", index.NewAutoIndex(entity.COSINE)))
if err != nil {
    fmt.Println(err.Error())
    // handle err
}
err = indexTask.Await(ctx)
if err != nil {
    fmt.Println(err.Error())
    // handle err
}

_, err = client.CreateIndex(ctx,
    milvusclient.NewCreateIndexOption(collectionName, "product_name", index.NewAutoIndex(entity.L2)))
if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .create_index(
        CreateIndexRequest::builder()
            .collection_name("test_collection")
            .index_param(
                IndexParam::new()
                    .field_name("embedding")
                    .index_type(IndexType::AutoIndex)
                    .metric_type(MetricType::Cosine),
            )
            .index_param(
                IndexParam::new()
                    .field_name("product_name")
                    .index_type(IndexType::AutoIndex),
            )
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::CreateIndexRequest indexRequest;
indexRequest.WithDatabaseName("my_database");
indexRequest.WithCollectionName("test_collection");
indexRequest.AddIndex(milvus::IndexDesc("embedding", "", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE));
indexRequest.AddIndex(milvus::IndexDesc("product_name", "", milvus::IndexType::AUTOINDEX));
status = client->CreateIndex(indexRequest);
```

</TabItem>

<TabItem value='javascript'>

```javascript
client.createIndex({
    db_name: "my_database",
    collection_name: "test_collection",
    field_name: "product_name",
    index_type: "AUTOINDEX"
})
client.createIndex({
    db_name: "my_database",
    collection_name: "test_collection",
    field_name: "embedding",
    index_type: "AUTOINDEX",
    metric_type: "COSINE"
})
```

</TabItem>

<TabItem value='bash'>

```bash
export indexParams='[
        {
            "fieldName": "embedding",
            "metricType": "COSINE",
            "indexName": "embedding",
            "indexType": "AUTOINDEX"
        },
        {
            "fieldName": "product_name",
            "indexName": "product_name",
            "indexType": "AUTOINDEX"
        }
    ]'

curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/indexes/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"dbName\": \"my_database\",
    \"collectionName\": \"test_collection\",
    \"indexParams\": $indexParams
}"
```

</TabItem>

</Tabs>

## ステップ 5: データをリフレッシュする\{#step-5-refresh-data}

コレクションの準備ができたら、リフレッシュしてデータのメタデータとインデックスを作成します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
job_id = client.refresh_external_collection(
    db_name="my_database",
    collection_name="test_collection"
)
while True:
    progress = client.get_refresh_external_collection_progress(job_id=job_id)
    print(f"  {progress.state}: {progress.progress}%")
    if progress.state == "RefreshCompleted":
        elapsed = progress.end_time - progress.start_time
        print(f"  Completed in {elapsed}ms")
        break
    elif progress.state == "RefreshFailed":
        print(f"  Failed: {progress.reason}")
        break
    time.sleep(2)
```

</TabItem>

<TabItem value='java'>

```java
RefreshExternalCollectionResp refreshResp = client.refreshExternalCollection(
        RefreshExternalCollectionReq.builder()
                .databaseName("my_database")
                .collectionName("test_collection")
                .build());

long jobId = refreshResp.getJobId();

while (true) {
    GetRefreshExternalCollectionProgressResp resp = client.getRefreshExternalCollectionProgress(
            GetRefreshExternalCollectionProgressReq.builder()
                    .jobId(jobId)
                    .build());
    RefreshExternalCollectionJobInfo jobInfo = resp.getJobInfo();
    if ("RefreshCompleted".equals(jobInfo.getState())) {
        long elapsed = jobInfo.getEndTime() - jobInfo.getStartTime();
        System.out.printf("  Refresh completed in %dms%n", elapsed);
        break;
    } else if ("RefreshFailed".equals(jobInfo.getState())) {
        System.out.printf("  Refresh failed: %s%n", jobInfo.getReason());
    }
    TimeUnit.SECONDS.sleep(2);
}
```

</TabItem>

<TabItem value='go'>

```go
refreshResult, err := client.RefreshExternalCollection(ctx,
    milvusclient.NewRefreshExternalCollectionOption("test_collection"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
jobID := refreshResult.JobID
for {
    progress, err := client.GetRefreshExternalCollectionProgress(ctx,
        milvusclient.NewGetRefreshExternalCollectionProgressOption(jobID))
    if err != nil {
        fmt.Println(err.Error())
        // handle error
    }
    fmt.Printf("State: %s\n", progress.State)
    if progress.State == entity.RefreshStateCompleted {
        fmt.Println("Refresh completed!")
        break
    }
    if progress.State == entity.RefreshStateFailed {
        fmt.Printf("Refresh failed: %s\n", progress.Reason)
        break
    }
    time.Sleep(2 * time.Second)
}
```

</TabItem>

<TabItem value='rust'>

```rust
let refresh = client
    .refresh_external_collection(
        RefreshExternalCollectionRequest::builder()
            .database_name("my_database")
            .collection_name("test_collection")
            .build()?,
    )
    .await?;
loop {
    let progress = client
        .get_refresh_external_collection_progress(
            GetRefreshExternalCollectionProgressRequest::builder()
                .job_id(refresh.job_id())
                .build()?,
        )
        .await?;
    let job_info = progress.job_info();
    println!("  {}: {}%", job_info.get_state().as_str(), job_info.get_progress());
    match job_info.get_state() {
        RefreshExternalCollectionStateCode::Completed => {
            println!("  Completed in {}ms", job_info.get_end_time() - job_info.get_start_time());
            break;
        }
        RefreshExternalCollectionStateCode::Failed => {
            println!("  Failed: {}", job_info.get_reason());
            break;
        }
        _ => tokio::time::sleep(std::time::Duration::from_secs(2)).await,
    }
}
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::RefreshExternalCollectionRequest refreshRequest;
refreshRequest.WithDatabaseName("my_database");
refreshRequest.WithCollectionName("test_collection");
milvus::RefreshExternalCollectionResponse refreshResponse;
status = client->RefreshExternalCollection(refreshRequest, refreshResponse);
while (true) {
    milvus::GetRefreshExternalCollectionProgressRequest progressRequest;
    progressRequest.WithJobID(refreshResponse.JobID());
    milvus::GetRefreshExternalCollectionProgressResponse progressResponse;
    status = client->GetRefreshExternalCollectionProgress(progressRequest, progressResponse);
    const auto& jobInfo = progressResponse.JobInfo();
    std::cout << "  progress: " << jobInfo.Progress() << "%" << std::endl;
    if (jobInfo.State() == milvus::RefreshExternalCollectionStateCode::COMPLETED) {
        std::cout << "  Completed in " << (jobInfo.EndTime() - jobInfo.StartTime()) << "ms" << std::endl;
        break;
    } else if (jobInfo.State() == milvus::RefreshExternalCollectionStateCode::FAILED) {
        std::cout << "  Failed: " << jobInfo.Reason() << std::endl;
        break;
    }
    std::this_thread::sleep_for(std::chrono::seconds(2));
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const job = await client.refreshExternalCollection({
    db_name: "my_database",
    collection_name: "test_collection",
});
while (true) {
    const progress = await client.getRefreshExternalCollectionProgress({ job_id: job.job_id });
    console.log(`${progress.job_info.state}: ${progress.job_info.progress}%`);
    if (progress.job_info.state === "RefreshCompleted" || progress.job_info.state === "RefreshFailed") break;
    await new Promise((resolve) => setTimeout(resolve, 2000));
}
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/jobs/external_collection/refresh" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"dbName\": \"my_database\",
    \"collectionName\": \"test_collection\",
    \"externalSource\": \"volume://my_volume/path/to/a/folder\",
    \"externalSpec\": \"{\\\"format\\\": \\\"parquet\\\"}\"
}"
```

</TabItem>

</Tabs>

リフレッシュ操作は非同期であるため、進行状況を監視する反復処理を設定する必要があります。

<Admonition type="info" icon="📘" title="Notes">

- リフレッシュ操作はデータファイルのメタデータをスキャンし、それに応じてマニフェストファイルを生成します。通常、150-250 ms かかります。

- マニフェストファイルは、Zilliz Cloud のメタデータと外部ファイルの行の間のマッピングを記録します。

- ソースデータに更新がある場合は、Zilliz Cloud を最新の状態に保つため、リフレッシュを再度手動で呼び出す必要があります。

- すべてのアクティブなメタデータを削除する必要があり、挿入がまったくないリフレッシュは拒否されます。

</Admonition>

## トラブルシューティング\{#troubleshooting}

次の表は、ソースが別の Dedicated クラスター（`milvus://`）上のコレクションである外部コレクションを作成またはリフレッシュするときに発生する可能性があるエラーと、その解決方法を示しています。

| シナリオ | エラーメッセージ | 解決方法 |
| --- | --- | --- |
| URI の形式が不正、またはセグメントが不足している | `invalid external_source: external_source must be milvus://<instance_id>/<db_name>/<collection_name>` | URI に 3 つのセグメントがすべて含まれるように修正します。 |
| ソースインスタンスが存在しない、または読み取り権限がない | `Source cluster <id> does not exist or you do not have permission to read it.` | インスタンス ID と API キーの権限を確認します。 |
| ソースコレクションが存在しない | `Source collection <name> on cluster <id> is unavailable: ... collection not found ...` | データベース名とコレクション名を確認します。 |
| 形式の競合 | `external_spec.format must be "milvus-table" (or omitted) for a milvus:// source, got "parquet"` | `external_spec` を省略するか、その `format` を `milvus-table` に設定します。 |
| リフレッシュの同時実行 | `Refresh job <id> is already in progress for collection <name>; wait for it to complete before refreshing again.` | 現在のリフレッシュジョブが完了するまで待ちます。 |

## フォローアップ\{#follow-ups}

外部コレクションをリフレッシュしたら、マネージドコレクションの場合と同様に、外部コレクションで類似検索とクエリを実行できます。ただし、Lake-Search 用データベース内のコレクションは、検索とクエリのために Lake-Search にアタッチする必要があります。詳細は、[Lake-Search クラスターを作成する](./create-lake-search-cluster) とその関連ページを参照してください。

検索、クエリ、取得、ハイブリッド検索などの DQL 操作を実行する前に、Lake-Search のコンピューティングリソースをアタッチするためのセッションを作成する必要があります。詳細は、[Lake-Search DQL 操作](./dql-sessions-external-collection) を参照してください。
