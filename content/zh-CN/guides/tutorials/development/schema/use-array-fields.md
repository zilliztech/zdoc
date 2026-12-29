---
title: "Array 类型 | Cloud"
slug: /use-array-fields
sidebar_label: "Array 类型"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Array 类型的字段用于存放相同数据类型的一组元素。如下示例展示了如何使用 Array 类型的字段存放数据。 | Cloud"
type: origin
token: zh-use-array-fields
sidebar_position: 10
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/use-array-fields/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Array 类型

Array 类型的字段用于存放相同数据类型的一组元素。如下示例展示了如何使用 Array 类型的字段存放数据。

```json
{
  "tags": ["pop", "rock", "classic"],
  "ratings": [5, 4, 3]
}
```

## 相关限制\{#limits}

<NextChannel action="exclude">

- **默认值与空值**：Array 字段不支持默认值。但是，您可以将 `nullable` 属性设置为 `True`，以允许空值。详情请参考 [Nullable 与默认值](./nullable-fields)。

- <strong>数据类型：</strong> Array 字段中的所有元素必须具有相同的数据类型，具体类型由 `element_type` 参数定义。当 `element_type` 设置为 `VARCHAR` 时，您还必须指定 `max_length`，它定义了每个数组元素允许的最大字节数。`element_type` 接受 Zilliz Cloud 支持的任何标量数据类型，但 `JSON` 除外。对于 `element_type=STRUCT`，请使用 StructArray 字段并提供 `struct_schema`；详情请参考 [StructArray](./create-struct-array)。顶层 Array 字段不能包含向量或嵌套数组，其元素也不能单独为空值；这些形式仅适用于 StructArray 字段内的子字段。

- **Array 容量**：Array 字段中的元素数量必须小于或等于创建 Array 时由 `max_capacity` 指定的最大容量。该值必须大于 0，且不得超过 `proxy.maxArrayCapacity`，其默认值为 **4096**。

- **文本匹配**：`TEXT_MATCH`、`TEXT_MATCH_FUZZY` 和 `PHRASE_MATCH` 仅支持 `VARCHAR` 和 `TEXT` 字段；将它们应用于 Array 字段会返回错误。`enable_analyzer` 和 `enable_match` 对 Array 字段不生效。有关文本匹配的详情，请参考 [文本匹配](./text-match)。

- **字符串处理**：Array 字段中的字符串值按原样存储，不进行语义转义或转换。例如，`'a"b'`、`"a'b"`、`'a\'b'` 和 `"a\"b"` 会按输入原样存储，而 `'a'b'` 和 `"a"b"` 会被视为无效值。

</NextChannel>

<NextChannel action="include">

- **默认值**：ARRAY 字段不支持默认值。不过，您可以将 `nullable=True` 设置为允许整个数组字段为 `NULL`，也可以设置 `element_nullable=True` 来允许非 null 数组中的单个元素为 `NULL`。详情请参阅 [Nullable 字段](./nullable-fields) 和 [ARRAY 字段中的 Nullable 元素](#nullable-elements-in-array-fields)。

- <strong>数据类型：</strong>ARRAY 字段中的所有元素必须具有相同的数据类型，该类型由 `element_type` 参数定义。当 `element_type` 设置为 `VARCHAR` 时，您还必须指定 `max_length`，它定义了每个数组元素允许的最大字节数。`element_type` 接受 Zilliz Cloud 支持的除 `JSON` 以外的任何标量数据类型。对于 `element_type=STRUCT`，请使用 StructArray 字段并提供 `struct_schema`；详情请参阅 [StructArray](./create-struct-array)。顶层 ARRAY 字段不能存储向量或嵌套数组。在兼容 Milvus v3.0.x 的集群上，单层标量 `ARRAY` 字段允许包含 null 元素，前提是在创建字段时设置 `element_nullable=True`。

- **数组容量**：ARRAY 字段中的元素数量必须小于或等于创建 Array 时定义的最大容量，该容量由 `max_capacity` 指定。该值必须大于 0，且不得超过 `proxy.maxArrayCapacity`；其默认值为 **4096**。

- **文本匹配**：`TEXT_MATCH`、`TEXT_MATCH_FUZZY` 和 `PHRASE_MATCH` 仅支持 `VARCHAR` 和 `TEXT` 字段；将其应用于 ARRAY 字段会返回错误。`enable_analyzer` 和 `enable_match` 对 ARRAY 字段没有影响。有关文本匹配的详情，请参阅 [文本匹配](./text-match)。

- **Nullable 元素（`element_nullable`）**：
  - `element_nullable` 适用于单层标量 `ARRAY` 字段，并且独立于字段级 `nullable` 进行配置。在字段创建时设置后，`element_nullable` 之后无法更改。要求集群兼容 Milvus v3.0.x 或更高版本。
  - 不要为启用了 `element_nullable=True` 的 `ARRAY` 字段创建标量索引；此类字段不支持标量索引。对这些字段的过滤会基于原始数据进行计算（如 `ratings[0]` 这样的下标谓词从不使用标量索引），并且此类字段上的索引不会跟踪 null 元素。
  - `ARRAY_APPEND` 和 `ARRAY_REMOVE` 部分更新操作符不支持用于启用了 `element_nullable=True` 的 `ARRAY` 字段；此类请求会被拒绝。请改用 `PATH_REPLACE` 或进行整字段替换。
  - 元素可为 null 的 `ARRAY` 字段要求使用 Storage V2 或 V3（不支持 Storage V1）；当 growing-source flush（`common.storage.enableGrowingSourceFlush`）在 Storage V3（`common.storage.useLoonFFI`）中启用时不受支持；且不支持用于 External Collection。

- **字符串处理**：Array 字段中的字符串值按原样存储，不进行语义转义或转换。例如，`'a"b'`、`"a'b"`、`'a\'b'` 和 `"a\"b"` 会按输入内容存储，而 `'a'b'` 和 `"a"b"` 被视为无效值。

</NextChannel>

## 添加 Array 字段\{#add-array-field}

要在 Zilliz Cloud clusters 中使用 Array 字段，需要在定义 Collection Schema 时定义相关字段类型。这个过程包括：

1. 设置 `datatype` 为支持的 Array 数据类型，即 `ARRAY`。

<NextChannel action="exclude">

1. 通过 `element_type` 参数，指定数组中元素的数据类型。该值可以是 Zilliz Cloud clusters 支持的任意标量数据类型，例如 `VARCHAR`、`INT64` 等。同一个 Array 中的所有元素必须是相同的数据类型。对于 `element_type=STRUCT`，请改用 StructArray Field 并提供 `struct_schema`，详情参见[StructArray 概述](./use-array-of-structs)。顶层 Array Field 不能持有向量或嵌套数组，其元素也不能单独为 null；这些形式仅可用于 StructArray Field 内部的子字段。

</NextChannel>

<NextChannel action="include">

1. 通过 `element_type` 参数，指定数组中元素的数据类型。该值可以是 Zilliz Cloud 支持的除 `JSON` 以外的任意标量数据类型，例如 `VARCHAR`、`INT64` 等。同一个 Array 中的所有元素必须是相同的数据类型。对于 `element_type=STRUCT`，请改用 StructArray Field 并提供 `struct_schema`，详情参见[StructArray 概述](./use-array-of-structs)。顶层 Array Field 不能存储向量或嵌套数组。在兼容 Milvus v3.0.x 的集群上，如需允许单层标量数组中的元素为 null，请在创建字段时设置 `element_nullable=True`。

</NextChannel>

1. 通过 `max_capacity` 参数，设置数组的最大容量，即数组中可以包含的最大元素数量。

以下是如何定义包含 Array 字段的 Collection Schema：

<Admonition type="info" title="说明">

如果您在定义 Schema 时将 `enabled_dynamic_fields` 设置为 `True`，您还可以在该 Collection 中插入 Schema 中未定义的字段。此操作可能会增加查询和管理的复杂性，并影响查询性能。更多详情，请参考 [Dynamic Field](./enable-dynamic-field)。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")

schema = client.create_schema(
    auto_id=False,
    enable_dynamic_fields=True,
)

schema.add_field(field_name="tags", datatype=DataType.ARRAY, element_type=DataType.VARCHAR, max_capacity=10, max_length=100)
schema.add_field(field_name="ratings", datatype=DataType.ARRAY, element_type=DataType.INT64, max_capacity=5)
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
        .maxLength(100)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("ratings")
        .dataType(DataType.Array)
        .elementType(DataType.Int64)
        .maxCapacity(5)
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

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";
const schema = [
  {
    name: "tags",
    data_type: DataType.Array,
    element_type: DataType.VarChar,
    max_capacity: 10,
    max_length: 100
  },
  {
    name: "rating",
    data_type: DataType.Array,
    element_type: DataType.Int64,
    max_capacity: 5,
  },
  {
    name: "pk",
    data_type: DataType.Int64,
    is_primary_key: true,
  },
  {
    name: "embedding",
    data_type: DataType.FloatVector,
    dim: 3,
  },
];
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
        "max_length": 100
    }
}'

export arrayField2='{
    "fieldName": "ratings",
    "dataType": "Array",
    "elementDataType": "Int64",
    "elementTypeParams": {
        "max_capacity": 5
    }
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

## 设置索引参数\{#set-index-params}

为 Array 字段设置索引参数是一个可选操作，可以显著提高查询效率。在 Zilliz Cloud clusters 中，为向量字段创建索引为必选操作。对于包括布尔和数值类型的标量字段而言，该操作为可选。

以下示例中，我们为 向量字段 `embedding` 和标量字段 `tags` 创建了 `AUTOINDEX` 索引类型，表示 Zilliz Cloud clusters 会自动根据数据类型创建合适的标量索引。有关更多信息，请参考 [AUTOINDEX](./autoindex-explained)。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Set index params

index_params = client.prepare_index_params()

# Index `age` with AUTOINDEX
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
indexOpt1 := milvusclient.NewCreateIndexOption("my_collection", "tags", index.NewInvertedIndex())
indexOpt2 := milvusclient.NewCreateIndexOption("my_collection", "embedding", index.NewAutoIndex(entity.COSINE))
```

</TabItem>

<TabItem value='javascript'>

```javascript
const indexParams = [{
    index_name: 'inverted_index',
    field_name: 'tags',
    index_type: IndexType.AUTOINDEX,
)];

indexParams.push({
    index_name: 'embedding_index',
    field_name: 'embedding',
    index_type: IndexType.AUTOINDEX,
});
```

</TabItem>

<TabItem value='bash'>

```bash
export indexParams='[
        {
            "fieldName": "tags",
            "indexName": "inverted_index",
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
<summary><strong>Array 索引类型与可加速的过滤条件</strong></summary>

普通 Array 字段的标量索引按数组元素建立。您可以根据元素类型选择索引。

| 元素类型 | 可指定的索引类型 |
| --- | --- |
| `BOOL`、`INT8`、`INT16`、`INT32`、`INT64`、`VARCHAR` | `INVERTED`、`BITMAP` |
| `FLOAT`、`DOUBLE` | `INVERTED` |

也可以指定 `AUTOINDEX`，让 Zilliz Cloud 自动选择索引。各元素类型的默认索引请参见[标量索引](./scalar-index-overview#autoindex-behavior)。

不同过滤条件使用索引的方式如下。

| 过滤条件 | 索引行为 |
| --- | --- |
| `ARRAY_CONTAINS`、`ARRAY_CONTAINS_ANY`、`ARRAY_CONTAINS_ALL` | `INVERTED`、`BITMAP` 或 `AUTOINDEX` 选出的适用索引可以查找数组中任意位置的元素。 |
| 对布尔、整数或 `VARCHAR` 数组使用 `==` 或 `!=` 比较整个数组 | `INVERTED` 可以先筛选候选数组，再根据原始数组检查元素顺序和数组长度。`BITMAP` 不支持这种候选筛选方式。 |
| 比较整个浮点数数组 | 通过扫描进行比较。 |
| 按位置访问元素（例如 `tags[0]`）或获取数组长度 | 无法使用按元素建立的索引加速。 |

过滤表达式的语法请参见 [Array 操作符](./array-filtering-operators)。

</details>

## 创建 Collection\{#create-collection}

使用定义好的 Schema 和索引参数来创建 Collection：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.create_collection(
    collection_name="my_collection",
    schema=schema,
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
CreateCollectionReq requestCreate = CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(schema)
        .indexParams(indexes)
        .build();
client.createCollection(requestCreate);
```

</TabItem>

<TabItem value='go'>

```go
err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("my_collection", schema).
    WithIndexOptions(indexOpt1, indexOpt2))
if err != nil {
    fmt.Println(err.Error())
    // handler err
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
client.create_collection({
    collection_name: "my_collection",
    schema: schema,
    index_params: indexParams
})
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"collectionName\": \"my_collection\",
    \"schema\": $schema,
    \"indexParams\": $indexParams
}"
```

</TabItem>
</Tabs>

## 插入数据\{#insert-data}

Collection 创建完成后，可以插入包含 Array 字段的数据。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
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
column1, _ := column.NewNullableColumnVarCharArray("tags",
    [][]string{{"pop", "rock", "classic"}},
    []bool{true, false, false})
column2, _ := column.NewNullableColumnInt64Array("ratings",
    [][]int64{{5, 4, 3}, {4, 5}, {9, 5}},
    []bool{true, true, true})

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
        "tags": ["jazz", "blues"],
        "ratings": [4, 5],
        "pk": 2,
        "embedding": [0.78, 0.91, 0.23]
    },
    {
        "tags": ["electronic", "dance"],
        "ratings": [3, 3, 4],
        "pk": 3,
        "embedding": [0.67, 0.45, 0.89]
    }
];

client.insert({
  collection_name: "my_collection",
  data: data,
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/insert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "data": [
        {
        "tags": ["pop", "rock", "classic"],
        "ratings": [5, 4, 3],
        "pk": 1,
        "embedding": [0.12, 0.34, 0.56]
    },
    {
        "tags": ["jazz", "blues"],
        "ratings": [4, 5],
        "pk": 2,
        "embedding": [0.78, 0.91, 0.23]
    },
    {
        "tags": ["electronic", "dance"],
        "ratings": [3, 3, 4],
        "pk": 3,
        "embedding": [0.67, 0.45, 0.89]
    }       
    ],
    "collectionName": "my_collection"
}'
```

</TabItem>
</Tabs>

<NextChannel action="exclude">

<Admonition type="info" title="说明">

除了插入或替换完整数组之外，`ARRAY` 字段还支持在 Upsert 请求中使用 `ARRAY_APPEND` 和 `ARRAY_REMOVE` 部分更新操作符。这些操作符允许您向现有数组追加元素，或从现有数组中移除匹配的元素，而无需先获取当前数组值，从而避免客户端读取-修改-写入流程。有关详细信息，请参阅[使用部分更新操作符对 ARRAY 字段执行 Upsert](./upsert-entities#upsert-array-fields-with-partial-update-operators)。

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" icon="📘" title="说明">

对于未启用 `element_nullable` 的标量 `ARRAY` 字段，您可以在 Upsert 请求中使用 `ARRAY_APPEND` 追加元素，或使用 `ARRAY_REMOVE` 移除匹配元素，无需先读取数组。对于启用了 `element_nullable=True` 的字段，请使用 `PATH_REPLACE` 或替换整个数组。详情请参阅[在合并模式下对 ARRAY 字段执行 Upsert](./upsert-entities#upsert-array-fields-in-merge-mode)。

</Admonition>

</NextChannel>

## 使用过滤表达式查询\{#query-with-filter-expressions}

在插入数据后，您可以使用 `query` 方法获取符合指定条件的所有 Entity。

如下示例演示了获取 `tags` 字段不为 null 的所有 Entity。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Query to exclude entities where `tags` is not null

filter = 'tags IS NOT NULL'

res = client.query(
    collection_name="my_collection",
    filter=filter,
    output_fields=["tags", "ratings", "pk"]
)

print(res)

# Example output:
# data: [
#     "{'tags': ['pop', 'rock', 'classic'], 'ratings': [5, 4, 3], 'pk': 1}"
# ]
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;

String filter = "tags IS NOT NULL";
QueryResp resp = client.query(QueryReq.builder()
        .collectionName("my_collection")
        .filter(filter)
        .outputFields(Arrays.asList("tags", "ratings", "pk"))
        .build());

System.out.println(resp.getQueryResults());

// Output
//
// [QueryResp.QueryResult(entity={ratings=[5, 4, 3], pk=1, tags=[pop, rock, classic]})]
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

<TabItem value='javascript'>

```javascript
client.query({
    collection_name: 'my_collection',
    filter: 'tags IS NOT NULL',
    output_fields: ['tags', 'ratings', 'embedding']
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "my_collection",
    "filter": "tags IS NOT NULL",
    "outputFields": ["tags", "ratings", "embedding"]
}'
```

</TabItem>
</Tabs>

如下示例演示了获取 `ratings` 字段第一个元素大于 4 的所有 Entity。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
filter = 'ratings[0] > 4'

res = client.query(
    collection_name="my_collection",
    filter=filter,
    output_fields=["tags", "ratings", "embedding"]
)

print(res)

# Example output:
# data: [
#     "{'tags': ['pop', 'rock', 'classic'], 'ratings': [5, 4, 3], 'embedding': [0.12, 0.34, 0.56], 'pk': 1}",
#     "{'tags': None, 'ratings': [9, 5], 'embedding': [0.18, 0.11, 0.23], 'pk': 3}"
# ]
```

</TabItem>

<TabItem value='java'>

```java
String filter = "ratings[0] > 4"

QueryResp resp = client.query(QueryReq.builder()
        .collectionName("my_collection")
        .filter(filter)
        .outputFields(Arrays.asList("tags", "ratings", "pk"))
        .build());

System.out.println(resp.getQueryResults());

// Output
// [
//    QueryResp.QueryResult(entity={ratings=[5, 4, 3], pk=1, tags=[pop, rock, classic]}), 
//    QueryResp.QueryResult(entity={ratings=[9, 5], pk=3, tags=[]})
// ]
```

</TabItem>

<TabItem value='go'>

```go
filter = "ratings[0] > 4"
rs, err = client.Query(ctx, milvusclient.NewQueryOption("my_collection").
    WithFilter(filter).
    WithOutputFields("tags", "ratings", "pk"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println("pk", rs.GetColumn("pk"))
fmt.Println("tags", rs.GetColumn("tags"))
fmt.Println("ratings", rs.GetColumn("ratings"))
```

</TabItem>

<TabItem value='javascript'>

```javascript
// node
const filter = 'ratings[0] > 4';

const res = await client.query({
    collection_name:"my_collection",
    filter:filter,
    output_fields: ["tags", "ratings", "embedding"]
});

console.log(res)

// Example output:
// data: [
//     "{'tags': ['pop', 'rock', 'classic'], 'ratings': [5, 4, 3], 'embedding': [0.12, 0.34, 0.56], 'pk': 1}",
//     "{'tags': None, 'ratings': [9, 5], 'embedding': [0.18, 0.11, 0.23], 'pk': 3}"
// ]
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
  "collectionName": "my_collection",
  "filter": "ratings[0] > 4",
  "outputFields": ["tags", "ratings", "embedding"]
}'
```

</TabItem>
</Tabs>

## 使用过滤表达式的向量查询\{#vector-search-with-filter-expressions}

除了简单的基于数值的过滤查询外，您还可以将向量相似性搜索和过滤表达式结合。如下示例演示了如何在向量搜索中添加过滤表达式。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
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

# Example output:
# data: [
#     "[{'id': 1, 'distance': -0.2479381263256073, 'entity': {'tags': ['pop', 'rock', 'classic'], 'ratings': [5, 4, 3], 'embedding': [0.11999999731779099, 0.3400000035762787, 0.5600000023841858]}}]"
# ]
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.response.SearchResp;

String filter = "tags[0] == \"pop\"";
SearchResp resp = client.search(SearchReq.builder()
        .collectionName("my_collection")
        .annsField("embedding")
        .data(Collections.singletonList(new FloatVec(new float[]{0.3f, -0.6f, 0.1f})))
        .topK(5)
        .outputFields(Arrays.asList("tags", "ratings", "embedding"))
        .filter(filter)
        .build());

System.out.println(resp.getSearchResults());

// Output
//
// [[SearchResp.SearchResult(entity={ratings=[5, 4, 3], embedding=[0.12, 0.34, 0.56], tags=[pop, rock, classic]}, score=-0.24793813, id=1)]]
```

</TabItem>

<TabItem value='go'>

```go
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

<TabItem value='javascript'>

```javascript
client.search({
    collection_name: 'my_collection',
    data: [0.3, -0.6, 0.1],
    limit: 5,
    output_fields: ['tags', 'ratings', 'embdding'],
    filter: 'tags[0] == "pop"'
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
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

# {"code":0,"cost":0,"data":[{"distance":-0.24793813,"embedding":[0.12,0.34,0.56],"id":1,"ratings":{"Data":{"LongData":{"data":[5,4,3]}}},"tags":{"Data":{"StringData":{"data":["pop","rock","classic"]}}}}]}
```

</TabItem>
</Tabs>

另外，Zilliz Cloud 还支持使用高级 Array 过滤操作符，包括 `ARRAY_CONTAINS`, `ARRAY_CONTAINS_ALL`, `ARRAY_CONTAINS_ANY` 和 `ARRAY_LENGTH`，可以进一步加强过滤能力。更多详情，可以参考 [ARRAY 操作符](./array-filtering-operators)。

<NextChannel action="include">

## ARRAY 字段中的 Nullable 元素\{#nullable-elements-in-array-fields}

在兼容 Milvus v3.0.x 的集群上，单层标量 `ARRAY` 字段可以通过设置 `element_nullable=True` 来允许 null 元素（在 PyMilvus v3.0.3 及更高版本中为 `element_nullable=True`，在 Go SDK 中为 `WithElementNullable(true)`，在 RESTful API v2 中为 `"elementNullable": true`）。元素可空性独立于字段级 `nullable`：

| `nullable` | `element_nullable` | null 数组行（`None` / `null`） | 数组内的 null 元素（例如 `[10, None, 30]`） |
| --- | --- | --- | --- |
| `False` | `False` | 不允许 | 不允许 |
| `True` | `False` | 允许 | 不允许 |
| `False` | `True` | 不允许 | 允许 |
| `True` | `True` | 允许 | 允许 |

启用 `element_nullable=True` 时：

- **不同状态**：null 数组行（`None` / `null`，当 `nullable=True` 时）、空数组（`[]`）以及包含 null 元素的数组（例如 `[None]` / `[null]`）是不同的值。
- **容量计算**：`max_capacity` 会计入所有逻辑槽位，包括 null 元素。例如，`[None, 5, 3]` 会消耗 `max_capacity` 的 3 个槽位。
- **不可变设置**：字段创建后，`nullable` 和 `element_nullable` 均无法更改。

### 定义并插入 nullable 数组元素\{#define-and-insert-nullable-array-elements}

以下示例创建了一个 Collection，其中包含一个标量 `ARRAY<INT64>` 字段 `ratings`，该字段同时启用了 `nullable=True` 和 `element_nullable=True`。示例仅为向量字段创建索引（元素可为 null 的 `ARRAY` 字段不支持标量索引），并插入了四行数据，分别演示了 null 元素（`[null, 5, 3]`）、空数组（`[]`）、单个 null 元素的数组（`[null]`）以及 null 数组行（`null`）：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Go","value":"go"},{"label":"cURL","value":"bash"}]}>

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

### 部分 upsert 与 PATH_REPLACE\{#partial-upsert-and-pathreplace}

部分 upsert（`partial_update=True`）支持元素可空的标量 `ARRAY` 字段，并遵循以下规则：

- **省略数组字段**：在更新其他字段时省略 `element_nullable=True` 数组字段会保留已存储的数组，包括其所有 null 元素槽位。
- **整字段替换**：在 upsert 负载中提供完整数组值会替换整个数组，并接受 null 元素。
- **单槽位替换（`PATH_REPLACE`）**：在从零开始的路径 `[index]` 处，使用单槽位操作数替换单个逻辑槽位，包括将非 null 元素更改为 `[None]` / `[null]`，或将 null 槽位更改为非 null 值。若指定了 null 数组行（`null parent`）、超出数组长度的索引（`out of range`）或未恰好包含一个槽位的操作数，则会返回输入错误。
- **不支持的运算符**：`ARRAY_APPEND` 和 `ARRAY_REMOVE` 不支持用于 `element_nullable=True` 数组字段。

以下示例更新 `pk = 1` 的 Entity。先将 `ratings[1]` 替换为 `null`，使数组从 `[None, 5, 3]` 变为 `[None, None, 3]`。然后将 `ratings[0]` 替换为 `4`，得到 `[4, None, 3]`。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Go","value":"go"},{"label":"cURL","value":"bash"}]}>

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

针对 `element_nullable=True` 标量 `ARRAY` 字段的过滤表达式遵循三值逻辑：

- **行级 null 检查**：`ratings IS NULL` 和 `ratings IS NOT NULL` 会对整个数组字段求值。空数组（`[]`）和仅包含 null 值的数组（`[null]`）都是非 null 行。
- **下标谓词**：当数组行为 null、索引超出范围或该索引处的元素为 null 时，诸如 `ratings[0] > 4` 这样的谓词会求值为 `UNKNOWN`。在三值逻辑下，`not (ratings[0] > 4)` 也会求值为 `UNKNOWN`，且不会匹配该行。唯一的例外是针对空集合的成员判断：`ratings[0] in []` 始终为 `false`，`not (ratings[0] in [])` 始终为 `true`。
- **数组成员运算符**：`ARRAY_CONTAINS`、`ARRAY_CONTAINS_ALL` 和 `ARRAY_CONTAINS_ANY` 永远不会匹配 null 元素。在非 null 数组行上，它们会返回 `true` 或 `false`；在 null 数组行上，它们会求值为 `UNKNOWN`。
- **数组长度**：`ARRAY_LENGTH(ratings)` 会统计所有逻辑槽位，包括 null 元素。例如，`ARRAY_LENGTH([null, 5, 3])` 为 `3`，`ARRAY_LENGTH([null])` 为 `1`。

### 批量导入与 Schema 演进\{#bulk-import-and-schema-evolution}

- **批量导入**：JSON、JSONL、CSV 和 Parquet 导入支持具有 `element_nullable=True` 的顶层标量 `ARRAY` 字段，包括 Parquet `List` 和 `FixedSizeList` 列（以及全部为 null 的子列）。Null 元素仅在 `element_nullable=True` 时被接受；在非元素可空的数组字段上，Null 元素会被拒绝，而不会转换为零值。由于行级可空性与 `element_nullable` 无关，因此仅在 `nullable=True` 时，Parquet 文件才可以省略该列。
- **Schema 演进**：您可以使用 `add_collection_field()` 向现有 Collection 添加一个同时具有 `nullable=True` 和 `element_nullable=True` 的新顶层标量 `ARRAY` 字段。现有 Entity 会在该新增字段上返回 `NULL`，而新 Entity 可以在非 null 数组中存储 null 元素。有关详细信息，请参阅[变更 Collection Schema](./add-fields-to-an-existing-collection)。

</NextChannel>
