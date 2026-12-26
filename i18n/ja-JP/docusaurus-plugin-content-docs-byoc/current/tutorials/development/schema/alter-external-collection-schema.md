---
title: "外部コレクションのスキーマを変更する | BYOC"
slug: /alter-external-collection-schema
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存の外部コレクションで外部データソースの追加フィールドを公開する方法について説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-alter-external-collection-schema
sidebar_label: "スキーマを変更する（外部コレクション）"
sidebar_position: 19
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/schema/alter-external-collection-schema.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 外部コレクションのスキーマを変更する

外部データソースは、外部コレクションを作成した後で変化することがよくあります。たとえば、すでに埋め込みを格納しているレイクハウステーブルに、後から、クエリ結果で返したりフィルターで使用したりする score、category、timestamp などの新しいスカラーフィールドが含まれることがあります。

<NextChannel action="exclude">

外部コレクションを再作成したり、ソースデータを Zilliz Cloud にコピーしたりする代わりに、外部データソース内の既存のフィールドにマッピングする Zilliz Cloud フィールドを追加します。フィールドを追加した後は、外部コレクションをリフレッシュして、新しいフィールドをクエリと検索で使用できるようにします。

</NextChannel>

<NextChannel action="include">

外部コレクションを再作成したり、ソースデータを Zilliz Cloud にコピーしたりする代わりに、外部データソース内の既存のフィールドにマッピングする Zilliz Cloud フィールドを追加します。フィールドを追加した後は、外部コレクションをリフレッシュして、新しいフィールドをクエリと検索で使用できるようにします。既存の StructArray フィールドにサブフィールドを追加して、ソースデータが提供する子列を公開することもできます。

</NextChannel>

## 制限事項\{#limits}

<NextChannel action="exclude">

- 外部コレクションは現在、作成後のフィールド追加をサポートしています。フィールドの削除、フィールドの名前変更、フィールドデータ型の変更、ベクトル次元の変更、`external_field` の再マッピングなど、その他のスキーマ変更はサポートされていません。
- 追加できるのは、外部データソースにすでに存在するフィールドだけです。この操作は、既存の外部フィールドを Zilliz Cloud フィールドにマッピングします。外部データソースに新しいフィールドを作成したり、ソースデータをバックフィルしたりはしません。
- 既存の外部コレクションへの `SPARSE_FLOAT_VECTOR` フィールドの追加はサポートされていません。
- 既存の外部コレクションへの StructArray フィールドの追加はサポートされていません。外部コレクションで StructArray フィールドが必要な場合は、コレクションの作成時にコレクションスキーマで定義してください。

</NextChannel>

<NextChannel action="include">

- 外部コレクションは現在、作成後のフィールド追加をサポートしています。フィールドの削除、フィールドの名前変更、フィールドデータ型の変更、ベクトル次元の変更、`external_field` の再マッピングなど、その他のスキーマ変更はサポートされていません。
- 追加できるのは、外部データソースの列に基づくフィールドだけです。この操作は、既存の外部フィールドを Zilliz Cloud フィールドにマッピングします。外部データソースに新しいフィールドを作成したり、ソースデータをバックフィルしたりはしません。ソースデータがその列を提供する前にフィールドを宣言できます。追加した StructArray サブフィールドの場合、リフレッシュはマッピングを公開する前に、すべてのソースファイルで互換性のある子列を検証し、見つからない場合は失敗します。追加したトップレベルフィールドの場合、リフレッシュが検証するのは最初のソースファイルだけです。リフレッシュによって、追加したフィールドのデータが最初のソースファイルにだけ含まれる新しいセグメントが作成される可能性があるため、リフレッシュする前に、すべてのソースファイルに互換性のあるトップレベル列が含まれていることを確認してください。
- 既存の外部コレクションには、事前計算済みのスパースベクトルフィールドを追加できます。そのフィールドを NULL 許容として宣言し、`external_field` でソース列にマッピングしてから、コレクションをリフレッシュします。コレクションの作成後に BM25 関数とその出力フィールドを追加することはできませんが、外部コレクションの作成時には BM25 関数とそのスパース出力フィールドを定義できます（たとえば Parquet 形式）。
- 既存の外部コレクションへの StructArray フィールド全体の追加は、Milvus v3.0.x と互換性のあるクラスター上で、`milvus-table` 形式を使用するコレクションでのみサポートされています。フィールドはソーススナップショットにまだ存在している必要はありません。ソースデータより先に宣言でき、リフレッシュ時にそのフィールドがソース列にバインドされ、ソースファイルが検証されます。その他の形式の外部コレクションでは、StructArray フィールド全体の追加はサポートされていません。コレクションを作成するときに、コレクションスキーマで定義してください。詳細については、[StructArray フィールド全体を追加する](#add-a-whole-structarray-field) を参照してください。
- `parquet`、`lance-table`、`vortex`、または `iceberg-table` 形式を使用する外部コレクションでも、Milvus v3.0.x と互換性のあるクラスター上で、既存の StructArray フィールドにサブフィールドを追加できます（`milvus-table` でも、Milvus v3.0.x と互換性のあるクラスター上で同様にサポートされています）。サブフィールドの追加はマネージドコレクションと同じ規則に従います。フィールド名に `structArray[subfield]` パスを使用し、サブフィールドを NULL 許容として宣言し、同じ名前のソース子フィールドにマッピングします。サブフィールドの名前変更はサポートされていません。詳細については、[既存の StructArray フィールドにサブフィールドを追加する](#add-a-subfield-to-an-existing-structarray-field) を参照してください。

</NextChannel>

## フィールドを追加する\{#add-a-field}

外部コレクションにフィールドを追加する前に、そのフィールドが外部データソースにすでに存在することを確認してください。次に、`external_field` を外部データソース内のフィールド名に設定して `add_collection_field()` を呼び出し、そのフィールドを Zilliz Cloud に公開します。`data_type` には、外部データソース内のフィールドに一致する Zilliz Cloud データ型を設定します。たとえば、マッピングするフィールドが倍精度値を格納している場合は、`DataType.DOUBLE` を使用します。

マネージドコレクションとは異なり、追加したフィールドの値は、外部コレクションをリフレッシュした後に外部データソースから読み取られます。

### スカラーフィールドを追加する\{#add-a-scalar-field}

クエリ結果でフィールドを返したり、フィルターで使用したりする場合は、`add_collection_field()` を使用してスカラーフィールドを追加します。次の例では、外部データソース内の `score` フィールドにマッピングする `score` フィールドを追加します。

<NextChannel action="exclude">

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import DataType, MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
)

client.add_collection_field(
    collection_name="product_embeddings",
    field_name="score",
    data_type=DataType.DOUBLE,
    nullable=True,
    # highlight-next-line
    external_field="score",
)
```

</TabItem>

<TabItem value='java'>

```java
// Note: milvus-sdk-java does not support adding a field to an
// external collection as of v3.0.10 (addCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='go'>

```go
// Note: The Go SDK does not support adding a field to an external
// collection as of client/v3.0.0 (AddCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2 as sdk;
use milvus::v2::error::Result;
use milvus::v2::prelude::*;

let client = ClientV2::new(
    &ConnectConfig::new()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN"),
).await?;

client.add_collection_field(
    sdk::request::collection::AddCollectionFieldRequest::builder()
        .collection_name("product_embeddings")
        .field(
            sdk::FieldSchema::new()
                .name("score")
                .data_type(sdk::DataType::Double)
                .nullable(true)
                .external_field("score"),
        )
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
// Note: milvus-sdk-cpp does not support adding a field to an external
// collection as of v3.0.3 (AddCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='javascript'>

```javascript
const { MilvusClient, DataType } = require("@zilliz/milvus2-sdk-node");

const address = "YOUR_CLUSTER_ENDPOINT";
const token = "YOUR_CLUSTER_TOKEN";
const client = new MilvusClient({address, token});

await client.addCollectionField({
   collection_name: 'product_embeddings',
   field: {
     name: 'score',
     data_type: DataType.Double,
     nullable: true,
     external_field: 'score',
   },
 });
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Note: milvus-sdk-csharp does not support adding a field to an external
// collection as of v3.0.0 (AddCollectionFieldAsync cannot set the
// external_field mapping).
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The RESTful API does not support adding a field to an external
# collection (POST /v2/vectordb/collections/fields/add routes through
# AlterCollectionSchema, which rejects external collections).
```

</TabItem>

</Tabs>

</NextChannel>

<NextChannel action="include">

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import DataType, MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
)

client.add_collection_field(
    collection_name="product_embeddings",
    field_name="score",
    data_type=DataType.DOUBLE,
    nullable=True,
    # highlight-next-line
    external_field="score",
)
```

</TabItem>

<TabItem value='java'>

```java
// Note: milvus-sdk-java does not support adding a field to an
// external collection as of v3.0.10 (addCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='go'>

```go
// Note: The Go SDK does not support adding a field to an external
// collection as of client/v3.0.0 (AddCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2 as sdk;
use milvus::v2::error::Result;
use milvus::v2::prelude::*;

let client = ClientV2::new(
    &ConnectConfig::new()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN"),
).await?;

client.add_collection_field(
    sdk::request::collection::AddCollectionFieldRequest::builder()
        .collection_name("product_embeddings")
        .field(
            sdk::FieldSchema::new()
                .name("score")
                .data_type(sdk::DataType::Double)
                .nullable(true)
                .external_field("score"),
        )
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
// Note: milvus-sdk-cpp does not support adding a field to an external
// collection as of v3.0.3 (AddCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='javascript'>

```javascript
const { MilvusClient, DataType } = require("@zilliz/milvus2-sdk-node");

const address = "YOUR_CLUSTER_ENDPOINT";
const token = "YOUR_CLUSTER_TOKEN";
const client = new MilvusClient({address, token});

await client.addCollectionField({
   collection_name: 'product_embeddings',
   field: {
     name: 'score',
     data_type: DataType.Double,
     nullable: true,
     external_field: 'score',
   },
 });
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Note: milvus-sdk-csharp does not support adding a field to an external
// collection as of v3.0.0 (AddCollectionFieldAsync cannot set the
// external_field mapping).
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The RESTful API does not support adding a field to an external
# collection (POST /v2/vectordb/collections/fields/add routes through
# AlterCollectionSchema, which rejects external collections). This applies
# to external collections in formats other than milvus-table. To add a
# StructArray field to a milvus-table external collection, use
# POST /v2/vectordb/collections/struct_fields/add instead. See
# Add a StructArray field for details.
```

</TabItem>

</Tabs>

</NextChannel>

この例では、`score` は Zilliz Cloud のフィールド名であり、`external_field="score"` によって外部データソース内の `score` フィールドにマッピングされます。`nullable=True` を設定するのは、フィールドがコレクションの作成後に追加されるためです。

### ベクトルフィールドを追加する\{#add-a-vector-field}

外部データソースにすでにベクトル値が含まれている場合は、ベクトルフィールドを追加することもできます。ベクトルの `data_type` と `dim` を、外部データソース内のベクトルフィールドに一致するように設定します。

次の例では、`image_embedding_v2` という名前の密ベクトルフィールドを追加します。

<NextChannel action="exclude">

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.add_collection_field(
    collection_name="product_embeddings",
    field_name="image_embedding_v2",
    data_type=DataType.FLOAT_VECTOR,
    dim=768,
    nullable=True,
    # highlight-next-line
    external_field="image_embedding_v2",
)
```

</TabItem>

<TabItem value='java'>

```java
// Note: milvus-sdk-java does not support adding a field to an
// external collection as of v3.0.10 (addCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='go'>

```go
// Note: The Go SDK does not support adding a field to an external
// collection as of client/v3.0.0 (AddCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='rust'>

```rust
client.add_collection_field(
    sdk::request::collection::AddCollectionFieldRequest::builder()
        .collection_name("product_embeddings")
        .field(
            sdk::FieldSchema::new()
                .name("image_embedding_v2")
                .data_type(sdk::DataType::FloatVector)
                .dimension(768)
                .nullable(true)
                .external_field("image_embedding_v2"),
        )
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
// Note: milvus-sdk-cpp does not support adding a field to an external
// collection as of v3.0.3 (AddCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.addCollectionField({
   collection_name: 'product_embeddings',
   field: {
     name: 'image_embedding_v2',
     data_type: DataType.FloatVector,
     dim: 768,
     nullable: true,
     external_field: 'image_embedding_v2',
   },
 });
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Note: milvus-sdk-csharp does not support adding a field to an external
// collection as of v3.0.0 (AddCollectionFieldAsync cannot set the
// external_field mapping).
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The RESTful API does not support adding a field to an external
# collection (POST /v2/vectordb/collections/fields/add routes through
# AlterCollectionSchema, which rejects external collections).
```

</TabItem>

</Tabs>

</NextChannel>

<NextChannel action="include">

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.add_collection_field(
    collection_name="product_embeddings",
    field_name="image_embedding_v2",
    data_type=DataType.FLOAT_VECTOR,
    dim=768,
    nullable=True,
    # highlight-next-line
    external_field="image_embedding_v2",
)
```

</TabItem>

<TabItem value='java'>

```java
// Note: milvus-sdk-java does not support adding a field to an
// external collection as of v3.0.10 (addCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='go'>

```go
// Note: The Go SDK does not support adding a field to an external
// collection as of client/v3.0.0 (AddCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='rust'>

```rust
client.add_collection_field(
    sdk::request::collection::AddCollectionFieldRequest::builder()
        .collection_name("product_embeddings")
        .field(
            sdk::FieldSchema::new()
                .name("image_embedding_v2")
                .data_type(sdk::DataType::FloatVector)
                .dimension(768)
                .nullable(true)
                .external_field("image_embedding_v2"),
        )
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
// Note: milvus-sdk-cpp does not support adding a field to an external
// collection as of v3.0.3 (AddCollectionField() routes through
// AlterCollectionSchema, which rejects external collections).
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.addCollectionField({
   collection_name: 'product_embeddings',
   field: {
     name: 'image_embedding_v2',
     data_type: DataType.FloatVector,
     dim: 768,
     nullable: true,
     external_field: 'image_embedding_v2',
   },
 });
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Note: milvus-sdk-csharp does not support adding a field to an external
// collection as of v3.0.0 (AddCollectionFieldAsync cannot set the
// external_field mapping).
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The RESTful API does not support adding a field to an external
# collection (POST /v2/vectordb/collections/fields/add routes through
# AlterCollectionSchema, which rejects external collections). This applies
# to external collections in formats other than milvus-table.
```

</TabItem>

</Tabs>

</NextChannel>

追加したベクトルフィールドでベクトル検索を実行する予定がある場合は、外部コレクションをリフレッシュする前に、そのフィールドのインデックスを作成してください。

<NextChannel action="exclude">

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
index_params = client.prepare_index_params()

index_params.add_index(
    field_name="image_embedding_v2",
    index_type="AUTOINDEX",
    metric_type="COSINE",
)

client.create_index(
    collection_name="product_embeddings",
    index_params=index_params,
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Collections;
import io.milvus.v2.service.utility.request.RefreshExternalCollectionReq;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);

IndexParam indexParam = IndexParam.builder()
        .fieldName("image_embedding_v2")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("product_embeddings")
        .indexParams(Collections.singletonList(indexParam))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()
client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

_, err = client.CreateIndex(ctx, milvusclient.NewCreateIndexOption(
    "product_embeddings", "image_embedding_v2",
    index.NewAutoIndex(index.MetricType(entity.COSINE))))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client.create_index(
    sdk::request::index::CreateIndexRequest::builder()
        .collection_name("product_embeddings")
        .index_param(
            sdk::IndexParam::new()
                .field_name("image_embedding_v2")
                .index_type(sdk::IndexType::AutoIndex)
                .metric_type(sdk::MetricType::Cosine),
        )
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include 
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout CreateIndex(milvus::CreateIndexRequest()
                                 .WithCollectionName("product_embeddings")
                                 .AddIndex(std::move(index_desc)));
if (!status.IsOk()) {
    std::cout RefreshExternalCollection(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.refreshExternalCollection({
   collection_name: 'product_embeddings',
 });
```

</TabItem>

<TabItem value='csharp'>

```csharp
RefreshExternalCollectionResp resp = await client.RefreshExternalCollectionAsync(
    new RefreshExternalCollectionReq
    {
        CollectionName = "product_embeddings"
    });
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/jobs/external_collection/refresh" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "product_embeddings"
}' 
```

</TabItem>

</Tabs>

</NextChannel>

<NextChannel action="include">

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
index_params = client.prepare_index_params()

index_params.add_index(
    field_name="image_embedding_v2",
    index_type="AUTOINDEX",
    metric_type="COSINE",
)

client.create_index(
    collection_name="product_embeddings",
    index_params=index_params,
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Collections;
import io.milvus.v2.service.utility.request.RefreshExternalCollectionReq;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);

IndexParam indexParam = IndexParam.builder()
        .fieldName("image_embedding_v2")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("product_embeddings")
        .indexParams(Collections.singletonList(indexParam))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()
client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

_, err = client.CreateIndex(ctx, milvusclient.NewCreateIndexOption(
    "product_embeddings", "image_embedding_v2",
    index.NewAutoIndex(index.MetricType(entity.COSINE))))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client.create_index(
    sdk::request::index::CreateIndexRequest::builder()
        .collection_name("product_embeddings")
        .index_param(
            sdk::IndexParam::new()
                .field_name("image_embedding_v2")
                .index_type(sdk::IndexType::AutoIndex)
                .metric_type(sdk::MetricType::Cosine),
        )
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include 
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout CreateIndex(milvus::CreateIndexRequest()
                                 .WithCollectionName("product_embeddings")
                                 .AddIndex(std::move(index_desc)));
if (!status.IsOk()) {
    std::cout RefreshExternalCollection(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.refreshExternalCollection({
   collection_name: 'product_embeddings',
 });
```

</TabItem>

<TabItem value='csharp'>

```csharp
RefreshExternalCollectionResp resp = await client.RefreshExternalCollectionAsync(
    new RefreshExternalCollectionReq
    {
        CollectionName = "product_embeddings"
    });
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/jobs/external_collection/refresh" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "product_embeddings"
}' 
```

</TabItem>

</Tabs>

<Admonition type="info" icon="📘" title="Notes">

外部コレクションがロードされている場合は、リフレッシュの完了後にコレクションをリリースして再読み込みし、追加したフィールドをクエリ可能にします。

</Admonition>

## StructArray フィールドを追加する\{#add-a-structarray-field}

外部コレクションの StructArray スキーマは、ソース形式に応じて、作成後に2つの方法で拡張できます。

- **StructArray フィールド全体を追加する**には、`external_field` を介してソーススナップショットのスキーマ内の StructArray フィールドにマッピングします。これは、Milvus v3.0.x と互換性のあるクラスター上の `milvus-table` 外部コレクションでのみサポートされています。
- **既存の StructArray フィールドにサブフィールドを追加する**には、`structArray[subfield]` パスをフィールド名として使用します。サブフィールドは同じ名前のソース子フィールドにマッピングされ、NULL 許容である必要があります。Milvus v3.0.x と互換性のあるクラスターでは、`milvus-table` に加えて、`parquet`、`lance-table`、`vortex`、または `iceberg-table` 形式を使用する外部コレクションでもサポートされています。

### StructArray フィールド全体を追加する\{#add-a-whole-structarray-field}

`milvus-table` 外部コレクションでは、Milvus v3.0.x と互換性のあるクラスター上で、ソーススナップショットのスキーマ内の StructArray フィールドに `external_field` でマッピングして、作成後に StructArray フィールド全体を追加できます。フィールドはソーススナップショットにまだ存在している必要はありません。ソースデータより先に宣言できます。リフレッシュ時には、フィールドがソース列にバインドされ、ソースファイルが検証されます。ソーススナップショットにまだその列が含まれていない場合、リフレッシュジョブは失敗し、前のリビジョンが有効なままになります。フィールドを追加した後は、上記のとおり、外部コレクションをリフレッシュしてリリースし、再読み込みします。

次の例では、ソーススナップショット内の `extra` フィールドにマッピングされる、`extra` という名前の StructArray フィールド全体を追加します。

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/struct_fields/add" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "snapshot_external_collection",
    "schema": {
        "fieldName": "extra",
        "dataType": "Array",
        "elementDataType": "Struct",
        "externalField": "extra",
        "nullable": true,
        "fields": [
            {"fieldName": "weight", "dataType": "Array", "elementDataType": "Double", "elementTypeParams": {"max_capacity": "8"}}
        ]
    }
}'
```

### 既存の StructArray フィールドにサブフィールドを追加する\{#add-a-subfield-to-an-existing-structarray-field}

Milvus v3.0.x と互換性のあるクラスターでは、Parquet、Lance、Vortex、および Iceberg ソースを基盤とする外部コレクションで、コレクションスキーマにすでに存在する StructArray フィールドにサブフィールドを追加できます。`milvus-table` 形式でも、Milvus v3.0.x と互換性のあるクラスター上でこの操作をサポートしています。

マネージドコレクションと同様に、フィールド名に `structArray[subfield]` パスを指定して `add_collection_field()` を呼び出し、サブフィールドを NULL 許容として宣言します。サブフィールドは、親 StructArray フィールドのマッピングされたソース列の下にある同名のソース子フィールドを読み取ります。`milvus-table` 以外の形式を使用する外部コレクションでは、新しいサブフィールドの `external_field` を、子フィールド名またはそのフルパス `parent_external_field[child]` のいずれかに設定します。`external_field` を省略した場合も、親のソース列の同名の子フィールドにマッピングが解決されます。サブフィールドの名前変更はサポートされていません。RESTful API では、フィールド名と同じブラケットパス（例：`metadata[tag]`）を指定して `POST /v2/vectordb/collections/fields/add` を使用し、`externalField` をソースの子フィールドに設定します。RESTful リクエストでは SDK の補助機能を利用できないため、サブフィールドの型を明示的に宣言します。`dataType` を `Array` に設定し、`elementDataType` を子データ型（例：`VarChar`）に設定して、`elementNullable` を `true` に設定します。`nullable` は省略します。サーバーは親 StructArray フィールドからサブフィールドの行レベルの NULL 許容性を取得するため、NULL 許容でない親のサブフィールドに `nullable` を設定するリクエストは拒否します。

`milvus-table` 外部コレクションでも同様に、サブフィールドはソーススナップショットにまだ存在している必要はありません。ソースデータより先に宣言でき、リフレッシュ時にそのサブフィールドがソース子フィールドにバインドされ、ソースファイルが検証されます。ソースが子列を提供しない場合は失敗します。次の例では、既存の `metadata` StructArray フィールドに `tag` サブフィールドを追加します。

```python
client.add_collection_field(
    collection_name="snapshot_external_collection",
    field_name="metadata[tag]",
    data_type=DataType.VARCHAR,
    max_length=64,
    nullable=True,
)
```

サブフィールドを追加した後は、上記のとおり、外部コレクションをリフレッシュしてリリースし、再読み込みします。

その他の形式を使用する外部コレクションでは、ソースのリフレッシュ時に子列が後から追加される場合があります。ソースがまだその列を提供していない場合でも、スキーマ変更は成功します。次の例では、Parquet ソースを使用する外部コレクションの既存の `metadata` StructArray フィールドに、`VARCHAR` 型の NULL 許容の `tag` サブフィールドを追加します。

```python
client.add_collection_field(
    collection_name="product_embeddings",
    field_name="metadata[tag]",
    data_type=DataType.VARCHAR,
    max_length=64,
    nullable=True,
    # highlight-next-line
    external_field="tag",
)
```

ここで、`metadata[tag]` は Zilliz Cloud のサブフィールドパスであり、`external_field="tag"` は、`metadata` StructArray フィールドがマッピングされているソース列の下にある子フィールド `tag` にマッピングします。親が `doc_meta` などの名前を変更したソース列にマッピングされている場合、マッピングは `doc_meta[tag]` に解決され、ソースは `doc_meta` 内に `tag` を提供する必要があります。正常なリフレッシュによって新しいマッピングが公開されるまで、`metadata[tag]` を参照するクエリと検索は、外部コレクションをリフレッシュして再読み込みするよう求めるエラーで失敗しますが、`metadata` の既存のサブフィールドは引き続き動作します。

新しいサブフィールドをクエリ可能にするには、次の手順を実行します。

1. 上記のとおり、外部コレクションをリフレッシュします。新しいリビジョンを公開する前に、リフレッシュはすべてのソースファイルを StructArray スキーマに対して検証します。ソースファイルに子列が含まれていない場合、またはそのデータ型が宣言したサブフィールドと互換性がない場合、リフレッシュジョブは失敗して理由を報告し、前のリビジョンが有効なままになります。既存のサブフィールドは引き続き動作し、ソースデータを修正して再度リフレッシュできます。保持されたセグメントのソースファイルにすでに子列が含まれている場合、リフレッシュはそのセグメントのフィールドバインディングのみを更新します。
2. 上記のとおり、コレクションがロードされている場合は、更新されたリビジョンが可視になるように、コレクションをリリースして再読み込みします。

<Admonition type="info" icon="📘" title="Notes">

ベクトルサブフィールド（`ArrayOfVector` サブフィールドなど）でベクトル検索を実行する予定がある場合は、リフレッシュが成功した後、コレクションを再読み込みする前に、そのサブフィールドのインデックスを作成してください。

</Admonition>

`parquet`、`lance-table`、`vortex`、`iceberg-table` の外部コレクションでは、StructArray フィールド全体の追加は引き続きサポートされていません。コレクションを作成するときに、コレクションスキーマで StructArray フィールドを定義してください。詳細については、[外部コレクションで StructArray フィールドを使用する](./create-struct-array#use-a-structarray-field-in-an-external-collection) を参照してください。

</NextChannel>
