---
title: "ARRAY フィールド | BYOC"
slug: /use-array-fields
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ARRAY フィールドは、同じデータ型の要素からなる順序付きセットを格納します。ARRAY フィールドがデータを格納する例は次のとおりです。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-use-array-fields
sidebar_label: "ARRAY"
sidebar_position: 10
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/schema/array_data_type.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# ARRAY フィールド

ARRAY フィールドは、同じデータ型の要素からなる順序付きリストを格納します。

ARRAY フィールドがデータを格納する方法の例は次のとおりです。

```json
{
  "tags": ["pop", "rock", "classic"],
  "ratings": [5, 4, 3]
}
```

## 制限\{#limits}

<NextChannel action="exclude">

- **デフォルト値**: ARRAY フィールドはデフォルト値をサポートしていません。ただし、`nullable` 属性を `True` に設定すると、null 値を許可できます。詳細は、[Nullable & Default](./nullable-fields) を参照してください。

- <strong>データ型:</strong> ARRAY フィールド内のすべての要素は同じデータ型である必要があり、そのデータ型は `element_type` パラメーターで定義されます。`element_type` を `VARCHAR` に設定する場合は、各配列要素に許可される最大バイト数を定義する `max_length` も指定する必要があります。`element_type` には、`JSON` を除き、Zilliz Cloud でサポートされる任意のスカラーデータ型を指定できます。`element_type=STRUCT` の場合は、StructArray フィールドを使用して `struct_schema` を指定します。詳細は、[StructArray](./create-struct-array) を参照してください。トップレベルの ARRAY フィールドはベクトルまたはネストされた配列を保持できず、その要素を個別に null にすることもできません。これらの形式は、StructArray フィールド内のサブフィールドでのみ使用できます。


- **配列の容量**: ARRAY フィールド内の要素数は、`max_capacity` で指定された、ARRAY の作成時に定義される最大容量以下である必要があります。値は 0 より大きく、デフォルト値が **4096** の `proxy.maxArrayCapacity` を超えてはなりません。

- **テキストマッチ**: `TEXT_MATCH`、`TEXT_MATCH_FUZZY`、`PHRASE_MATCH` は `VARCHAR` および `TEXT` フィールドのみをサポートしています。これらを ARRAY フィールドに適用すると、エラーが返されます。`enable_analyzer` と `enable_match` は ARRAY フィールドには影響しません。テキストマッチの詳細については、[テキストマッチ](./text-match) を参照してください。

- **文字列の扱い**: ARRAY フィールドの文字列値は、意味的なエスケープや変換を行わずにそのまま格納されます。たとえば、`'a"b'`、`"a'b"`、`'a\'b'`、`"a\"b"` は入力どおりに格納されますが、`'a'b'` と `"a"b"` は無効な値と見なされます。

</NextChannel>

<NextChannel action="include">

- **デフォルト値**: ARRAY フィールドはデフォルト値をサポートしていません。ただし、配列フィールド全体を `NULL` にできるようにするには `nullable=True` を、非 NULL の配列内の個々の要素を `NULL` にできるようにするには `element_nullable=True` を設定できます。詳細は、[NULL 許容フィールド](./nullable-fields) と [ARRAY フィールドの NULL 許容要素](#nullable-elements-in-array-fields) を参照してください。

- <strong>データ型:</strong> ARRAY フィールド内のすべての要素は同じデータ型である必要があり、そのデータ型は `element_type` パラメーターで定義されます。`element_type` を `VARCHAR` に設定する場合は、各配列要素に許可される最大バイト数を定義する `max_length` も指定する必要があります。`element_type` には、`JSON` を除き、Zilliz Cloud でサポートされる任意のスカラーデータ型を指定できます。`element_type=STRUCT` の場合は、StructArray フィールドを使用して `struct_schema` を指定します。詳細は、[StructArray](./create-struct-array) を参照してください。トップレベルの ARRAY フィールドはベクトルまたはネストされた配列を保持できません。Milvus v3.0.x と互換性のあるクラスターでは、単一レベルのスカラー `ARRAY` フィールドは NULL 要素を許容できます。フィールドを作成するときに `element_nullable=True` を設定します。

- **配列の容量**: ARRAY フィールド内の要素数は、`max_capacity` で指定された、ARRAY の作成時に定義される最大容量以下である必要があります。値は 0 より大きく、デフォルト値が **4096** の `proxy.maxArrayCapacity` を超えてはなりません。

- **テキストマッチ**: `TEXT_MATCH`、`TEXT_MATCH_FUZZY`、`PHRASE_MATCH` は `VARCHAR` および `TEXT` フィールドのみをサポートしています。これらを ARRAY フィールドに適用すると、エラーが返されます。`enable_analyzer` と `enable_match` は ARRAY フィールドには影響しません。テキストマッチの詳細については、[テキストマッチ](./text-match) を参照してください。
- **NULL 許容要素（`element_nullable`）**:
  - `element_nullable` は単一レベルのスカラー `ARRAY` フィールドに適用され、フィールドレベルの `nullable` とは独立して設定されます。フィールドの作成時に設定した後は、`element_nullable` を変更できません。Milvus v3.0.x 以降と互換性のあるクラスターが必要です。
  - `element_nullable=True` の `ARRAY` フィールドにはスカラーインデックスを作成しないでください。このようなフィールドのスカラーインデックスはサポートされていません。これらのフィールドに対するフィルターは生データに対して評価されます（`ratings[0]` などの添字述語はスカラーインデックスを決して使用しません）。また、このようなフィールドのインデックスは NULL 要素を追跡しません。
  - `ARRAY_APPEND` および `ARRAY_REMOVE` の部分更新演算子は、`element_nullable=True` の `ARRAY` フィールドではサポートされていません。このようなリクエストは拒否されます。代わりに `PATH_REPLACE` またはフィールド全体の置換を使用してください。
  - 要素の NULL を許容する `ARRAY` フィールドには Storage V2 または V3（Storage V1 は不可）が必要です。Storage V3（`common.storage.useLoonFFI`）で growing-source flush（`common.storage.enableGrowingSourceFlush`）が有効な場合はサポートされず、外部コレクションでもサポートされていません。
- **文字列の扱い**: ARRAY フィールドの文字列値は、意味的なエスケープや変換を行わずにそのまま格納されます。たとえば、`'a"b'`、`"a'b"`、`'a\'b'`、`"a\"b"` は入力どおりに格納されますが、`'a'b'` と `"a"b"` は無効な値と見なされます。

</NextChannel>

## ARRAY フィールドを追加する\{#add-array-field}

コレクションスキーマに ARRAY フィールドを追加するには、次のパラメーターを設定します。

1. フィールドのデータ型を `ARRAY` に設定します。

1. `element_type` に、要素の共通データ型を設定します。

1. `max_capacity` を、要素の最大数に設定します。

ARRAY フィールドを含むコレクションスキーマを定義する方法は次のとおりです。

<Admonition type="info" icon="📘" title="Notes">

スキーマで定義されていないフィールドを挿入するには、[動的フィールド](./enable-dynamic-field) を有効にします。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Import necessary libraries
from pymilvus import MilvusClient, DataType

# Define server address
SERVER_ADDR = "YOUR_CLUSTER_ENDPOINT"

# Create a MilvusClient instance
client = MilvusClient(uri=SERVER_ADDR)

# Define the collection schema
schema = client.create_schema(
    auto_id=False,
    enable_dynamic_field=True,
)

# Add `tags` and `ratings` ARRAY fields with nullable=True
schema.add_field(field_name="tags", datatype=DataType.ARRAY, element_type=DataType.VARCHAR, max_capacity=10, max_length=65535, nullable=True)
schema.add_field(field_name="ratings", datatype=DataType.ARRAY, element_type=DataType.INT64, max_capacity=5, nullable=True)
schema.add_field(field_name="pk", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="embedding", datatype=DataType.FLOAT_VECTOR, dim=3)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .build());

CreateCollectionReq.CollectionSchema schema = client.createSchema();
schema.setEnableDynamicField(true);

schema.addField(AddFieldReq.builder()
        .fieldName("tags")
        .dataType(DataType.Array)
        .elementType(DataType.VarChar)
        .maxCapacity(10)
        .maxLength(65535)
        .isNullable(true)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("ratings")
        .dataType(DataType.Array)
        .elementType(DataType.Int64)
        .maxCapacity(5)
        .isNullable(true)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("pk")
        .dataType(DataType.Int64)
        .isPrimaryKey(true)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("embedding")
        .dataType(DataType.FloatVector)
        .dimension(3)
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
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: milvusAddr,
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

schema := entity.NewSchema().WithDynamicFieldEnabled(true)
schema.WithField(entity.NewField().
    WithName("tags").
    WithDataType(entity.FieldTypeArray).
    WithElementType(entity.FieldTypeVarChar).
    WithMaxCapacity(10).
    WithMaxLength(65535).
    WithNullable(true),
).WithField(entity.NewField().
    WithName("ratings").
    WithDataType(entity.FieldTypeArray).
    WithElementType(entity.FieldTypeInt64).
    WithMaxCapacity(5).
    WithNullable(true),
).WithField(entity.NewField().
    WithName("pk").
    WithDataType(entity.FieldTypeInt64).
    WithIsPrimaryKey(true),
).WithField(entity.NewField().
    WithName("embedding").
    WithDataType(entity.FieldTypeFloatVector).
    WithDim(3),
)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::error::Result;
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let schema = CollectionSchema::new()
    .enable_dynamic_field(true)
    .add_field(
        FieldSchema::new()
            .name("tags")
            .data_type(DataType::Array)
            .element_type(DataType::VarChar)
            .max_capacity(10)
            .max_length(65535)
            .nullable(true),
    )
    .add_field(
        FieldSchema::new()
            .name("ratings")
            .data_type(DataType::Array)
            .element_type(DataType::Int64)
            .max_capacity(5)
            .nullable(true),
    )
    .add_field(
        FieldSchema::new()
            .name("pk")
            .data_type(DataType::Int64)
            .primary_key(true),
    )
    .add_field(
        FieldSchema::new()
            .name("embedding")
            .data_type(DataType::FloatVector)
            .dimension(3),
    );
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <memory>

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField(milvus::FieldSchema("tags", milvus::DataType::ARRAY)
                                    .WithMaxCapacity(10)
                                    .WithElementType(milvus::DataType::VARCHAR)
                                    .WithMaxLength(65535)
                                    .WithNullable(true));
schema->AddField(milvus::FieldSchema("ratings", milvus::DataType::ARRAY)
                                    .WithMaxCapacity(5)
                                    .WithElementType(milvus::DataType::INT64)
                                    .WithNullable(true));
schema->AddField(milvus::FieldSchema("pk", milvus::DataType::INT64).WithPrimaryKey(true));
schema->AddField(milvus::FieldSchema("embedding", milvus::DataType::FLOAT_VECTOR).WithDimension(3));
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT", token: "YOUR_CLUSTER_TOKEN" });

const schema = [
    {
        name: "tags",
        data_type: DataType.Array,
        element_type: DataType.VarChar,
        max_capacity: 10,
        max_length: 65535,
        nullable: true
    },
    {
        name: "ratings",
        data_type: DataType.Array,
        element_type: DataType.Int64,
        max_capacity: 5,
        nullable: true
    },
    {
        name: "pk",
        data_type: DataType.Int64,
        is_primary_key: true
    },
    {
        name: "embedding",
        data_type: DataType.FloatVector,
        dim: 3
    }
];
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Types;

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    ApiKey = "YOUR_CLUSTER_TOKEN"
});

// Define the collection schema
CollectionSchema schema = new()
{
    EnableDynamicFields = true,
    Fields =
    {
        // Add `tags` and `ratings` ARRAY fields with nullable=True
        new FieldSchema("tags", DataType.Array) { ElementDataType = DataType.VarChar, MaxCapacity = 10, MaxLength = 65535, Nullable = true },
        new FieldSchema("ratings", DataType.Array) { ElementDataType = DataType.Int64, MaxCapacity = 5, Nullable = true },
        new FieldSchema("pk", DataType.Int64, isPrimaryKey: true),
        new FieldSchema("embedding", DataType.FloatVector) { Dimension = 3 }
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
export arrayField1='{
    "fieldName": "tags",
    "dataType": "Array",
    "elementDataType": "VarChar",
    "elementTypeParams": {
        "max_capacity": 10,
        "max_length": 65535
    },
    "nullable": true
}'

export arrayField2='{
    "fieldName": "ratings",
    "dataType": "Array",
    "elementDataType": "Int64",
    "elementTypeParams": {
        "max_capacity": 5
    },
    "nullable": true
}'

export pkField='{
    "fieldName": "pk",
    "dataType": "Int64",
    "isPrimary": true
}'

export vectorField='{
    "fieldName": "embedding",
    "dataType": "FloatVector",
    "elementTypeParams": {
        "dim": 3
    }
}'

export schema="{
    \"autoID\": false,
    \"enableDynamicField\": true,
    \"fields\": [
        $arrayField1,
        $arrayField2,
        $pkField,
        $vectorField
    ]
}"
```

</TabItem>

</Tabs>

## インデックスパラメーターを設定する\{#set-index-params}

ベクトルフィールドにはインデックスが必要ですが、スカラーインデックスは任意です。この例では、`embedding` と `tags` に `AUTOINDEX` を指定します。ARRAY インデックスの明示的な選択肢とフィルターのサポートについては、[ARRAY インデックスのサポート](#Array-index-support) を参照してください。

<Admonition type="info" icon="📘" title="Notes">

> スカラーインデックス（`AUTOINDEX` を含む）は、再帰的な ARRAY フィールドや、NULL 許容の要素を持つ配列をサポートしていません。通常の ARRAY フィールドのフィルターについては [配列インデックスのサポート](./use-array-fields#Array-index-support) を、サブフィールドのルールについては [StructArray フィールドのインデックス](./index-struct-array#create-scalar-indexes) を参照してください。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Set index params
index_params = client.prepare_index_params()

# Index `tags` with AUTOINDEX
index_params.add_index(
    field_name="tags",
    index_type="AUTOINDEX",
    index_name="tags_index"
)

# Index `embedding` with AUTOINDEX and specify similarity metric type
index_params.add_index(
    field_name="embedding",
    index_type="AUTOINDEX",  # Use automatic indexing to simplify complex index settings
    metric_type="COSINE"  # Specify similarity metric type, options include L2, COSINE, or IP
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import java.util.*;

List<IndexParam> indexes = new ArrayList<>();
indexes.add(IndexParam.builder()
        .fieldName("tags")
        .indexName("tags_index")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .build());

indexes.add(IndexParam.builder()
        .fieldName("embedding")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "github.com/milvus-io/milvus/client/v3/entity"

    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

indexOpt1 := milvusclient.NewCreateIndexOption("my_collection", "tags", index.NewAutoIndex(entity.COSINE)).WithIndexName("tags_index")
indexOpt2 := milvusclient.NewCreateIndexOption("my_collection", "embedding", index.NewAutoIndex(entity.COSINE))
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let tags_index = IndexParam::new()
    .field_name("tags")
    .index_name("tags_index")
    .index_type(IndexType::AutoIndex);

let embedding_index = IndexParam::new()
    .field_name("embedding")
    .index_type(IndexType::AutoIndex)
    .metric_type(MetricType::Cosine);
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <vector>

std::vector<milvus::IndexDesc> indexes = {
    milvus::IndexDesc("tags", "tags_index", milvus::IndexType::AUTOINDEX),
    milvus::IndexDesc("embedding", "", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE)
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { IndexType, MetricType } from "@zilliz/milvus2-sdk-node";

const indexParams = [{
    index_name: 'tags_index',
    field_name: 'tags',
    index_type: IndexType.AUTOINDEX
}, {
    field_name: 'embedding',
    index_type: IndexType.AUTOINDEX,
    metric_type: MetricType.COSINE
}];
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

// Set index params
IndexParam[] indexes =
[
    // Index `tags` with AUTOINDEX
    new IndexParam("tags", "tags_index", IndexType.AutoIndex),
    // Index `embedding` with AUTOINDEX and specify similarity metric type
    new IndexParam("embedding", null, IndexType.AutoIndex, MetricType.Cosine)
];
```

</TabItem>

<TabItem value='bash'>

```bash
export indexParams='[
        {
            "fieldName": "tags",
            "indexName": "tags_index",
            "indexType": "AUTOINDEX"
        },
        {
            "fieldName": "embedding",
            "metricType": "COSINE",
            "indexType": "AUTOINDEX"
        }
    ]'
```

</TabItem>

</Tabs>

<a id="array-index-support"></a>

<details id="Array-index-support">
<summary><strong>ARRAY インデックスのサポート：インデックスタイプと高速化されるフィルター</strong></summary>

通常の ARRAY フィールドに対するスカラーインデックスは、その要素にインデックスを作成します。次の明示的なインデックスタイプから選択してください。

| 要素のデータ型 | 明示的なインデックスタイプ |
| --- | --- |
| `BOOL`, `INT8`, `INT16`, `INT32`, `INT64`, `VARCHAR` | `INVERTED`, `BITMAP` |
| `FLOAT`, `DOUBLE` | `INVERTED` |

`AUTOINDEX` を指定することもできます。ARRAY のデフォルトのインデックス選択については、[スカラーインデックス](./scalar-index-overview#autoindex-behavior) を参照してください。

次のフィルターでは、要件を満たす配列インデックスを使用できます。

| フィルター | インデックスの動作 |
| --- | --- |
| `ARRAY_CONTAINS`, `ARRAY_CONTAINS_ANY`, `ARRAY_CONTAINS_ALL` | `INVERTED`、`BITMAP`、または要件を満たす自動選択では、位置に関係なく要素を検索できます。 |
| Boolean、整数、または VARCHAR の配列に対する配列全体の `==` または `!=` | `INVERTED` は候補を検索し、元の配列で順序と長さを確認できます。`BITMAP` はこの候補パスには対応していません。 |
| 浮動小数点配列に対する配列全体の比較 | スキャンにフォールバックします。 |
| `tags[0]` などの要素アクセス、または配列の長さ | 要素のメンバーシップインデックスは、これらの操作にインデックス検索を提供しません。 |

式の構文については、[ARRAY Operators](./array-filtering-operators) を参照してください。

</details>

## コレクションを作成する\{#create-collection}

スキーマとインデックスを定義したら、ARRAY フィールドを含むコレクションを作成します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.create_collection(
    collection_name="my_collection",
    schema=schema,
    index_params=index_params
)

# Load the collection into memory before performing searches and queries
client.load_collection(collection_name="my_collection")
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;

CreateCollectionReq requestCreate = CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(schema)
        .indexParams(indexes)
        .build();
client.createCollection(requestCreate);

client.loadCollection(LoadCollectionReq.builder()
        .collectionName("my_collection")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "fmt"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("my_collection", schema).
    WithIndexOptions(indexOpt1, indexOpt2))
if err != nil {
    fmt.Println(err.Error())
    // handle err
}

_, err = client.LoadCollection(ctx, milvusclient.NewLoadCollectionOption("my_collection"))
if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

client.create_collection(
    CreateCollectionRequest::builder()
        .collection_name("my_collection")
        .schema(schema)
        .build()?,
).await?;

// Rust creates indexes with separate create_index calls after creating the collection
client.create_index(
    CreateIndexRequest::builder()
        .collection_name("my_collection")
        .index_param(tags_index)
        .index_param(embedding_index)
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

```cpp
status = client->CreateCollection(milvus::CreateCollectionRequest()
                                    .WithCollectionName("my_collection")
                                    .WithIndexes(std::move(indexes))
                                    .WithCollectionSchema(schema));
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
await client.createCollection({
    collection_name: "my_collection",
    schema: schema,
    index_params: indexParams
});

await client.loadCollection({
    collection_name: "my_collection"
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Collection;

await client.CreateCollectionAsync(new CreateCollectionReq
{
    CollectionName = "my_collection",
    Schema = schema,
    Indexes = indexes
});

// Load the collection into memory before performing searches and queries
await client.LoadCollectionAsync(new LoadCollectionReq
{
    CollectionName = "my_collection"
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d "{
    \"collectionName\": \"my_collection\",
    \"schema\": $schema,
    \"indexParams\": $indexParams
}"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/load" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection"
}'
```

</TabItem>

</Tabs>

## データを挿入する\{#insert-data}

コレクションを作成したら、ARRAY フィールドを含むデータを挿入できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Sample data
data = [
  {
      "tags": ["pop", "rock", "classic"],
      "ratings": [5, 4, 3],
      "pk": 1,
      "embedding": [0.12, 0.34, 0.56]
  },
  {
      "tags": None,  # Entire ARRAY is null
      "ratings": [4, 5],
      "pk": 2,
      "embedding": [0.78, 0.91, 0.23]
  },
  {  # The tags field is completely missing
      "ratings": [9, 5],
      "pk": 3,
      "embedding": [0.18, 0.11, 0.23]
  }
]

client.insert(
    collection_name="my_collection",
    data=data
)
```

</TabItem>

<TabItem value='java'>

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.response.InsertResp;

List<JsonObject> rows = new ArrayList<>();
Gson gson = new Gson();
rows.add(gson.fromJson("{\"tags\": [\"pop\", \"rock\", \"classic\"], \"ratings\": [5, 4, 3], \"pk\": 1, \"embedding\": [0.12, 0.34, 0.56]}", JsonObject.class));
rows.add(gson.fromJson("{\"tags\": null, \"ratings\": [4, 5], \"pk\": 2, \"embedding\": [0.78, 0.91, 0.23]}", JsonObject.class));
rows.add(gson.fromJson("{\"ratings\": [9, 5], \"pk\": 3, \"embedding\": [0.18, 0.11, 0.23]}", JsonObject.class));

InsertResp insertR = client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "github.com/milvus-io/milvus/client/v3/column"
)

column1 := column.NewColumnVarCharArray("tags", [][]string{{"pop", "rock", "classic"}})
column1.SetNullable(true)
column1.AppendNull()
column1.AppendNull()
column2 := column.NewColumnInt64Array("ratings", [][]int64{{5, 4, 3}, {4, 5}, {9, 5}})

_, err = client.Insert(ctx, milvusclient.NewColumnBasedInsertOption("my_collection").
    WithInt64Column("pk", []int64{1, 2, 3}).
    WithFloatVectorColumn("embedding", 3, [][]float32{
        {0.12, 0.34, 0.56},
        {0.78, 0.91, 0.23},
        {0.18, 0.11, 0.23},
    }).WithColumns(column1, column2))
if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let rows = vec![
    json!({
        "tags": ["pop", "rock", "classic"],
        "ratings": [5, 4, 3],
        "pk": 1,
        "embedding": [0.12, 0.34, 0.56]
    }),
    json!({
        "tags": None::<String>,
        "ratings": [4, 5],
        "pk": 2,
        "embedding": [0.78, 0.91, 0.23]
    }),
    json!({
        "ratings": [9, 5],
        "pk": 3,
        "embedding": [0.18, 0.11, 0.23]
    }),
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
#include <string>
#include <vector>

milvus::EntityRows data = {{{"pk", 1}, {"tags", std::vector<std::string>{"pop", "rock", "classic"}}, {"ratings", std::vector<int64_t>{5, 4, 3}}, {"embedding", std::vector<float>{0.12, 0.34, 0.56}}},
                           {{"pk", 2}, {"tags", nullptr}, {"ratings", std::vector<int64_t>{4, 5}}, {"embedding", std::vector<float>{0.78, 0.91, 0.23}}},
                           {{"pk", 3}, {"ratings", std::vector<int64_t>{9, 5}}, {"embedding", std::vector<float>{0.18, 0.11, 0.23}}}};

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
        "tags": ["pop", "rock", "classic"],
        "ratings": [5, 4, 3],
        "pk": 1,
        "embedding": [0.12, 0.34, 0.56]
    },
    {
        "tags": null,
        "ratings": [4, 5],
        "pk": 2,
        "embedding": [0.78, 0.91, 0.23]
    },
    {
        "ratings": [9, 5],
        "pk": 3,
        "embedding": [0.18, 0.11, 0.23]
    }
];

await client.insert({
  collection_name: "my_collection",
  data: data,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Dml;

// Sample data
await client.InsertAsync(new InsertReq
{
    CollectionName = "my_collection",
    RowsData =
    [
        new Dictionary<string, object?> { ["tags"] = new[] { "pop", "rock", "classic" }, ["ratings"] = new long[] { 5, 4, 3 }, ["pk"] = 1L, ["embedding"] = new[] { 0.12f, 0.34f, 0.56f } },
        new Dictionary<string, object?> { ["tags"] = null, ["ratings"] = new long[] { 4, 5 }, ["pk"] = 2L, ["embedding"] = new[] { 0.78f, 0.91f, 0.23f } }, // Entire ARRAY is null
        new Dictionary<string, object?> { ["ratings"] = new long[] { 9, 5 }, ["pk"] = 3L, ["embedding"] = new[] { 0.18f, 0.11f, 0.23f } } // The tags field is completely missing
    ]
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
    "data": [
        {
            "tags": ["pop", "rock", "classic"],
            "ratings": [5, 4, 3],
            "pk": 1,
            "embedding": [0.12, 0.34, 0.56]
        },
        {
            "tags": null,
            "ratings": [4, 5],
            "pk": 2,
            "embedding": [0.78, 0.91, 0.23]
        },
        {
            "ratings": [9, 5],
            "pk": 3,
            "embedding": [0.18, 0.11, 0.23]
        }
    ],
    "collectionName": "my_collection"
}'
```

</TabItem>

</Tabs>

<NextChannel action="exclude">

<Admonition type="info" icon="📘" title="Notes">

配列全体を挿入するだけでなく、`ARRAY` フィールドは `upsert` API の `ARRAY_APPEND` および `ARRAY_REMOVE` 部分更新演算子もサポートしています。これらを使用すると、既存の配列の現在値を先に取得することなく、配列に要素を追加したり、一致する要素を削除したりできます。これにより、クライアント側の読み取り・変更・書き込みのパターンを回避できます。詳細は、[Upsert array fields in merge mode](./upsert-entities) を参照してください。

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" icon="📘" title="Notes">

配列全体を挿入するだけでなく、`ARRAY` フィールドは `upsert` API の `ARRAY_APPEND` および `ARRAY_REMOVE` 部分更新演算子もサポートしています。これらを使用すると、既存の配列の現在値を先に取得することなく、配列に要素を追加したり、一致する要素を削除したりできます。これにより、クライアント側の読み取り・変更・書き込みのパターンを回避できます。詳細は、[Upsert array fields in merge mode](./upsert-entities) を参照してください。
</Admonition>

</NextChannel>

## フィルター式を使ったクエリ\{#query-with-filter-expressions}

エンティティを挿入したら、`query` メソッドを使用して、指定したフィルター式に一致するエンティティを取得します。

`tags` が null でないエンティティを取得するには、次のようにします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Query entities where `tags` is not null
filter = 'tags IS NOT NULL'

res = client.query(
    collection_name="my_collection",
    filter=filter,
    output_fields=["tags", "ratings", "pk"]
)

print(res)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import java.util.Arrays;

String filter = "tags IS NOT NULL";
QueryResp resp = client.query(QueryReq.builder()
        .collectionName("my_collection")
        .filter(filter)
        .outputFields(Arrays.asList("tags", "ratings", "pk"))
        .build());

System.out.println(resp.getQueryResults());
```

</TabItem>

<TabItem value='go'>

```go
filter := "tags IS NOT NULL"
rs, err := client.Query(ctx, milvusclient.NewQueryOption("my_collection").
    WithFilter(filter).
    WithOutputFields("tags", "ratings", "pk"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println("pk", rs.GetColumn("pk").FieldData().GetScalars())
fmt.Println("tags", rs.GetColumn("tags").FieldData().GetScalars())
fmt.Println("ratings", rs.GetColumn("ratings").FieldData().GetScalars())
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let query_results = client
    .query(
        QueryRequest::builder()
            .collection_name("my_collection")
            .filter("tags IS NOT NULL")
            .output_fields(["tags", "ratings", "pk"])
            .build()?,
    )
    .await?;
for row in query_results.results().get_output_rows()? {
    println!("{:?}", row);
}
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::QueryResponse query_response;
status = client->Query(milvus::QueryRequest()
                        .WithCollectionName("my_collection")
                        .WithFilter("tags IS NOT NULL")
                        .AddOutputField("tags")
                        .AddOutputField("ratings")
                        .AddOutputField("pk"),
                        query_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::EntityRows output_rows;
status = query_response.Results().OutputRows(output_rows);
for (const auto& row : output_rows) {
    std::cout << "        " << row << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const res = await client.query({
    collection_name: 'my_collection',
    filter: 'tags IS NOT NULL',
    output_fields: ['tags', 'ratings', 'pk']
});

console.log(res);
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Responses.Dql;
using Milvus.Client.V2.Types;

// Query entities where `tags` is not null
string filter = "tags IS NOT NULL";

QueryResp res = await client.QueryAsync(new QueryReq
{
    CollectionName = "my_collection",
    Expression = filter,
    Parameters = new QueryParameters { OutputFields = { "tags", "ratings", "pk" } }
});

Console.WriteLine(res);
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "filter": "tags IS NOT NULL",
    "outputFields": ["tags", "ratings", "pk"]
}'
```

</TabItem>

</Tabs>

`ratings` の最初の要素の値が 4 より大きいエンティティを取得するには、次のようにします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
filter = 'ratings[0] > 4'

res = client.query(
    collection_name="my_collection",
    filter=filter,
    output_fields=["tags", "ratings", "embedding"]
)

print(res)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import java.util.Arrays;

String filter = "ratings[0] > 4";

QueryResp resp = client.query(QueryReq.builder()
        .collectionName("my_collection")
        .filter(filter)
        .outputFields(Arrays.asList("tags", "ratings", "embedding"))
        .build());

System.out.println(resp.getQueryResults());
```

</TabItem>

<TabItem value='go'>

```go
filter = "ratings[0] > 4"
rs, err = client.Query(ctx, milvusclient.NewQueryOption("my_collection").
    WithFilter(filter).
    WithOutputFields("tags", "ratings", "embedding"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println("tags", rs.GetColumn("tags").FieldData().GetScalars())
fmt.Println("ratings", rs.GetColumn("ratings").FieldData().GetScalars())
fmt.Println("embedding", rs.GetColumn("embedding").FieldData().GetVectors())
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let query_results = client
    .query(
        QueryRequest::builder()
            .collection_name("my_collection")
            .filter("ratings[0] > 4")
            .output_fields(["tags", "ratings", "embedding"])
            .build()?,
    )
    .await?;
for row in query_results.results().get_output_rows()? {
    println!("{:?}", row);
}
```

</TabItem>

<TabItem value='c++'>

```cpp
status = client->Query(milvus::QueryRequest()
                        .WithCollectionName("my_collection")
                        .WithFilter("ratings[0] > 4")
                        .AddOutputField("tags")
                        .AddOutputField("ratings")
                        .AddOutputField("embedding"),
                        query_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = query_response.Results().OutputRows(output_rows);
for (const auto& row : output_rows) {
    std::cout << "        " << row << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const filter = 'ratings[0] > 4';

const res = await client.query({
    collection_name: "my_collection",
    filter: filter,
    output_fields: ["tags", "ratings", "embedding"]
});

console.log(res);
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Responses.Dql;
using Milvus.Client.V2.Types;

string filter = "ratings[0] > 4";

QueryResp res = await client.QueryAsync(new QueryReq
{
    CollectionName = "my_collection",
    Expression = filter,
    Parameters = new QueryParameters { OutputFields = { "tags", "ratings", "embedding" } }
});

Console.WriteLine(res);
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
  "collectionName": "my_collection",
  "filter": "ratings[0] > 4",
  "outputFields": ["tags", "ratings", "embedding"]
}'
```

</TabItem>

</Tabs>

## フィルター式を使ったベクトル検索\{#vector-search-with-filter-expressions}

ベクトル検索で ARRAY フィルターを使用して、対象となるエンティティを制限します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
filter = 'tags[0] == "pop"'

res = client.search(
    collection_name="my_collection",
    data=[[0.3, -0.6, 0.1]],
    limit=5,
    search_params={"params": {"nprobe": 10}},
    output_fields=["tags", "ratings", "embedding"],
    filter=filter
)

print(res)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

String filter = "tags[0] == \"pop\"";
SearchResp searchResp = client.search(SearchReq.builder()
        .collectionName("my_collection")
        .annsField("embedding")
        .data(Collections.singletonList(new FloatVec(new float[]{0.3f, -0.6f, 0.1f})))
        .topK(5)
        .outputFields(Arrays.asList("tags", "ratings", "embedding"))
        .filter(filter)
        .build());

System.out.println(searchResp.getSearchResults());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

queryVector := []float32{0.3, -0.6, 0.1}
filter = "tags[0] == \"pop\""

annParam := index.NewCustomAnnParam()
annParam.WithExtraParam("nprobe", 10)
resultSets, err := client.Search(ctx, milvusclient.NewSearchOption(
    "my_collection", // collectionName
    5,               // limit
    []entity.Vector{entity.FloatVector(queryVector)},
).WithANNSField("embedding").
    WithFilter(filter).
    WithOutputFields("tags", "ratings", "embedding").
    WithAnnParam(annParam))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

for _, resultSet := range resultSets {
    fmt.Println("IDs: ", resultSet.IDs.FieldData().GetScalars())
    fmt.Println("Scores: ", resultSet.Scores)
    fmt.Println("tags", resultSet.GetColumn("tags").FieldData().GetScalars())
    fmt.Println("ratings", resultSet.GetColumn("ratings").FieldData().GetScalars())
    fmt.Println("embedding", resultSet.GetColumn("embedding").FieldData().GetVectors())
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let search_results = client
    .search(
        SearchRequest::builder()
            .collection_name("my_collection")
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.3f32, -0.6, 0.1]]))
            .filter("tags[0] == \"pop\"")
            .output_fields(["tags", "ratings", "embedding"])
            .limit(5)
            .build()?,
    )
    .await?;
for result in search_results.results().iter() {
    for row in result.get_output_rows()? {
        println!("{:?}", row);
    }
}
```

</TabItem>

<TabItem value='c++'>

```cpp
std::vector<float> query_vector = {0.3, -0.6, 0.1};
milvus::SearchResponse search_response;
status = client->Search(milvus::SearchRequest()
                            .WithCollectionName("my_collection")
                            .WithAnnsField("embedding")
                            .WithLimit(5)
                            .WithFilter(R"(tags[0] == "pop")")
                            .AddOutputField("tags")
                            .AddOutputField("ratings")
                            .AddOutputField("embedding")
                            .AddFloatVector(query_vector),
                        search_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto search_results = search_response.Results();
for (const auto& result : search_results.Results()) {
    milvus::EntityRows result_rows;
    status = result.OutputRows(result_rows);
    for (const auto& row : result_rows) {
        std::cout << "        " << row << std::endl;
    }
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.search({
    collection_name: 'my_collection',
    data: [0.3, -0.6, 0.1],
    limit: 5,
    output_fields: ['tags', 'ratings', 'embedding'],
    filter: 'tags[0] == "pop"'
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Responses.Dql;
using Milvus.Client.V2.Types;

string filter = "tags[0] == \"pop\"";

SearchResp searchResp = await client.SearchAsync(new SearchReq
{
    CollectionName = "my_collection",
    VectorFieldName = "embedding",
    Vectors = [new[] { 0.3f, -0.6f, 0.1f }],
    Limit = 5,
    Parameters = new SearchParameters
    {
        Expression = filter,
        OutputFields = { "tags", "ratings", "embedding" }
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "data": [
        [0.3, -0.6, 0.1]
    ],
    "annsField": "embedding",
    "limit": 5,
    "filter": "tags[0] == \"pop\"",
    "outputFields": ["tags", "ratings", "embedding"]
}'
```

</TabItem>

</Tabs>

包含フィルターと長さフィルターについては、[ARRAY Operators](./array-filtering-operators) を参照してください。

<NextChannel action="include">

また、`ARRAY_CONTAINS`、`ARRAY_CONTAINS_ALL`、`ARRAY_CONTAINS_ANY`、`ARRAY_LENGTH` などの高度な配列フィルタリング演算子により、クエリ機能がさらに強化されます。詳細は、[ARRAY Operators](./array-filtering-operators) を参照してください。

## ARRAY フィールドの NULL 許容要素\{#nullable-elements-in-array-fields}

Milvus v3.0.x と互換性のあるクラスターでは、単一レベルのスカラー `ARRAY` フィールドに `element_nullable=True` を設定することで、NULL 要素を許容できます（PyMilvus v3.0.3 以降では `element_nullable=True`、Go SDK では `WithElementNullable(true)`、RESTful API v2 では `"elementNullable": true`）。要素の NULL 許容性は、フィールドレベルの `nullable` とは独立しています：

| `nullable` | `element_nullable` | NULL の配列行（`None` / `null`） | 配列内の NULL 要素（例：`[10, None, 30]`） |
| --- | --- | --- | --- |
| `False` | `False` | 許可されていません。 | 許可されていません。 |
| `True` | `False` | 許可されています。 | 許可されていません。 |
| `False` | `True` | 許可されていません。 | 許可されています。 |
| `True` | `True` | 許可されています。 | 許可されています。 |

`element_nullable=True` の場合：

- **異なる状態**: NULL の配列行（`nullable=True` の場合は `None` / `null`）、空の配列（`[]`）、および NULL 要素を含む配列（`[None]` / `[null]` など）は、互いに異なる値です。
- **容量のカウント**: `max_capacity` は、NULL 要素を含むすべての論理スロットをカウントします。たとえば、`[None, 5, 3]` は `max_capacity` に対して 3 スロットを消費します。
- **不変の設定**: `nullable` と `element_nullable` はどちらも、フィールドの作成後に変更できません。

### 配列の NULL 許容要素を定義して挿入する\{#define-and-insert-nullable-array-elements}

次の例では、`nullable=True` と `element_nullable=True` の両方を有効にしたスカラー `ARRAY<INT64>` フィールド `ratings` を含むコレクションを作成し、ベクトルフィールドのみにインデックスを作成し（要素の NULL を許容する `ARRAY` フィールドではスカラーインデックスはサポートされていません）、NULL 要素（`[null, 5, 3]`）、空の配列（`[]`）、単一の NULL 要素のみを含む配列（`[null]`）、および NULL の配列行（`null`）を示す 4 行を挿入します：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import DataType, MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")

schema = client.create_schema(auto_id=False)
schema.add_field(field_name="pk", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="embedding", datatype=DataType.FLOAT_VECTOR, dim=3)
schema.add_field(
    field_name="ratings",
    datatype=DataType.ARRAY,
    element_type=DataType.INT64,
    max_capacity=5,
    nullable=True,
    # highlight-next-line
    element_nullable=True,
)

index_params = client.prepare_index_params()
index_params.add_index(
    field_name="embedding",
    index_type="AUTOINDEX",
    metric_type="COSINE",
)

client.create_collection(
    collection_name="nullable_array_demo",
    schema=schema,
    index_params=index_params,
)

data = [
    {"pk": 1, "embedding": [0.12, 0.34, 0.56], "ratings": [None, 5, 3]},
    {"pk": 2, "embedding": [0.78, 0.91, 0.23], "ratings": []},
    {"pk": 3, "embedding": [0.18, 0.11, 0.23], "ratings": [None]},
    {"pk": 4, "embedding": [0.45, 0.22, 0.88], "ratings": None},
]

client.insert(collection_name="nullable_array_demo", data=data)
```

</TabItem>

<TabItem value='java'>

```java
// java
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/column"
    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: milvusAddr,
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

schema := entity.NewSchema().
    WithField(entity.NewField().
        WithName("pk").
        WithDataType(entity.FieldTypeInt64).
        WithIsPrimaryKey(true)).
    WithField(entity.NewField().
        WithName("embedding").
        WithDataType(entity.FieldTypeFloatVector).
        WithDim(3)).
    WithField(entity.NewField().
        WithName("ratings").
        WithDataType(entity.FieldTypeArray).
        WithElementType(entity.FieldTypeInt64).
        WithMaxCapacity(5).
        WithNullable(true).
        // highlight-next-line
        WithElementNullable(true))

indexOpt := milvusclient.NewCreateIndexOption("nullable_array_demo", "embedding", index.NewAutoIndex(entity.COSINE))
err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("nullable_array_demo", schema).
    WithIndexOptions(indexOpt))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

// Compact mode: values hold non-null elements for non-null rows only;
// elementValidData has one boolean per logical slot of each non-null row.
ratingsCol, err := column.NewElementNullableColumnInt64Array(
    "ratings",
    [][]int64{{5, 3}, {}, {}},
    [][]bool{{false, true, true}, {}, {false}},
    column.WithRowValidData([]bool{true, true, true, false}),
)
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

_, err = client.Insert(ctx, milvusclient.NewColumnBasedInsertOption("nullable_array_demo").
    WithInt64Column("pk", []int64{1, 2, 3, 4}).
    WithFloatVectorColumn("embedding", 3, [][]float32{
        {0.12, 0.34, 0.56},
        {0.78, 0.91, 0.23},
        {0.18, 0.11, 0.23},
        {0.45, 0.22, 0.88},
    }).
    WithColumns(ratingsCol))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// nodejs
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "nullable_array_demo",
    "schema": {
        "autoID": false,
        "fields": [
            {"fieldName": "pk", "dataType": "Int64", "isPrimary": true},
            {"fieldName": "embedding", "dataType": "FloatVector", "elementTypeParams": {"dim": 3}},
            {
                "fieldName": "ratings",
                "dataType": "Array",
                "elementDataType": "Int64",
                "nullable": true,
                "elementNullable": true,
                "elementTypeParams": {"max_capacity": 5}
            }
        ]
    },
    "indexParams": [
        {"fieldName": "embedding", "metricType": "COSINE", "indexType": "AUTOINDEX"}
    ]
}'

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/insert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "nullable_array_demo",
    "data": [
        {"pk": 1, "embedding": [0.12, 0.34, 0.56], "ratings": [null, 5, 3]},
        {"pk": 2, "embedding": [0.78, 0.91, 0.23], "ratings": []},
        {"pk": 3, "embedding": [0.18, 0.11, 0.23], "ratings": [null]},
        {"pk": 4, "embedding": [0.45, 0.22, 0.88], "ratings": null}
    ]
}'
```

</TabItem>

</Tabs>

### 部分アップサートと PATH_REPLACE\{#partial-upsert-and-pathreplace}

部分アップサート（`partial_update=True`）は、次のルールに従って要素の NULL を許容するスカラー `ARRAY` フィールドをサポートします：

- **配列フィールドの省略**: 別のフィールドを更新する際に `element_nullable=True` の配列フィールドを省略すると、保存済みの配列は、その NULL 要素スロットをすべて含めて保持されます。
- **フィールド全体の置換**: アップサートのペイロードで配列全体の値を指定すると、配列全体が置き換えられ、NULL 要素も受け入れられます。
- **単一スロットの置換（`PATH_REPLACE`）**: 0 始まりのパス `[index]` にある 1 つの論理スロットを、1 スロットのオペランドで置き換えます。これには、非 NULL の要素を `[None]` / `[null]` に変更することや、NULL スロットを非 NULL の値に変更することが含まれます。NULL の配列行（`null parent`）、配列の長さの範囲外のインデックス（`out of range`）、または正確に 1 つのスロットを含まないオペランドを対象にすると、入力エラーが返されます。
- **サポートされていない演算子**: `ARRAY_APPEND` と `ARRAY_REMOVE` は、`element_nullable=True` の配列フィールドではサポートされていません。

次の例では、エンティティ `pk = 1` の `ratings[1]` を `null` に置き換えてから `ratings[0]` を `4` に置き換えます（`[None, 5, 3]` を `[None, None, 3]` に変更し、次に `[4, None, 3]` に変更します）：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import FieldOp

# Set logical slot 1 to None: [None, 5, 3] -> [None, None, 3]
client.upsert(
    collection_name="nullable_array_demo",
    data=[{"pk": 1, "ratings": [None]}],
    # highlight-next-line
    field_ops={"ratings": FieldOp.path_replace("[1]")},
)

# Set logical slot 0 to 4: [None, None, 3] -> [4, None, 3]
client.upsert(
    collection_name="nullable_array_demo",
    data=[{"pk": 1, "ratings": [4]}],
    # highlight-next-line
    field_ops={"ratings": FieldOp.path_replace("[0]")},
)
```

</TabItem>

<TabItem value='java'>

```java
// java
```

</TabItem>

<TabItem value='go'>

```go
// Set logical slot 1 to null: [null, 5, 3] -> [null, null, 3]
nullSlot, err := column.NewElementNullableColumnInt64Array(
    "ratings",
    [][]int64{{}},
    [][]bool{{false}},
)
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

_, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("nullable_array_demo").
    WithInt64Column("pk", []int64{1}).
    WithColumns(nullSlot).
    // highlight-next-line
    WithPathReplace("ratings", "[1]"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

// Set logical slot 0 to 4: [null, null, 3] -> [4, null, 3]
valueSlot, err := column.NewElementNullableColumnInt64Array(
    "ratings",
    [][]int64{{4}},
    [][]bool{{true}},
)
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

_, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("nullable_array_demo").
    WithInt64Column("pk", []int64{1}).
    WithColumns(valueSlot).
    // highlight-next-line
    WithPathReplace("ratings", "[0]"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// nodejs
```

</TabItem>

<TabItem value='bash'>

```bash
# Set logical slot 1 to null: [null, 5, 3] -> [null, null, 3]
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/upsert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "nullable_array_demo",
    "data": [
        {"pk": 1, "ratings": [null]}
    ],
    "fieldOps": [
        {"fieldName": "ratings", "op": "PATH_REPLACE", "path": "[1]"}
    ]
}'

# Set logical slot 0 to 4: [null, null, 3] -> [4, null, 3]
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/upsert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "nullable_array_demo",
    "data": [
        {"pk": 1, "ratings": [4]}
    ],
    "fieldOps": [
        {"fieldName": "ratings", "op": "PATH_REPLACE", "path": "[0]"}
    ]
}'
```

</TabItem>

</Tabs>

`element_nullable=True` のスカラー `ARRAY` フィールドに対するフィルター式は、三値論理に従います：

- **行レベルの NULL チェック**: `ratings IS NULL` および `ratings IS NOT NULL` は配列フィールド全体を評価します。空の配列（`[]`）と NULL のみを含む配列（`[null]`）は、非 NULL の行です。
- **添字述語**: `ratings[0] > 4` などの述語は、配列行が NULL の場合、インデックスが範囲外の場合、またはそのインデックス位置の要素が NULL の場合に `UNKNOWN` と評価されます。三値論理では、`not (ratings[0] > 4)` も `UNKNOWN` と評価され、その行には一致しません。唯一の例外は空集合に対するメンバーシップで、`ratings[0] in []` は常に `false`、`not (ratings[0] in [])` は常に `true` です。
- **配列メンバーシップ演算子**: `ARRAY_CONTAINS`、`ARRAY_CONTAINS_ALL`、および `ARRAY_CONTAINS_ANY` は、NULL 要素には決して一致しません。非 NULL の配列行では `true` または `false` を返し、NULL の配列行では `UNKNOWN` と評価されます。
- **配列の長さ**: `ARRAY_LENGTH(ratings)` は、NULL 要素を含むすべての論理スロットをカウントします。たとえば、`ARRAY_LENGTH([null, 5, 3])` は `3`、`ARRAY_LENGTH([null])` は `1` です。

### 一括インポートとスキーマ進化\{#bulk-import-and-schema-evolution}

- **一括インポート**: JSON、JSONL、CSV、および Parquet のインポートは、`element_nullable=True` のトップレベルスカラー `ARRAY` フィールドをサポートします。これには、Parquet の `List` 列および `FixedSizeList` 列（およびすべて NULL の子列）が含まれます。NULL 要素は `element_nullable=True` の場合にのみ受け入れられ、要素の NULL を許容しない配列フィールドでは、ゼロ値に変換されるのではなく拒否されます。行レベルの NULL 許容性は `element_nullable` とは独立しているため、Parquet ファイルがその列を省略できるのは `nullable=True` の場合のみです。
- **スキーマ進化**: `add_collection_field()` を使用すると、既存のコレクションに、`nullable=True` と `element_nullable=True` の両方を設定した新しいトップレベルスカラー `ARRAY` フィールドを追加できます。既存のエンティティは追加したフィールドに対して `NULL` を返し、新しいエンティティは非 NULL の配列内に NULL 要素を格納できます。詳細は、[コレクションスキーマの変更](./add-fields-to-an-existing-collection) を参照してください。

</NextChannel>
