---
title: "为 StructArray Field 创建 Index | Cloud"
slug: /index-struct-array
sidebar_label: "为 StructArray Field 创建 Index"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在运行 Vector Search 或加速 Scalar Filtering 前，请先在 StructArray subfield 上创建 Index。对于 StructArray Field，Index 目标是 `chunks[emblistvector]`、`chunks[emb]` 或 `chunks[section]` 等 subfield path。 | Cloud"
type: origin
token: zh-index-struct-array
sidebar_position: 91
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/index-struct-array/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 为 StructArray Field 创建 Index

在运行 Vector Search 或加速 Scalar Filtering 前，请先在 StructArray subfield 上创建 Index。对于 StructArray Field，Index 目标是 `chunks[emb_list_vector]`、`chunks[emb]` 或 `chunks[section]` 等 subfield path。

本文使用 [创建 StructArray Field](./create-struct-array) 中的 `tech_articles` Collection。`chunks` StructArray Field 包含用于 Filtering 的 Scalar subfield，以及用于 Search 的 Vector subfield。

## 开始之前 \{#before-you-begin}

确保 Collection Schema 已包含 `chunks` StructArray Field。对于您选择的语言，请复用 [创建 StructArray Field](./create-struct-array) 中已初始化的客户端（Go 使用 `cli` 和 `ctx`，其他 SDK 使用 `client`）。您可以在插入数据前创建索引。添加 Vector Field 和 Vector subfield 前，请查看 [StructArray 限制](./struct-array-limits)，了解它们的总数量限制。

请指定完整的 subfield 路径，例如 `chunks[emb]`；仅使用 subfield 名称和点号表示法均不是有效的索引目标。

| Subfield path | 类型 | Index 用途 |
| --- | --- | --- |
| `chunks[emb_list_vector]` | `FLOAT_VECTOR` | 基于 `MAX_SIM*` metric 的 EmbeddingList Search。 |
| `chunks[emb]` | `FLOAT_VECTOR` | 基于常规 Vector metric 的 Element-level Search。 |
| `chunks[section]` | `VARCHAR` | 分类过滤。 |
| `chunks[quality_score]` | `FLOAT` | 数值过滤和范围类 predicate。 |
| `chunks[has_code]` | `BOOL` | 布尔值过滤。 |

<Admonition type="info" title="说明">

一个 Vector Field 或 Vector subfield 只能接受一个 Index。如果同时需要 EmbeddingList Search 和 Element-level Search，请创建两个独立的 Vector subfield 并分别创建 Index。在本文中，`chunks[emb_list_vector]` 为 EmbeddingList Search 创建 Index，`chunks[emb]` 为 Element-level Search 创建 Index。

</Admonition>

<a id="index-rules"></a>
<a id="Index-rules"></a>

## 选择 Index \{#choose-indexes}

根据搜索模式选择 Vector metric 类型族：

| 搜索模式 | 目标路径 | Metric 类型族 |
| --- | --- | --- |
| EmbeddingList Search | `chunks[emb_list_vector]` | `MAX_SIM*` metric 类型族。 |
| Element-level Vector Search | `chunks[emb]` | 常规 Vector metric 类型族，例如 `COSINE`、`IP` 或 `L2`。 |

EmbeddingList Search 会把 StructArray Vector subfield 中的 Vector 视为 EmbeddingList，并返回 Entity 级结果。Element-level Search 会独立搜索每个 Struct 元素，并且可以返回匹配元素的偏移量。

## 为 element-nullable 与新增的向量子字段创建索引 \{#index-element-nullable-and-added-vector-subfields}

向量子字段可以在创建时带元素级 null（`nullable=True`），也可以被添加到现有 StructArray Field 中。这两种情况会改变子字段的索引方式：

- element-nullable 向量子字段仅支持元素级搜索。使用常规向量度量（如 `COSINE`、`IP` 或 `L2`）为其创建索引；`MAX_SIM*` 度量和 EmbeddingList 索引在其上会被拒绝，`AUTOINDEX` 也不会为其选择 `MAX_SIM*` 度量。null 向量在索引构建和搜索时都会被跳过。

- Zilliz Cloud 仅在某个数据段持有非 null 向量时，才会为 element-nullable 向量子字段的数据段构建向量索引。

- 添加到现有 StructArray Field 的向量子字段始终是 element-nullable 的，因此适用相同的度量规则。你不能在添加请求中绑定索引；需要在子字段存在后单独创建索引。

<a id="applicable-metric-types"></a>
<a id="Applicable-metric-types"></a>

## Index metric 兼容性 \{#index-metric-compatibility}

请选择与 Vector subfield 类型和搜索模式兼容的 Index 类型和 metric 类型：

### EmbeddingList Search\{#embeddinglist-search}

EmbeddingList Search 使用 `MAX_SIM*` metric；`MAX_SIM` 是 `MAX_SIM_COSINE` 的别名：

| Vector subfield data type | Index type | Metric type |
| --- | --- | --- |
| `FLOAT_VECTOR`, `FLOAT16_VECTOR`, `BFLOAT16_VECTOR` | `IVF_FLAT`, `IVF_FLAT_CC`, `HNSW`, `HNSW_SQ`, `HNSW_PQ`, `HNSW_PRQ`, `DISKANN` | `MAX_SIM`, `MAX_SIM_COSINE`, `MAX_SIM_IP`, `MAX_SIM_L2` |
| `INT8_VECTOR` | `HNSW`, `HNSW_SQ`, `HNSW_PQ`, `HNSW_PRQ` | `MAX_SIM`, `MAX_SIM_COSINE`, `MAX_SIM_IP`, `MAX_SIM_L2` |
| `BINARY_VECTOR` | `HNSW` | `MAX_SIM_HAMMING`, `MAX_SIM_JACCARD` |

### Element-level Search\{#element-level-search}

Element-level Search 使用常规 Vector metric：

| Vector subfield 数据类型 | Index type | Metric type |
| --- | --- | --- |
| `FLOAT_VECTOR`, `FLOAT16_VECTOR`, `BFLOAT16_VECTOR`, `INT8_VECTOR` | `AUTOINDEX` | `L2`, `IP`, `COSINE` |
| `BINARY_VECTOR` | `AUTOINDEX` | `HAMMING`, `JACCARD` |

关于特定版本支持和其他限制，请参阅 [StructArray 限制](./struct-array-limits)。

## 创建 Vector Index\{#create-vector-indexes}

使用所选 metric 族为每个 Vector subfield 创建一个 Index：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
index_params = client.prepare_index_params()

# Index for EmbeddingList search.
index_params.add_index(
    field_name="chunks[emb_list_vector]",
    index_name="chunks_emb_list_max_sim",
    index_type="AUTOINDEX",
    metric_type="MAX_SIM_COSINE",
)

# Index for element-level search.
index_params.add_index(
    field_name="chunks[emb]",
    index_name="chunks_emb_cosine",
    index_type="AUTOINDEX",
    metric_type="COSINE",
)

client.create_index(
    collection_name="tech_articles",
    index_params=index_params,
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Arrays;

client.createIndex(CreateIndexReq.builder()
        .collectionName("tech_articles")
        .indexParams(Arrays.asList(
                IndexParam.builder().fieldName("chunks[emb_list_vector]")
                        .indexType(IndexParam.IndexType.AUTOINDEX)
                        .metricType(IndexParam.MetricType.MAX_SIM_COSINE)
                        .indexName("chunks_emb_list_max_sim")
                        .build(),
                IndexParam.builder().fieldName("chunks[emb]")
                        .indexType(IndexParam.IndexType.AUTOINDEX)
                        .metricType(IndexParam.MetricType.COSINE)
                        .indexName("chunks_emb_cosine")
                        .build()))
        .build());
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

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("tech_articles", "chunks[emb_list_vector]", index.NewAutoIndex(entity.MaxSimCosine)).WithIndexName("chunks_emb_list_max_sim"))
if err != nil {
    fmt.Println(err.Error())
    return
}

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("tech_articles", "chunks[emb]", index.NewAutoIndex(entity.COSINE)).WithIndexName("chunks_emb_cosine"))
if err != nil {
    fmt.Println(err.Error())
    return
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let request = CreateIndexRequest::builder()
        .collection_name("tech_articles")
        .index_params(vec![
            IndexParam::new().field_name("chunks[emb_list_vector]")
                .index_name("chunks_emb_list_max_sim")
                .index_type(IndexType::AutoIndex)
                .metric_type(MetricType::MaxSimCosine),
            IndexParam::new().field_name("chunks[emb]")
                .index_name("chunks_emb_cosine")
                .index_type(IndexType::AutoIndex)
                .metric_type(MetricType::Cosine),
        ])
        .build()?;
client.create_index(request).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include <stdexcept>
#include <iostream>
#include "milvus/MilvusClientV2.h"

milvus::IndexDesc emb_list_index("chunks[emb_list_vector]", "chunks_emb_list_max_sim",
    milvus::IndexType::AUTOINDEX, milvus::MetricType::MAX_SIM_COSINE);
milvus::IndexDesc emb_index("chunks[emb]", "chunks_emb_cosine",
    milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE);

milvus::CreateIndexRequest vector_request;
vector_request.WithCollectionName("tech_articles");
vector_request.WithIndexes({emb_list_index, emb_index});

status = client->CreateIndex(vector_request);
if (!status.IsOk()) {
    throw std::runtime_error(status.Message());
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createIndex({
  collection_name: "tech_articles",
  field_name: "chunks[emb_list_vector]",
  index_name: "chunks_emb_list_max_sim",
  index_type: "AUTOINDEX",
  metric_type: "MAX_SIM_COSINE",
});

await client.createIndex({
  collection_name: "tech_articles",
  field_name: "chunks[emb]",
  index_name: "chunks_emb_cosine",
  index_type: "AUTOINDEX",
  metric_type: "COSINE",
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

await client.CreateIndexAsync(new CreateIndexReq
{
    CollectionName = "tech_articles",
    Indexes = new[]
    {
        new IndexParam("chunks[emb_list_vector]", "chunks_emb_list_max_sim", IndexType.AutoIndex, MetricType.MaxSimCosine),
        new IndexParam("chunks[emb]", "chunks_emb_cosine", IndexType.AutoIndex, MetricType.Cosine)
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/indexes/create" \
--header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "tech_articles",
    "indexParams": [
        {
            "fieldName": "chunks[emb_list_vector]",
            "indexName": "chunks_emb_list_max_sim",
            "metricType": "MAX_SIM_COSINE",
            "params": { "index_type": "AUTOINDEX" }
        },
        {
            "fieldName": "chunks[emb]",
            "indexName": "chunks_emb_cosine",
            "metricType": "COSINE",
            "params": { "index_type": "AUTOINDEX" }
        }
    ]
}'
```

</TabItem>

</Tabs>

## 创建 Scalar Index\{#create-scalar-indexes}

当您在 Filter 中使用 StructArray 的 Scalar subfield 时，请为它们创建 Scalar Index。使用相同的 `structArray[subfield]` 路径语法。请为每个 subfield 单独创建 Index，而不是为整个 StructArray 字段创建 Index。

subfield Index 使用数组表示，但其兼容性可能与普通 ARRAY 字段不同。特别是，Boolean StructArray subfield 支持 `INVERTED` 和 `BITMAP`，但不支持显式 `STL_SORT`。对于其他非 Vector subfield 的选择，请参见 [Scalar Index](./scalar-index-overview#supported-field-types)；当两者存在差异时，请以本页的 subfield 特有规则为准。

Scalar Index 不支持用于元素可为空的 subfield，也不支持用于 Scalar `ARRAY` subfield。针对这些 subfield 的 Filter 会在没有 Index 的情况下运行。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
index_params = client.prepare_index_params()

index_params.add_index(
    field_name="chunks[section]",
    index_name="chunks_section_inverted",
    index_type="AUTOINDEX",
)

index_params.add_index(
    field_name="chunks[has_code]",
    index_name="chunks_has_code_inverted",
    index_type="AUTOINDEX",
)

index_params.add_index(
    field_name="chunks[quality_score]",
    index_name="chunks_quality_score_sort",
    index_type="AUTOINDEX",
)

index_params.add_index(
    field_name="chunks[page]",
    index_name="chunks_page_sort",
    index_type="AUTOINDEX",
)

client.create_index(
    collection_name="tech_articles",
    index_params=index_params,
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Arrays;

client.createIndex(CreateIndexReq.builder()
        .collectionName("tech_articles")
        .indexParams(Arrays.asList(
                IndexParam.builder().fieldName("chunks[section]").indexType(IndexParam.IndexType.AUTOINDEX)
                        .indexName("chunks_section_inverted").build(),
                IndexParam.builder().fieldName("chunks[has_code]").indexType(IndexParam.IndexType.AUTOINDEX)
                        .indexName("chunks_has_code_inverted").build(),
                IndexParam.builder().fieldName("chunks[quality_score]").indexType(IndexParam.IndexType.AUTOINDEX)
                        .indexName("chunks_quality_score_sort").build(),
                IndexParam.builder().fieldName("chunks[page]").indexType(IndexParam.IndexType.AUTOINDEX)
                        .indexName("chunks_page_sort").build()))
        .build());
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

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("tech_articles", "chunks[section]", index.NewAutoIndex(entity.MetricType(""))).WithIndexName("chunks_section_inverted"))
if err != nil {
    fmt.Println(err.Error())
    return
}

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("tech_articles", "chunks[has_code]", index.NewAutoIndex(entity.MetricType(""))).WithIndexName("chunks_has_code_inverted"))
if err != nil {
    fmt.Println(err.Error())
    return
}

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("tech_articles", "chunks[quality_score]", index.NewAutoIndex(entity.MetricType(""))).WithIndexName("chunks_quality_score_sort"))
if err != nil {
    fmt.Println(err.Error())
    return
}

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("tech_articles", "chunks[page]", index.NewAutoIndex(entity.MetricType(""))).WithIndexName("chunks_page_sort"))
if err != nil {
    fmt.Println(err.Error())
    return
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let request = CreateIndexRequest::builder()
        .collection_name("tech_articles")
        .index_params(vec![
            IndexParam::new().field_name("chunks[section]").index_name("chunks_section_inverted").index_type(IndexType::AutoIndex),
            IndexParam::new().field_name("chunks[has_code]").index_name("chunks_has_code_inverted").index_type(IndexType::AutoIndex),
            IndexParam::new().field_name("chunks[quality_score]").index_name("chunks_quality_score_sort").index_type(IndexType::AutoIndex),
            IndexParam::new().field_name("chunks[page]").index_name("chunks_page_sort").index_type(IndexType::AutoIndex),
        ])
        .build()?;
client.create_index(request).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include <stdexcept>
#include <iostream>
#include "milvus/MilvusClientV2.h"

milvus::IndexDesc section_index("chunks[section]", "chunks_section_inverted",
    milvus::IndexType::AUTOINDEX);
milvus::IndexDesc has_code_index("chunks[has_code]", "chunks_has_code_inverted",
    milvus::IndexType::AUTOINDEX);
milvus::IndexDesc quality_index("chunks[quality_score]", "chunks_quality_score_sort",
    milvus::IndexType::AUTOINDEX);
milvus::IndexDesc page_index("chunks[page]", "chunks_page_sort",
    milvus::IndexType::AUTOINDEX);

milvus::CreateIndexRequest scalar_request;
scalar_request.WithCollectionName("tech_articles");
scalar_request.WithIndexes({section_index, has_code_index, quality_index, page_index});

status = client->CreateIndex(scalar_request);
if (!status.IsOk()) {
    throw std::runtime_error(status.Message());
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createIndex({
  collection_name: "tech_articles",
  field_name: "chunks[section]",
  index_name: "chunks_section_inverted",
  index_type: "AUTOINDEX",
});

await client.createIndex({
  collection_name: "tech_articles",
  field_name: "chunks[has_code]",
  index_name: "chunks_has_code_inverted",
  index_type: "AUTOINDEX",
});

await client.createIndex({
  collection_name: "tech_articles",
  field_name: "chunks[quality_score]",
  index_name: "chunks_quality_score_sort",
  index_type: "AUTOINDEX",
});

await client.createIndex({
  collection_name: "tech_articles",
  field_name: "chunks[page]",
  index_name: "chunks_page_sort",
  index_type: "AUTOINDEX",
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

await client.CreateIndexAsync(new CreateIndexReq
{
    CollectionName = "tech_articles",
    Indexes = new[]
    {
        new IndexParam("chunks[section]", "chunks_section_inverted", IndexType.AutoIndex),
        new IndexParam("chunks[has_code]", "chunks_has_code_inverted", IndexType.AutoIndex),
        new IndexParam("chunks[quality_score]", "chunks_quality_score_sort", IndexType.AutoIndex),
        new IndexParam("chunks[page]", "chunks_page_sort", IndexType.AutoIndex)
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/indexes/create" \
--header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "tech_articles",
    "indexParams": [
        { "fieldName": "chunks[section]", "indexName": "chunks_section_inverted", "params": { "index_type": "AUTOINDEX" } },
        { "fieldName": "chunks[has_code]", "indexName": "chunks_has_code_inverted", "params": { "index_type": "AUTOINDEX" } },
        { "fieldName": "chunks[quality_score]", "indexName": "chunks_quality_score_sort", "params": { "index_type": "AUTOINDEX" } },
        { "fieldName": "chunks[page]", "indexName": "chunks_page_sort", "params": { "index_type": "AUTOINDEX" } }
    ]
}'
```

</TabItem>

</Tabs>

Scalar Index 是可选的。如需频繁对 `section`、`quality_score`、`page` 或 `has_code` 等 subfield 进行 Filter，请使用它们。示例包括 `element_filter(chunks, $[quality_score] > 0.9)` 和 `MATCH_ANY(chunks, $[section] == "index")`。

## 验证 Index \{#verify-indexes}

```python
indexes = client.list_indexes(
    collection_name="tech_articles",
)

print(indexes)
```

```python
index = client.describe_index(
    collection_name="tech_articles",
    index_name="chunks_emb_cosine",
)

print(index)
```

创建 Index 后，可以 describe Collection 或列出 Index，以确认预期的 subfield path 已创建 Index。

如果你的 SDK 版本暴露了 Index description API，也可以 describe 某个具体 Index。

## 常见错误 \{#common-mistakes}

如果 Index 创建或 Search 失败，请检查上文的路径语法和 metric 规则，并确认目标 subfield 存在于 Struct Schema 中。

## 下一步 \{#next-steps}

1. 要运行 Entity 级 EmbeddingList Search 或 Element-level Vector Search，请阅读 [使用 StructArray 进行基础向量搜索](./search-with-struct-array)。

1. 要在 Search 期间过滤 StructArray Scalar subfield，请阅读 [使用 StructArray 进行过滤搜索](./filtered-search-with-struct-arrays)。

1. 要查看 Index 和 metric 限制，请阅读 [StructArray 限制](./struct-array-limits)。

