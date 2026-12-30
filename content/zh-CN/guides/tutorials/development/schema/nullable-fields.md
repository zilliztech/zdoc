---
title: "Nullable 属性 | Cloud"
slug: /nullable-fields
sidebar_label: "Nullable 属性"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud 支持 `nullable` 属性。启用 `nullable` 属性后，字段值可以缺失，或显式设置为 `NULL`。该属性在 Schema 级别定义，并在数据写入、索引、搜索和查询操作中保持一致。 | Cloud"
type: origin
token: zh-nullable-fields
sidebar_position: 15
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/nullable-fields/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Nullable 属性

Zilliz Cloud 支持 `nullable` 属性。启用 `nullable` 属性后，字段值可以缺失，或显式设置为 `NULL`。该属性在 Schema 级别定义，并在数据写入、索引、搜索和查询操作中保持一致。

在以下场景中可以使用 `nullable` 属性：

- 从允许缺失值的外部系统写入数据。

- 某些元数据是可选的，或只适用于部分数据集。

- 向量嵌入异步生成，并在之后再写入。

## 限制\{#limits}

- Array of Structs（StructArray）Field 支持行级 nullable：在父 StructArray Field 上设置 `nullable=True`，NULL 作用于整个 Field，父 Field 的设置会内部传播到其子字段。此外，subfield 可以允许元素级 null：标量或向量子字段设置 `nullable=True`，array 子字段设置 `element_nullable=True`，允许单个 Struct 元素中的该子字段为 null；Struct 元素本身不能为 null。元素级 null 在兼容 Milvus v3.0.x 的 Dedicated 集群上支持，湖检索型暂不支持。详情参见[StructArray 限制](./struct-array-limits)。

- `nullable` 属性在创建字段时定义，之后不能修改。您不能为已有字段启用或禁用 `nullable` 属性。

- 启用 `nullable` 属性的字段不能用作 Partition Key。Partition Key 字段必须始终包含有效的非空值。

## 什么是 nullable 属性\{#nullable-attribute}

在 Zilliz Cloud 中，字段是否允许存储 `NULL` 值由名为 `nullable` 的 Schema 级字段属性控制。

当字段定义为 `nullable=True` 时，Zilliz Cloud 允许在数据写入期间缺失该字段值。实际使用中，Zilliz Cloud 会将以下两种输入视为等价，并将字段值存储为 `NULL`：

- 输入 Entity 中省略该字段。

- 显式将该字段设置为 `NULL`（例如 Python 中的 `None`）。

如果字段未启用 `nullable` 属性（默认行为），则每个 Entity 都必须为该字段提供有效值。省略该字段或显式赋值为 `NULL` 会导致插入或导入操作失败。

Collection Schema 中的 **标量字段和向量字段** 都支持 `nullable` 属性。Array of Structs（StructArray）Field 支持行级 `nullable` 属性。

<Admonition type="info" title="说明">

`nullable` 属性决定字段值是否可以缺失；它不定义字段缺失时使用什么值。

- 如果启用 `nullable` 属性的字段未配置默认值，省略该字段会存储为 `NULL`。

- 如果配置了默认值，Zilliz Cloud 可能会改为存储默认值。详情请参见[默认值](./default-fields)。

</Admonition>

## 设置 nullable 属性\{#set-the-nullable-attribute}

要使用 `nullable` 属性，您必须在定义 Collection Schema 时启用该属性。

在以下示例中，Collection Schema 定义了一个名为 `embedding` 的向量字段，并设置 `nullable=True`。这样，Collection 中的 Entity 就可以在数据写入期间省略该向量值，或显式将其设置为 `NULL`。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Define schema fields
schema = client.create_schema()
schema.add_field("id", DataType.INT64, is_primary=True) # Primary field
schema.add_field(
    field_name="embedding",
    datatype=DataType.FLOAT_VECTOR,
    dim=4,
    # highlight-next-line
    nullable=True, # Enable the nullable attribute; defaults to False
)

client.create_collection(
    collection_name="my_collection",
    schema=schema,
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import com.google.gson.Gson;
import com.google.gson.JsonNull;
import com.google.gson.JsonObject;
import io.milvus.v2.service.vector.request.InsertReq;
import java.util.Arrays;
import java.util.List;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Collections;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .build();

schema.addField(AddFieldReq.builder()
        .fieldName("id")
        .dataType(DataType.Int64)
        .isPrimaryKey(true)
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("embedding")
        .dataType(DataType.FloatVector)
        .dimension(4)
        // highlight-next-line
        .isNullable(true)
        .build());

client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(schema)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
    "github.com/milvus-io/milvus/client/v3/column"
    "github.com/milvus-io/milvus/client/v3/index"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

schema := entity.NewSchema()
schema.WithField(entity.NewField().
    WithName("id").
    WithDataType(entity.FieldTypeInt64).
    WithIsPrimaryKey(true),
).WithField(entity.NewField().
    WithName("embedding").
    WithDataType(entity.FieldTypeFloatVector).
    WithDim(4).
    // highlight-next-line
    WithNullable(true),
)

err = client.CreateCollection(ctx,
    milvusclient.NewCreateCollectionOption("my_collection", schema))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::error::Result;
use milvus::v2::prelude::*;
use serde_json::json;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let schema = CollectionSchema::new()
    .add_field(
        FieldSchema::new()
            .name("id")
            .data_type(DataType::Int64)
            .primary_key(true),
    )
    .add_field(
        FieldSchema::new()
            .name("embedding")
            .data_type(DataType::FloatVector)
            .dimension(4)
            // highlight-next-line
            .nullable(true),
    );

client.create_collection(
    CreateCollectionRequest::builder()
        .collection_name("my_collection")
        .schema(schema)
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <memory>
#include <vector>

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField(milvus::FieldSchema("id", milvus::DataType::INT64).WithPrimaryKey(true));
schema->AddField(milvus::FieldSchema("embedding", milvus::DataType::FLOAT_VECTOR).WithDimension(4).WithNullable(true));

status = client->CreateCollection(milvus::CreateCollectionRequest()
                                    .WithCollectionName("my_collection")
                                    .WithCollectionSchema(schema));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from '@zilliz/milvus2-sdk-node';
import { DataType } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({
  address: 'YOUR_CLUSTER_ENDPOINT',
  token: 'YOUR_CLUSTER_TOKEN'
});

await client.createCollection({
  collection_name: 'my_collection',
  fields: [
    {
      name: 'id',
      data_type: DataType.Int64,
      is_primary_key: true
    },
    {
      name: 'embedding',
      data_type: DataType.FloatVector,
      dim: 4,
      // highlight-next-line
      nullable: true // Enable the nullable attribute; defaults to false
    }
  ]
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

var client = new MilvusClientV2(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

// Define schema fields
var schema = new CollectionSchema { Name = "my_collection" };
schema.Fields.Add(new FieldSchema("id", DataType.Int64, isPrimaryKey: true)); // Primary field
schema.Fields.Add(new FieldSchema("embedding", DataType.FloatVector) { Dimension = 4, Nullable = true }); // Enable the nullable attribute; defaults to false

await client.CreateCollectionAsync(new CreateCollectionReq { CollectionName = "my_collection", Schema = schema });
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/create" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "my_collection",
    "schema": {
      "autoID": false,
      "fields": [
        {
          "fieldName": "id",
          "dataType": "Int64",
          "isPrimary": true
        },
        {
          "fieldName": "embedding",
          "dataType": "FloatVector",
          "elementTypeParams": {
            "dim": 4
          },
          "nullable": true
        }
      ]
    }
  }'
```

</TabItem>
</Tabs>

在此 Schema 中：

- `embedding` 字段被显式启用 `nullable` 属性。

- Entity 可以在插入期间省略 `embedding` 字段，或为其赋值 `NULL`。

- 是否允许 `NULL` 值的决定在 Collection 创建时固定。

为便于说明，以下示例重点介绍启用 `nullable` 属性的向量字段（`embedding`）。为标量字段启用 `nullable` 属性是可选的，并不是完成本指南后续步骤的前提。

<details>

<summary>可选：为标量字段启用 nullable 属性</summary>

标量字段也可以启用同一个 `nullable` 属性，并在写入期间遵循相同规则。例如：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
schema.add_field(
    field_name="age",
    datatype=DataType.INT64,
    # highlight-next-line
    nullable=True,
)
```

</TabItem>

<TabItem value='java'>

```java
schema.addField(AddFieldReq.builder()
        .fieldName("age")
        .dataType(DataType.Int64)
        // highlight-next-line
        .isNullable(true)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
schema.WithField(entity.NewField().
    WithName("age").
    WithDataType(entity.FieldTypeInt64).
    // highlight-next-line
    WithNullable(true),
)
```

</TabItem>

<TabItem value='rust'>

```rust
let schema = schema.add_field(
    FieldSchema::new()
        .name("age")
        .data_type(DataType::Int64)
        // highlight-next-line
        .nullable(true),
);
```

</TabItem>

<TabItem value='c++'>

```c++
schema->AddField(milvus::FieldSchema("age", milvus::DataType::INT64).WithNullable(true));
```

</TabItem>

<TabItem value='javascript'>

```javascript
const ageField = {
  name: 'age',
  data_type: DataType.Int64,
  // highlight-next-line
  nullable: true
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
schema.Fields.Add(new FieldSchema("age", DataType.Int64) { Nullable = true });
```

</TabItem>

<TabItem value='bash'>

```bash
{
  "fieldName": "age",
  "dataType": "Int64",
  "nullable": true
}
```

</TabItem>
</Tabs>

</details>

## 缺失值或 NULL 值的插入行为\{#insert-behavior-with-missing-or-null-values}

字段在 Collection Schema 中启用 `nullable` 属性后，Zilliz Cloud 允许在数据写入期间缺失该字段值，或显式将其设置为 `NULL`。

以下示例向前面创建的 Collection 插入 3 个 Entity，展示不同输入情况：

<NextChannel action="exclude">

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
data = [
    {
        "id": 1,
        "embedding": [0.1, 0.2, 0.3, 0.4],
    },
    {
        "id": 2,
        "embedding": None,   # Explicitly set to NULL
    },
    {
        "id": 3,             # Field omitted → stored as NULL
    },
]

client.insert(
    collection_name="my_collection",
    data=data,
)
```

</TabItem>

<TabItem value='java'>

```java
Gson gson = new Gson();

JsonObject row1 = new JsonObject();
row1.addProperty("id", 1);
row1.add("embedding", gson.toJsonTree(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f)));

JsonObject row2 = new JsonObject();
row2.addProperty("id", 2);
row2.add("embedding", JsonNull.INSTANCE); // Explicitly set to NULL

JsonObject row3 = new JsonObject();
row3.addProperty("id", 3); // Field omitted; stored as NULL

List<JsonObject> data = Arrays.asList(row1, row2, row3);

client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(data)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
embeddingCol, err := column.NewNullableColumnFloatVector(
    "embedding",
    4,
    [][]float32{{0.1, 0.2, 0.3, 0.4}},
    []bool{true, false, false},
)
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

_, err = client.Insert(ctx, milvusclient.NewColumnBasedInsertOption(
    "my_collection",
    column.NewColumnInt64("id", []int64{1, 2, 3}),
    embeddingCol,
))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
let rows = vec![
    json!({"id": 1, "embedding": [0.1, 0.2, 0.3, 0.4]}),
    json!({"id": 2, "embedding": None::<Vec<f32>>}),
    json!({"id": 3}),
];

client.insert(
    InsertRequest::builder()
        .collection_name("my_collection")
        .rows(rows)
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::EntityRows data = {
    {{"id", 1}, {"embedding", std::vector<float>{0.1, 0.2, 0.3, 0.4}}},
    {{"id", 2}, {"embedding", nullptr}},
    {{"id", 3}},
};

milvus::InsertResponse insert_response;
status = client->Insert(milvus::InsertRequest()
                            .WithCollectionName("my_collection")
                            .WithRowsData(std::move(data)),
                        insert_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const data = [
  {
    id: 1,
    embedding: [0.1, 0.2, 0.3, 0.4]
  },
  {
    id: 2,
    embedding: null // Explicitly set to NULL
  },
  {
    id: 3 // Field omitted; stored as NULL
  }
];

await client.insert({
  collection_name: 'my_collection',
  data
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
var data = new List<IDictionary<string, object?>>
{
    new Dictionary<string, object?> { ["id"] = 1L, ["embedding"] = new[] { 0.1f, 0.2f, 0.3f, 0.4f } },
    new Dictionary<string, object?> { ["id"] = 2L, ["embedding"] = null },   // Explicitly set to NULL
    new Dictionary<string, object?> { ["id"] = 3L },                         // Field omitted; stored as NULL
};

await client.InsertAsync(new InsertReq
{
    CollectionName = "my_collection",
    RowsData = data
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/insert" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "my_collection",
    "data": [
      {
        "id": 1,
        "embedding": [0.1, 0.2, 0.3, 0.4]
      },
      {
        "id": 2,
        "embedding": null
      },
      {
        "id": 3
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
data = [
    {
        "id": 1,
        "embedding": [0.1, 0.2, 0.3, 0.4],
    },
    {
        "id": 2,
        "embedding": None,  # Explicitly set to NULL
    },
    {
        "id": 3,  # Field omitted → stored as NULL
    },
]

client.insert(
    collection_name="my_collection",
    data=data,
)
```

</TabItem>

<TabItem value='java'>

```java
import com.google.gson.Gson;
import com.google.gson.JsonNull;
import com.google.gson.JsonObject;
import io.milvus.v2.service.vector.request.InsertReq;

import java.util.Arrays;
import java.util.List;

Gson gson = new Gson();

JsonObject row1 = new JsonObject();
row1.addProperty("id", 1);
row1.add("embedding", gson.toJsonTree(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f)));

JsonObject row2 = new JsonObject();
row2.addProperty("id", 2);
row2.add("embedding", JsonNull.INSTANCE); // Explicitly set to NULL

JsonObject row3 = new JsonObject();
row3.addProperty("id", 3); // Field omitted; stored as NULL

List<JsonObject> data = Arrays.asList(row1, row2, row3);

client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(data)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Assumes `client` is the Zilliz Cloud client from the Go schema example above.
ctx := context.Background()

rows := []any{
    map[string]any{"id": int64(1), "embedding": []float32{0.1, 0.2, 0.3, 0.4}},
    map[string]any{"id": int64(2), "embedding": nil},
    map[string]any{"id": int64(3)},
}

_, err := client.Insert(ctx, milvusclient.NewRowBasedInsertOption("my_collection", rows...))
if err != nil {
    fmt.Println(err.Error())
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let rows = vec![
    json!({"id": 1, "embedding": [0.1, 0.2, 0.3, 0.4]}),
    json!({"id": 2, "embedding": None::<Vec<f32>>}),
    json!({"id": 3}),
];

client.insert(
    InsertRequest::builder()
        .collection_name("my_collection")
        .rows(rows)
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <vector>

milvus::EntityRows data = {
    {{"id", 1}, {"embedding", std::vector<float>{0.1, 0.2, 0.3, 0.4}}},
    {{"id", 2}, {"embedding", nullptr}},
    {{"id", 3}},
};

milvus::InsertResponse insert_response;
status = client->Insert(milvus::InsertRequest()
                            .WithCollectionName("my_collection")
                            .WithRowsData(std::move(data)),
                        insert_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const data = [
  { id: 1, embedding: [0.1, 0.2, 0.3, 0.4] },
  { id: 2, embedding: null },
  { id: 3 },
];

await client.insert({
  collection_name: "my_collection",
  data: data,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

var data = new List<IDictionary<string, object?>>
{
    new Dictionary<string, object?> { ["id"] = 1L, ["embedding"] = new[] { 0.1f, 0.2f, 0.3f, 0.4f } },
    new Dictionary<string, object?> { ["id"] = 2L, ["embedding"] = null },   // Explicitly set to NULL
    new Dictionary<string, object?> { ["id"] = 3L },                         // Field omitted; stored as NULL
};

await client.InsertAsync(new InsertReq
{
    CollectionName = "my_collection",
    RowsData = data
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/insert" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --header "Request-Timeout: 10" \
  -d '{
    "collectionName": "my_collection",
    "data": [
      {"id": 1, "embedding": [0.1, 0.2, 0.3, 0.4]},
      {"id": 2, "embedding": null},
      {"id": 3}
    ]
  }'
```

</TabItem>

</Tabs>

</NextChannel>

在此示例中：

- `id = 1` 的 Entity 提供了有效的向量值。

- `id = 2` 的 Entity 显式将 `embedding` 字段赋值为 `NULL`。

- `id = 3` 的 Entity 完全省略 `embedding` 字段；Zilliz Cloud 将其存储为 `NULL`。

## 索引行为\{#index-behavior}

插入数据后，您可以像往常一样在启用 `nullable` 属性的字段上构建索引。区别在于 Zilliz Cloud 在索引构建期间如何处理 `NULL` 值：

- 只有非空值对应的 Entity 会加入索引。

- 具有 `NULL` 值的 Entity 会被跳过，不参与索引构建。

对于启用 `nullable` 属性的向量字段，这意味着只有包含有效向量的 Entity 才能通过向量相似度被搜索到。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Set index parameters
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="embedding",
    index_type="AUTOINDEX",
    metric_type="COSINE",
)

# Create index
client.create_index(
    collection_name="my_collection",
    index_params=index_params,
)

# Load collection for future search operations
client.load_collection(collection_name="my_collection")
```

</TabItem>

<TabItem value='java'>

```java
IndexParam indexParam = IndexParam.builder()
        .fieldName("embedding")
        .indexName("embedding_index")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build();

client.createIndex(CreateIndexReq.builder()
        .collectionName("my_collection")
        .indexParams(Collections.singletonList(indexParam))
        .build());

client.loadCollection(LoadCollectionReq.builder()
        .collectionName("my_collection")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
indexTask, err := client.CreateIndex(ctx, milvusclient.NewCreateIndexOption(
    "my_collection",
    "embedding",
    index.NewAutoIndex(entity.COSINE),
))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

err = indexTask.Await(ctx)
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

loadTask, err := client.LoadCollection(ctx, milvusclient.NewLoadCollectionOption("my_collection"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

err = loadTask.Await(ctx)
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client.create_index(
    CreateIndexRequest::builder()
        .collection_name("my_collection")
        .index_param(
            IndexParam::new()
                .field_name("embedding")
                .index_type(IndexType::AutoIndex)
                .metric_type(MetricType::Cosine),
        )
        .build()?,
).await?;

client.load_collection(
    LoadCollectionRequest::builder()
        .collection_name("my_collection")
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
status = client->CreateIndex(milvus::CreateIndexRequest()
                                .WithCollectionName("my_collection")
                                .AddIndex(milvus::IndexDesc("embedding", "", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE))
                                .WithSync(true));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->LoadCollection(milvus::LoadCollectionRequest()
                                .WithCollectionName("my_collection"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createIndex({
  collection_name: 'my_collection',
  field_name: 'embedding',
  index_type: 'AUTOINDEX',
  metric_type: 'COSINE'
});

await client.loadCollection({
  collection_name: 'my_collection'
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
await client.CreateIndexAsync(new CreateIndexReq
{
    CollectionName = "my_collection",
    Indexes = [new IndexParam("embedding", "embedding_index", IndexType.AutoIndex, MetricType.Cosine)]
});

// Load collection for future search operations
await client.LoadCollectionAsync(new LoadCollectionReq { CollectionName = "my_collection" });
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "${CLUSTER_ENDPOINT}/v2/vectordb/indexes/create" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "my_collection",
    "indexParams": [
      {
        "fieldName": "embedding",
        "indexName": "embedding_index",
        "indexType": "AUTOINDEX",
        "metricType": "COSINE"
      }
    ]
  }'

curl --request POST \
  --url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/load" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "my_collection"
  }'
```

</TabItem>
</Tabs>

此时：

- 具有有效 `embedding` 值的 Entity 已加入索引，并可用于搜索。

- `embedding` 为 `NULL` 的 Entity 仍保留在 Collection 中，但不会加入向量索引。

## 搜索行为\{#search-behavior}

当您在启用 `nullable` 属性的字段上执行搜索操作时，Zilliz Cloud 只会评估搜索所用字段具有非空值的 Entity。向量字段值为 `NULL` 的 Entity 会自动跳过。

对于本示例中启用 `nullable` 属性的 `embedding` 向量字段：

- 只有包含有效向量值的 Entity 会被评估和排序。

- 包含 `NULL` 向量的 Entity 不会导致错误。

- 如果有效向量数量小于请求的 TopK（`limit`），Zilliz Cloud 返回的结果数量可能少于 `limit`。

以下示例在启用 `nullable` 属性的 `embedding` 向量字段上执行向量搜索：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
res = client.search(
    collection_name="my_collection",
    data=[[0.1, 0.2, 0.3, 0.4]],
    anns_field="embedding",
    limit=3,
    output_fields=["embedding"],
)

print(res)
```

</TabItem>

<TabItem value='java'>

```java
SearchResp res = client.search(SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new FloatVec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f))))
        .annsField("embedding")
        .limit(3)
        .outputFields(Collections.singletonList("embedding"))
        .build());

System.out.println(res);
```

</TabItem>

<TabItem value='go'>

```go
query := []float32{0.1, 0.2, 0.3, 0.4}
resultSets, err := client.Search(ctx, milvusclient.NewSearchOption(
    "my_collection",
    3,
    []entity.Vector{entity.FloatVector(query)},
).WithANNSField("embedding").
    WithOutputFields("embedding"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println(resultSets)
```

</TabItem>

<TabItem value='rust'>

```rust
let search_results = client.search(
    SearchRequest::builder()
        .collection_name("my_collection")
        .vector_field("embedding")
        .vectors(SearchVectors::Float(vec![vec![0.1f32, 0.2, 0.3, 0.4]]))
        .output_fields(["embedding"])
        .limit(3)
        .build()?,
).await?;
for result in search_results.results().iter() {
    for row in result.get_output_rows()? {
        println!("{:?}", row);
    }
}
```

</TabItem>

<TabItem value='c++'>

```c++
std::vector<float> query_vector = {0.1, 0.2, 0.3, 0.4};
milvus::SearchResponse search_response;
status = client->Search(milvus::SearchRequest()
                            .WithCollectionName("my_collection")
                            .WithAnnsField("embedding")
                            .WithLimit(3)
                            .AddOutputField("embedding")
                            .AddFloatVector(query_vector),
                        search_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const res = await client.search({
  collection_name: 'my_collection',
  data: [[0.1, 0.2, 0.3, 0.4]],
  anns_field: 'embedding',
  limit: 3,
  output_fields: ['embedding']
});

console.log(res);
```

</TabItem>

<TabItem value='csharp'>

```csharp
var res = await client.SearchAsync(new SearchReq
{
    CollectionName = "my_collection",
    VectorFieldName = "embedding",
    Vectors = new[] { new ReadOnlyMemory<float>(new[] { 0.1f, 0.2f, 0.3f, 0.4f }) },
    Limit = 3,
    Parameters = new SearchParameters { OutputFields = { "embedding" } }
});

Console.WriteLine(res);
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "my_collection",
    "data": [[0.1, 0.2, 0.3, 0.4]],
    "annsField": "embedding",
    "limit": 3,
    "outputFields": ["embedding"]
  }'
```

</TabItem>
</Tabs>

在此搜索中：

- 只有 `embedding` 值非空的 Entity 会作为候选项参与搜索。

- `embedding` 值为 `NULL` 的 Entity 会从评估中排除。

- 返回结果数量取决于 Collection 中有效向量的数量。

## 查询与过滤影响\{#query-filtering-implications}

前面的示例重点介绍向量字段。以下示例说明普通比较条件如何处理标量字段中的 NULL 值。

标量字段可以定义为 `nullable=True`，并遵循与向量字段相同的写入规则。`age > 18` 或 `status == "active"` 这样的普通比较条件不会匹配 NULL 值。要根据受支持字段是否为 NULL 显式筛选实体，请使用 `IS NULL` 或 `IS NOT NULL`。

<NextChannel action="include">

Zilliz Cloud 的过滤表达式遵循 SQL 三值逻辑。谓词的计算结果可以是 `TRUE`、`FALSE` 或 `UNKNOWN`。与 `NULL` 值比较或与缺失的 JSON 键比较时，结果均为 `UNKNOWN`。最终只返回谓词结果为 `TRUE` 的 Entity，结果为 `FALSE` 或 `UNKNOWN` 的 Entity 都会被排除。

</NextChannel>

例如，给定一个启用 `nullable` 属性的标量字段 `age`，以下过滤表达式会选择 `age` 大于 `18` 的 Entity：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
expr = "age > 18"
```

</TabItem>

<TabItem value='java'>

```java
String filter = "age > 18";
```

</TabItem>

<TabItem value='go'>

```go
filter := "age > 18"
```

</TabItem>

<TabItem value='rust'>

```rust
let expr = "age > 18";
```

</TabItem>

<TabItem value='c++'>

```c++
std::string expr = "age > 18";
```

</TabItem>

<TabItem value='javascript'>

```javascript
const filter = 'age > 18';
```

</TabItem>

<TabItem value='csharp'>

```csharp
string filter = "age > 18";
```

</TabItem>

<TabItem value='bash'>

```bash
"filter": "age > 18"
```

</TabItem>
</Tabs>

<NextChannel action="exclude">

`age` 为 `NULL` 的 Entity 会从结果中排除，因为 `NULL` 值不满足过滤条件。

</NextChannel>

<NextChannel action="include">

当 `age` 为 `NULL` 时，`age > 18` 的结果为 `UNKNOWN`，因此该 Entity 不会出现在查询结果中。

</NextChannel>

同样，等值检查也不会匹配 `NULL` 值。例如：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
expr = "status == \"active\""
```

</TabItem>

<TabItem value='java'>

```java
String filter = "status == \"active\"";
```

</TabItem>

<TabItem value='go'>

```go
filter := `status == "active"`
```

</TabItem>

<TabItem value='rust'>

```rust
let expr = "status == \"active\"";
```

</TabItem>

<TabItem value='c++'>

```c++
std::string expr = "status == \"active\"";
```

</TabItem>

<TabItem value='javascript'>

```javascript
const filter = 'status == "active"';
```

</TabItem>

<TabItem value='csharp'>

```csharp
string filter = "status == \"active\"";
```

</TabItem>

<TabItem value='bash'>

```bash
"filter": "status == \"active\""
```

</TabItem>
</Tabs>

`status` 为 `NULL` 的 Entity 会从结果中排除。

该属性支持标量和向量字段；对于 StructArray Field，行级 nullable 设置在父 Field 上，子字段还可以通过 `nullable=True`（标量/向量）或 `element_nullable=True`（array）允许元素级 null。

<NextChannel action="include">

对谓词取反不会使 NULL 值得到匹配。`NOT UNKNOWN` 仍会求值为 UNKNOWN，因此诸如 `!=` 和 `not in` 这样的取反谓词不会返回值为 NULL 或 JSON 键缺失的 Entity。例如，过滤条件 `metadata["k"] not in ["a", "b"]` 不会匹配其 `metadata` 字段缺少 `k` 键的 Entity：成员判断求值为 UNKNOWN，而对 UNKNOWN 取反仍为 UNKNOWN。

UNKNOWN 不仅适用于可空标量字段：[ARRAY 字段中的可空元素](./use-array-fields#nullable-elements-in-array-fields) 和 [元素级谓词中的 NULL 值](./struct-array-filtering#null-values-in-element-level-predicates) 描述了如何对 null ARRAY 元素和 null StructArray 子字段值进行求值。

## ARRAY 字段的元素级可空性\{#element-level-nullability-for-array-fields}

在兼容 Milvus v3.0.x 的集群上，除了行级 `nullable` 之外，顶层单层标量 `ARRAY` 字段可以设置 `element_nullable=True`（PyMilvus v3.0.3 及更高版本中为 `element_nullable=True`，Go SDK 中为 `WithElementNullable(true)`，RESTful API v2 中为 `"elementNullable": true`），以允许非 null 数组内的单个元素为 `NULL`。

`nullable` 和 `element_nullable` 独立配置：

| `nullable` | `element_nullable` | 行为 |
| --- | --- | --- |
| `True` | `False` | 整个数组字段可以为 `NULL` 或被省略；非 null 数组内的元素不能为 `NULL`。 |
| `False` | `True` | 每个 Entity 必须提供非 null 数组，并且数组内的单个元素可以为 `NULL`（例如，`[10, None, 30]`）。 |
| `True` | `True` | 整个数组字段和非 null 数组内的单个元素都可以为 `NULL`。 |

当 `element_nullable=True` 时，null 行（`None` / `null`）、空数组（`[]`）以及包含 null 元素的数组（`[None]` / `[null]`）是不同的状态，并且 `max_capacity` 会统计包括 null 元素在内的所有逻辑槽位。`ARRAY_APPEND` / `ARRAY_REMOVE` 部分更新操作符不支持用于 `element_nullable=True` 数组字段，标量索引也不支持在这些字段上使用（这些字段上的元素级过滤条件始终会针对原始数据求值）。有关 Schema 示例、`PATH_REPLACE`、过滤语义、批量导入和限制，请参阅 [ARRAY 字段中的可空元素](./use-array-fields#nullable-elements-in-array-fields)。

</NextChannel>

## 适用规则\{#applicable-rules}

如果字段同时配置了 `nullable` 和 `default_value`，以下规则决定 Zilliz Cloud 在插入时如何处理 `NULL` 输入或缺失字段值。

| Nullable | Default Value | 用户输入 | 结果 |
| --- | --- | --- | --- |
| ✅ | ✅（非 `NULL`） | `NULL` 或省略 | 使用默认值 |
| ✅ | ❌ | `NULL` 或省略 | 存储为 `NULL` |
| ❌ | ✅（非 `NULL`） | `NULL` 或省略 | 使用默认值 |
| ❌ | ❌ | `NULL` 或省略 | 抛出错误 |
| ❌ | ✅（`NULL`） | `NULL` 或省略 | 抛出错误 |

关键结论：

- 当字段具有非 `NULL` 默认值时，无论是否启用 `nullable`，都会使用该默认值。

- 当 `nullable=True` 但未设置默认值时，字段存储为 `NULL`。

- 当 `nullable=False` 且未设置默认值时，插入失败并报错。

- 在非可空字段上设置 `NULL` 默认值无效，并会导致错误。
