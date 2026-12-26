---
title: "Alter External コレクション スキーマ | Cloud"
slug: /alter-external-collection-schema
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存の External コレクションで、External data source の追加フィールドを公開する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: shared-alter-external-collection-schema
sidebar_label: "Alter スキーマ (External コレクション)"
sidebar_position: 19
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/schema/alter-external-collection-schema.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Alter External コレクション スキーマ

External data sources often evolve after you create an external コレクション. For example, a lakehouse table that already stores embeddings might later include a new スカラー field, such as a score, category, or timestamp, that you want to return in query results or use in filters.

<NextChannel action="exclude">

Instead of recreating the external コレクション or copying the source data into Zilliz Cloud, add a Zilliz Cloud field that maps to the existing field in the external data source. After adding the field, refresh the external コレクション so the new field can be used in queries and searches.

</NextChannel>

<NextChannel action="include">

外部コレクションを再作成したり、ソースデータを Zilliz Cloud にコピーしたりする代わりに、外部データソース内の既存のフィールドにマッピングする Zilliz Cloud フィールドを追加します。フィールドを追加した後、外部コレクションをリフレッシュすると、新しいフィールドをクエリと検索で使用できるようになります。また、既存の StructArray フィールドにサブフィールドを追加して、ソースデータが提供する子カラムを公開することもできます。

</NextChannel>

## Limits\{#limits}

<NextChannel action="exclude">

- External コレクション currently support adding fields after creation. Other スキーマ changes, such as dropping fields, renaming fields, changing field data types, changing ベクトル dimensions, or remapping `external_field`, are not supported.
- 追加できるのは、External data source にすでに存在する field のみです。この操作は、既存の external field を Zilliz Cloud field にマッピングします。External data source に新しい field を作成したり、ソースデータを backfill したりするものではありません。
- Adding `SPARSE_FLOAT_VECTOR` fields to an existing external コレクション is not supported.
- Adding StructArray fields to an existing external コレクション is not supported. If your external コレクション needs a StructArray field, define it in the コレクション スキーマ when you create the コレクション.

</NextChannel>

<NextChannel action="include">

- External コレクション currently support adding fields after creation. Other スキーマ changes, such as dropping fields, renaming fields, changing field data types, changing ベクトル dimensions, or remapping `external_field`, are not supported.
- 追加できるのは、外部データソースのカラムに基づくフィールドのみです。この操作は、既存の外部フィールドを Zilliz Cloud フィールドにマッピングします。外部データソースに新しいフィールドを作成したり、ソースデータをバックフィルしたりするものではありません。ソースデータがそのカラムを提供する前に、フィールドを宣言できます。追加した StructArray サブフィールドの場合は、リフレッシュがマッピングを公開する前にすべてのソースファイルに互換性のある子カラムが含まれていることを検証し、条件を満たさない場合は失敗します。追加したトップレベルのフィールドの場合は、リフレッシュが最初のソースファイルのみを検証します。リフレッシュによって新しいセグメントが作成される際に、追加したフィールドのデータが最初のセグメントにのみ格納される場合があるため、リフレッシュする前に、すべてのソースファイルに互換性のあるトップレベルのカラムが含まれていることを確認してください。
- 既存の外部コレクションには、事前計算済みのスパースベクトルフィールドを追加できます。その場合は、NULL 許容として宣言し、`external_field` でソースカラムにマッピングしてから、コレクションをリフレッシュします。作成後に BM25 関数とその出力フィールドを追加することはできませんが、外部コレクションの作成時には BM25 関数とそのスパース出力フィールドを定義できます（たとえば Parquet 形式）。
- 既存の外部コレクションへの StructArray フィールド全体の追加は、Milvus v3.0.x と互換性のあるクラスター上で `milvus-table` 形式を使用するコレクションでのみサポートされています。このフィールドはまだソーススナップショットに存在している必要はありません。ソースデータより先に宣言でき、リフレッシュ時にフィールドがソースカラムにバインドされ、ソースファイルが検証されます。他の形式の外部コレクションでは、StructArray フィールド全体の追加はサポートされていません。コレクションの作成時に、コレクションスキーマでこのフィールドを定義してください。詳細については、[StructArray フィールド全体を追加する](#add-a-whole-structarray-field) を参照してください。
- `parquet`、`lance-table`、`vortex`、または `iceberg-table` 形式を使用する外部コレクションでも、Milvus v3.0.x と互換性のあるクラスター上では、既存の StructArray フィールドにサブフィールドを追加できます（`milvus-table` も Milvus v3.0.x と互換性のあるクラスター上でこれをサポートしています）。サブフィールドの追加はマネージドコレクションと同じルールに従います。フィールド名として `structArray[subfield]` パスを使用し、サブフィールドを NULL 許容として宣言して、同じ名前のソース子カラムにマッピングします。サブフィールドの名前変更はサポートされていません。詳細については、[既存の StructArray フィールドにサブフィールドを追加する](#add-a-subfield-to-an-existing-structarray-field) を参照してください。

</NextChannel>

## field の追加\{#add-a-field}

Before adding a field to an external コレクション, verify that the field already exists in the external data source. Then call `add_collection_field()` to expose that field in Zilliz Cloud by setting `external_field` to the field name in the external data source. Set `data_type` to the Zilliz Cloud data type that matches the field in the external data source. For example, if the mapped field stores double-precision values, use `DataType.DOUBLE`.

Unlike managed コレクション, values for the added field are read from the external data source after you refresh the external コレクション.

### Add a スカラー field\{#add-a-scalar-field}

Use `add_collection_field()` to add a スカラー field when you want to return the field in query results or use it in filters. The following example adds a `score` field that maps to the `score` field in the external data source.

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

In this example, `score` is the Zilliz Cloud field name and `external_field="score"` maps it to the `score` field in the external data source. Set `nullable=True` because the field is added after the コレクション has already been created.

### Add a ベクトル field\{#add-a-vector-field}

You can also add a ベクトル field if the external data source already contains the ベクトル values. Set the ベクトル `data_type` and `dim` to match the ベクトル field in the external data source.

The following example adds a dense ベクトル field named `image_embedding_v2`.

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

If you plan to run ベクトル search on the added ベクトル field, create an インデックス for the field before refreshing the external コレクション.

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

外部コレクションがロードされている場合は、リフレッシュの完了後にリリースして再ロードし、追加したフィールドがクエリできるようにします。

</Admonition>

## StructArray フィールドを追加する\{#add-a-structarray-field}

外部コレクションの StructArray スキーマは、ソース形式に応じて、作成後に次の 2 つの方法で拡張できます。

- **StructArray フィールド全体を追加する**: `external_field` を介して、ソーススナップショットスキーマ内の StructArray フィールドにマッピングします。これは、Milvus v3.0.x と互換性のあるクラスター上の `milvus-table` 形式を使用する外部コレクションでのみサポートされています。
- **既存の StructArray フィールドにサブフィールドを追加する**: フィールド名として `structArray[subfield]` パスを使用します。サブフィールドは同じ名前のソース子カラムにマッピングされ、NULL 許容である必要があります。Milvus v3.0.x と互換性のあるクラスターでは、`milvus-table` に加えて、`parquet`、`lance-table`、`vortex`、または `iceberg-table` 形式を使用する外部コレクションでもサポートされています。

### StructArray フィールド全体を追加する\{#add-a-whole-structarray-field}

`milvus-table` 形式を使用する外部コレクションでは、Milvus v3.0.x と互換性のあるクラスター上で、`external_field` を介してソーススナップショットスキーマ内の StructArray フィールドにマッピングすることで、作成後に StructArray フィールド全体を追加できます。このフィールドはまだソーススナップショットに存在している必要はありません。ソースデータより先に宣言できます。リフレッシュ時には、このフィールドがソースカラムにバインドされ、ソースファイルが検証されます。ソーススナップショットがまだそのカラムを提供していない場合、リフレッシュジョブは失敗し、前のリビジョンは有効なまま維持されます。フィールドを追加した後は、前述のように外部コレクションをリフレッシュし、リリースして再ロードします。

次の例では、ソーススナップショット内の `extra` フィールドにマッピングする `extra` という名前の StructArray フィールド全体を追加します。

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

Milvus v3.0.x と互換性のあるクラスターでは、Parquet、Lance、Vortex、および Iceberg ソースを基盤とする外部コレクションで、コレクションスキーマにすでに存在する StructArray フィールドにサブフィールドを追加できます。`milvus-table` 形式も、Milvus v3.0.x と互換性のあるクラスター上でこれをサポートしています。

マネージドコレクションの場合と同様に、`structArray[subfield]` パスをフィールド名として `add_collection_field()` を呼び出し、サブフィールドを NULL 許容として宣言します。サブフィールドは、親 StructArray フィールドのマッピング先ソースカラムの下にある同じ名前のソース子カラムを読み取ります。`milvus-table` 以外の形式を使用する外部コレクションでは、新しいサブフィールドの `external_field` に、子カラム名またはそのフルパス `parent_external_field[child]` のいずれかを設定します。`external_field` を省略した場合も、親のソースカラムの同じ名前の子カラムにマッピングが解決されます。サブフィールドの名前変更はサポートされていません。RESTful API では、フィールド名と同じ角括弧パス（例：`metadata[tag]`）を使用して `POST /v2/vectordb/collections/fields/add` を実行し、`externalField` をソース子カラムに設定します。RESTful リクエストには SDK による便宜がないため、サブフィールドの型を明示的に宣言します。`dataType` を `Array` に設定し、`elementDataType` を子データ型（例：`VarChar`）に設定して、`elementNullable` を `true` に設定します。`nullable` は省略します。サーバーは、サブフィールドの行レベルの NULL 許容性を親 StructArray フィールドから取得し、NULL 非許容の親のサブフィールドに `nullable` を設定するリクエストを拒否します。

`milvus-table` 外部コレクションでは、サブフィールドもまだソーススナップショットに存在している必要はありません。ソースデータより先に宣言でき、リフレッシュ時にはサブフィールドがソース子カラムにバインドされ、ソースファイルが検証されます。ソースがその子カラムを提供していない場合は、失敗します。次の例では、既存の `metadata` StructArray フィールドに `tag` サブフィールドを追加します。

```python
client.add_collection_field(
    collection_name="snapshot_external_collection",
    field_name="metadata[tag]",
    data_type=DataType.VARCHAR,
    max_length=64,
    nullable=True,
)
```

サブフィールドを追加した後は、前述のように外部コレクションをリフレッシュし、リリースして再ロードします。

他の形式を使用する外部コレクションでは、ソースのリフレッシュ時に子カラムが後から追加される場合があります。ソースがまだそのカラムを提供していなくても、スキーマ変更は成功します。次の例では、Parquet ソースを基盤とする外部コレクションの既存の `metadata` StructArray フィールドに、`VARCHAR` 型の NULL 許容 `tag` サブフィールドを追加します。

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

ここで、`metadata[tag]` は Zilliz Cloud のサブフィールドパスであり、`external_field="tag"` は、`metadata` StructArray フィールドのマッピング先であるソースカラムの下にある子カラム `tag` にこれをマッピングします。親が `doc_meta` などの名前変更されたソースカラムにマッピングされている場合、マッピングは `doc_meta[tag]` に解決され、ソースは `doc_meta` の下に `tag` を提供する必要があります。成功したリフレッシュが新しいマッピングを公開するまで、`metadata[tag]` を参照するクエリと検索は、外部コレクションをリフレッシュして再ロードするよう求めるエラーで失敗しますが、`metadata` の既存のサブフィールドは引き続き機能します。

新しいサブフィールドをクエリ可能にするには、次の手順を実行します。

1. 前述のように外部コレクションをリフレッシュします。新しいリビジョンを公開する前に、リフレッシュはすべてのソースファイルを StructArray スキーマに対して検証します。ソースファイルに子カラムが含まれていない場合、またはそのデータ型が宣言されたサブフィールドと互換性がない場合、リフレッシュジョブは失敗して理由を報告し、前のリビジョンは有効なまま維持されます。既存のサブフィールドは引き続き機能し、ソースデータを修正して再度リフレッシュできます。保持されたセグメントのソースファイルにすでに子カラムが含まれている場合、リフレッシュはそのセグメントのフィールドバインディングのみを更新します。
2. 前述のように、コレクションがロードされている場合はリリースして再ロードし、更新されたリビジョンが表示されるようにします。

<Admonition type="info" icon="📘" title="Notes">

`ArrayOfVector` サブフィールドなどのベクトルサブフィールドでベクトル検索を実行する予定がある場合は、リフレッシュが成功した後、コレクションを再ロードする前に、そのサブフィールドのインデックスを作成してください。

</Admonition>

`parquet`、`lance-table`、`vortex`、および `iceberg-table` 外部コレクションでは、StructArray フィールド全体の追加は引き続きサポートされていません。コレクションの作成時に、コレクションスキーマで StructArray フィールドを定義してください。詳細については、[外部コレクションで StructArray フィールドを使用する](./create-struct-array#use-a-structarray-field-in-an-external-collection) を参照してください。

</NextChannel>
