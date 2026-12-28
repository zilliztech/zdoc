---
title: "修改 External Collection Schema"
description: "创建 External Collection 后，外部数据源通常还会继续演进。例如，已经存储 Embedding 的 Lakehouse 表之后可能会新增 score、category 或 timestamp 等标量字段，而你可能希望在查询结果中返回这些字段，或在过滤表达式中使用它们。"
---

# 修改 External Collection Schema

创建 External Collection 后，外部数据源通常还会继续演进。例如，已经存储 Embedding 的 Lakehouse 表之后可能会新增 score、category 或 timestamp 等标量字段，而你可能希望在查询结果中返回这些字段，或在过滤表达式中使用它们。

<NextChannel action="exclude">

无需重新创建 External Collection，也无需将源数据复制到 Zilliz Cloud。你可以添加一个 Zilliz Cloud 字段，并将其映射到外部数据源中已有的字段。添加字段后，刷新 External Collection，即可在查询和搜索中使用新字段。

</NextChannel>

<NextChannel action="include">

无需重新创建 External Collection，也无需将源数据复制到 Zilliz Cloud。您可以添加一个 Zilliz Cloud 字段，并将其映射到外部数据源中已有的字段。添加字段后，刷新 External Collection，即可在查询和搜索中使用新字段。您还可以向现有 StructArray 字段添加子字段，以暴露源数据提供的子列。

</NextChannel>

## 限制\{#limits}

<NextChannel action="exclude">

- External Collection 目前支持在创建后添加字段。其他 Schema 修改（例如删除字段、重命名字段、更改字段数据类型、更改向量维度或重新映射 `external_field`）均不受支持。

- 只能添加外部数据源中已经存在的字段。此操作会将现有外部字段映射到 Zilliz Cloud 字段，不会在外部数据源中创建新字段，也不会回填源数据。

- 不支持向现有 External Collection 添加 `SPARSE_FLOAT_VECTOR` 字段。

- 不支持向现有 External Collection 添加 StructArray 字段。如果 External Collection 需要 StructArray 字段，请在创建 Collection 时在 Collection Schema 中定义该字段。

</NextChannel>

<NextChannel action="include">

- External Collection 目前支持在创建后添加字段。其他 Schema 修改（例如删除字段、重命名字段、更改字段数据类型、更改向量维度或重新映射 `external_field`）均不受支持。
- 您只能添加由外部数据源中的列支持的字段。此操作会将现有外部字段映射到 Zilliz Cloud 字段，不会在外部数据源中创建新字段，也不会回填源数据。您可以在源数据提供该列之前先声明该字段。对于添加的 StructArray 子字段，刷新会在发布映射前验证每个源文件是否包含兼容的子列，如果不符合则失败。对于添加的顶层字段，刷新仅验证第一个源文件：请在刷新前确保每个源文件都包含兼容的顶层列，因为刷新可能会创建新的 Segment，并且在这些 Segment 中只有第一个会携带所添加字段的数据。
- 您可以为现有 External Collection 添加预计算的稀疏向量字段：将其声明为可为空，通过 `external_field` 将其映射到源列，然后刷新 Collection。创建后无法添加 BM25 函数及其输出字段，但在创建 External Collection 时可以定义 BM25 函数及其稀疏输出字段（例如，使用 Parquet 格式时）。
- 仅在使用 `milvus-table` 格式且集群兼容 Milvus v3.0.x 的 Collection 中，才支持向现有 External Collection 添加整个 StructArray 字段。该字段无需已存在于源快照中：您可以在源数据之前先声明它，刷新会将其绑定到源列并验证源文件。其他格式的 External Collection 不支持添加整个 StructArray 字段：请在创建 Collection 时在 Collection Schema 中定义该字段。有关详细信息，请参见 [添加整个 StructArray 字段](#add-a-whole-structarray-field)。
- 使用 `parquet`、`lance-table`、`vortex` 或 `iceberg-table` 格式的 External Collection 在兼容 Milvus v3.0.x 的集群上也支持向现有 StructArray 字段添加子字段（`milvus-table` 在兼容 Milvus v3.0.x 的集群上同样支持此操作）。添加子字段遵循与 Managed Collection 相同的规则：使用 `structArray[subfield]` 路径作为字段名称，将子字段声明为可为空，并将其映射到同名的源子列。不支持重命名子字段。有关详细信息，请参见 [向现有 StructArray 字段添加子字段](#add-a-subfield-to-an-existing-structarray-field)。

</NextChannel>

## 添加字段\{#add-a-field}

向 External Collection 添加字段之前，请确认该字段已经存在于外部数据源中。然后调用 `add_collection_field()`，将 `external_field` 设置为外部数据源中的字段名称，以便在 Zilliz Cloud 中公开该字段。将 `data_type` 设置为与外部数据源中该字段匹配的 Zilliz Cloud 数据类型。例如，如果映射字段存储双精度值，请使用 `DataType.DOUBLE`。

与 Managed Collection 不同，刷新 External Collection 后，新增字段的值会从外部数据源中读取。

### 添加标量字段\{#add-a-scalar-field}

如果希望在查询结果中返回某个标量字段或在过滤表达式中使用该字段，请使用 `add_collection_field()` 添加该字段。以下示例添加了一个 `score` 字段，并将其映射到外部数据源中的 `score` 字段。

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

```c++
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

在此示例中，`score` 是 Zilliz Cloud 字段名称，`external_field="score"` 会将其映射到外部数据源中的 `score` 字段。由于该字段是在 Collection 创建后添加的，因此请设置 `nullable=True`。

### 添加向量字段\{#add-a-vector-field}

如果外部数据源中已经包含向量值，也可以添加向量字段。请将向量的 `data_type` 和 `dim` 设置为与外部数据源中的向量字段一致。

以下示例添加了一个名为 `image_embedding_v2` 的稠密向量字段。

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

```c++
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

如果计划在新增的向量字段上执行向量搜索，请在刷新 External Collection 之前为该字段创建索引。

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

如果您计划对添加的向量字段执行向量搜索，请在刷新 External Collection 之前为该字段创建索引。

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

```c++
#include <iostream>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::IndexDesc index_desc("image_embedding_v2", "", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE);
status = client->CreateIndex(milvus::CreateIndexRequest()
                                 .WithCollectionName("product_embeddings")
                                 .AddIndex(std::move(index_desc)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createIndex({
   collection_name: 'product_embeddings',
   field_name: 'image_embedding_v2',
   index_type: 'AUTOINDEX',
   metric_type: 'COSINE',
 });
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;
using Milvus.Client.V2.Requests.Utility;
using Milvus.Client.V2.Responses.Utility;

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

await client.CreateIndexAsync(new CreateIndexReq
{
    CollectionName = "product_embeddings",
    Indexes =
    [
        new IndexParam("image_embedding_v2", null, IndexType.AutoIndex, MetricType.Cosine)
    ]
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/indexes/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "product_embeddings",
    "indexParams": [
        {
            "fieldName": "image_embedding_v2",
            "indexType": "AUTOINDEX",
            "metricType": "COSINE"
        }
    ]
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

<Admonition type="info" icon="📘" title="说明">

如果 External Collection 已加载，请在刷新完成后先释放再重新加载，以使添加的字段可查询。

</Admonition>

## 添加 StructArray 字段\{#add-a-structarray-field}

您可以根据源格式通过两种方式在创建后扩展 External Collection 的 StructArray Schema：

- **添加整个 StructArray 字段**：通过 `external_field` 将其映射到源快照 Schema 中的 StructArray 字段。仅在兼容 Milvus v3.0.x 的集群上使用 `milvus-table` 格式的 External Collection 中支持此操作。
- **向现有 StructArray 字段添加子字段**：使用 `structArray[subfield]` 路径作为字段名称。该子字段会映射到同名的源子列，并且必须可为空。在兼容 Milvus v3.0.x 的集群上，除 `milvus-table` 外，使用 `parquet`、`lance-table`、`vortex` 或 `iceberg-table` 格式的 External Collection 也支持此操作。

### 添加整个 StructArray 字段\{#add-a-whole-structarray-field}

在 `milvus-table` External Collection 中，您可以在兼容 Milvus v3.0.x 的集群上，通过 `external_field` 将整个 StructArray 字段映射到源快照 Schema 中的 StructArray 字段，从而在创建后添加该字段。该字段无需已存在于源快照中：您可以在源数据之前先声明它。刷新时，刷新操作会将字段绑定到源列并验证源文件；如果源快照仍未提供该列，刷新作业会失败，并且此前修订版本会保持可用。添加字段后，请刷新 External Collection，并按上文所述释放并重新加载。

以下示例添加了一个名为 `extra` 的整个 StructArray 字段，该字段映射到源快照中的 `extra` 字段。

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

### 向现有 StructArray 字段添加子字段\{#add-a-subfield-to-an-existing-structarray-field}

在兼容 Milvus v3.0.x 的集群上，由 Parquet、Lance、Vortex 和 Iceberg 源支持的 External Collection 支持向 Collection Schema 中已有的 StructArray 字段添加子字段。`milvus-table` 格式在兼容 Milvus v3.0.x 的集群上也支持此操作。

与 Managed Collection 一样，请调用 `add_collection_field()`，将 `structArray[subfield]` 路径作为字段名，并将子字段声明为可空。该子字段会读取父 StructArray 字段所映射源列下的同名子列。对于使用 `milvus-table` 以外格式的 External Collection，请将新子字段上的 `external_field` 设置为子列名称或其完整路径 `parent_external_field[child]`。省略 `external_field` 也会将映射解析到父字段源列下的同名子列。不支持重命名子字段。在 RESTful API 上，请使用 `POST /v2/vectordb/collections/fields/add`，将相同的方括号路径作为字段名（例如 `metadata[tag]`），并将 `externalField` 设置为源子列。RESTful 请求不具备 SDK 的便捷性，因此请显式声明子字段类型：将 `dataType` 设置为 `Array`，并将 `elementDataType` 设置为子数据类型（例如 `VarChar`），同时将 `elementNullable` 设置为 `true`。请省略 `nullable`：服务器会从父 StructArray 字段获取子字段的行级可空性，并拒绝在不可为空的父字段的子字段上设置 `nullable` 的请求。

在 `milvus-table` External Collection 中，子字段也无需提前存在于源快照中：您可以先于源数据声明该子字段；刷新时会将其绑定到源子列并验证源文件，如果源未提供该子列，刷新将失败。以下示例向现有 `metadata` StructArray 字段添加一个 `tag` 子字段。

```python
client.add_collection_field(
    collection_name="snapshot_external_collection",
    field_name="metadata[tag]",
    data_type=DataType.VARCHAR,
    max_length=64,
    nullable=True,
)
```

添加子字段后，请按上文所述刷新 External Collection，然后释放并重新加载该 Collection。

对于使用其他格式的 External Collection，子列可以随源刷新稍后到达：即使源尚未提供该列，Schema 变更也会成功。以下示例向由 Parquet 源支持的 External Collection 的现有 `metadata` StructArray 字段添加一个可空、类型为 `VARCHAR` 的 `tag` 子字段。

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

此处，`metadata[tag]` 是 Zilliz Cloud 子字段路径，`external_field="tag"` 将其映射到 `metadata` StructArray 字段所映射源列下的子列 `tag`。如果父字段映射到重命名后的源列（例如 `doc_meta`），则该映射会解析为 `doc_meta[tag]`，并且源必须在 `doc_meta` 下提供 `tag`。在刷新成功并发布新映射之前，引用 `metadata[tag]` 的查询和搜索会失败并返回错误，提示您刷新 External Collection 并重新加载它；同时，`metadata` 的现有子字段仍可正常使用。

请按以下步骤使新子字段可查询：

1. 请按上文所述刷新 External Collection。在发布新修订版本之前，刷新会依据 StructArray Schema 验证每个源文件。如果某个源文件不包含该子列，或其数据类型与声明的子字段不兼容，刷新作业会失败并报告原因，先前的修订版本仍保持可用：现有子字段继续正常工作，您可以修复源数据后再次刷新。当某个保留 Segment 的源文件已包含该子列时，刷新只会更新该 Segment 的字段绑定。
2. 如果该 Collection 已加载，请按上文所述释放并重新加载它，以使更新后的修订版本可见。

<Admonition type="info" icon="📘" title="说明">

如果您计划在向量子字段上运行向量搜索，例如 `ArrayOfVector` 子字段，请在刷新成功后、重新加载 Collection 之前为其创建索引。

</Admonition>

对于 `parquet`、`lance-table`、`vortex` 和 `iceberg-table` External Collection，目前仍不支持添加整个 StructArray 字段：请在创建 Collection 时于 Collection Schema 中定义该 StructArray 字段。详情请参见[在 External Collection 中使用 StructArray 字段](./create-struct-array#use-a-structarray-field-in-an-external-collection)。

</NextChannel>

## 刷新 External Collection\{#refresh-the-external-collection}

修改 External Collection Schema 后，请刷新 External Collection，使 Zilliz Cloud 更新 External Collection 的元数据，并让 Schema 修改在查询、搜索和过滤结果中生效。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.refresh_external_collection(
    collection_name="product_embeddings"
)
```

</TabItem>

<TabItem value='java'>

```java
RefreshExternalCollectionResp resp = client.refreshExternalCollection(
        RefreshExternalCollectionReq.builder()
                .collectionName("product_embeddings")
                .build());
```

</TabItem>

<TabItem value='go'>

```go
res, err := client.RefreshExternalCollection(ctx, milvusclient.NewRefreshExternalCollectionOption("product_embeddings"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
let response = client.refresh_external_collection(
    sdk::request::utility::RefreshExternalCollectionRequest::builder()
        .collection_name("product_embeddings")
        .build()?,
).await?;
println!("job_id: {}", response.job_id());
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::RefreshExternalCollectionRequest request;
request.WithCollectionName("product_embeddings");
milvus::RefreshExternalCollectionResponse response;
status = client->RefreshExternalCollection(request, response);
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
