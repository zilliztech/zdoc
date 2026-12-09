---
title: "STL_SORT | Cloud"
slug: /slt-sort-index-type
sidebar_label: "STL_SORT"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在 Zilliz Cloud 中使用 `STLSORT` 索引，可以将如 `INT8` 与 `INT16` 这一类数值类字段，`VARCHAR` 字段或 `TIMESTAMPTZ` 字段的中的值按照既定的方式排列，进而强化在上述字段中进行查询时的性能。 | Cloud"
type: origin
token: zh-slt-sort-index-type
sidebar_position: 195
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/slt-sort-index-type/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# STL_SORT

`STL_SORT` 会按排序顺序存储值，以加速值查找、范围过滤和字符串前缀匹配。

## 概述\{#overview}

### 支持的数据类型\{#supported-data-types}

- 数值字段（例如，`INT8`、`INT16`、`INT32`、`INT64`、`FLOAT`、`DOUBLE`）。有关详细信息，请参阅 [布尔值与数值](./use-number-field)。

- `VARCHAR` 字段。有关详细信息，请参阅 [字符串字段](./use-string-field)。

- `TIMESTAMPTZ` 字段。有关详细信息，请参阅 [TIMESTAMPTZ 字段](./use-timestamptz-field)。

对于 StructArray 中的数值、VARCHAR 或 TIMESTAMPTZ 子字段，请参阅 [为 StructArray 字段创建索引](./index-struct-array#create-scalar-indexes)。普通 ARRAY 字段不支持 `STL_SORT`；有关其索引选择，请参阅 [数组索引支持](./use-array-fields#Array-index-support)。

对于被转换为 `DOUBLE` 或 `VARCHAR` 的 JSON 路径，请先查看 [JSON 索引要求](./json-indexing#index-requirements)，然后再选择 `STL_SORT`。

<a id="queries-accelerated-by-stlsort"></a>
<a id="Queries-accelerated-by-STLSORT"></a>

<a id="supported-filters"></a>
<a id="Supported-filters"></a>

### 过滤加速\{#filter-acceleration}

在满足字段和类型转换兼容性的前提下，`STL_SORT` 索引可以帮助评估以下条件：

- 等值比较（`==`、`!=`）和成员判断（`in`、`not in`）。
- 范围比较：`<`、`<=`、`>`、`>=`，包括诸如 `10 <= price < 50` 这类区间。
- VARCHAR 前缀匹配，例如 `name LIKE "abc%"`。
- 对符合条件的 JSON 标量路径进行比较。请参阅 [JSON 过滤](./json-indexing#Supported-filters)。

对于后缀、子字符串、通用 LIKE 和正则表达式过滤，Zilliz Cloud 可以针对索引中存储的字符串评估该模式。这可能需要访问大量不同的字符串。有关语法和查询规划简化，请参阅 [模式匹配](./pattern-match)。

<Admonition type="info" icon="📘" title="说明">

> 这些是索引能力，而非对有效过滤表达式的限制。有关共享查找约束，请参见 [标量索引](./scalar-index-overview#Filter-execution)。有关 `AND`、`OR`、`NOT` 以及 NULL 测试（`IS NULL`、`IS NOT NULL`），请参见 [基本运算符](./basic-filtering-operators)。

</Admonition>

<a id="usage-notes"></a>
<a id="Usage-notes"></a>

### 内存注意事项\{#memory-considerations}

显式 `STL_SORT` 索引不支持内存映射模式。

对于没有 NULL 值的数值和时间戳字段，请使用以下以字节为单位的粗略估算值。`N` 是 Entity 数量：

| 字段类型 | 估算值 |
| --- | --- |
| `INT8`、`INT16`、`INT32`、`FLOAT` | `12 * N` |
| `INT64`、`DOUBLE`、`TIMESTAMPTZ` | `20 * N` |
| `VARCHAR` | 请使用代表性数据测量；加载内存取决于字符串存储、不同值数量和倒排列表容量。 |

将字节数除以 `1024 * 1024` 即可转换为 MiB。一百万个非 NULL INT64 值的主要索引结构约需 19 MiB。请在加载后测量 VARCHAR 索引：序列化索引大小不包括所有内存中的字符串和倒排列表分配。

这些粗略估算值涵盖禁用内存映射时的已加载索引内存。请按 Segment 分别计算，然后对所有已加载的 Segment 和副本求和。

<Admonition type="info" icon="📘" title="说明">

> 请为已加载的字段数据、向量索引、Collection 和索引开销以及临时分配预留额外内存。请使用代表性数据和查询进行验证；数组、JSON、旧版索引格式和内存映射需要单独测量。

</Admonition>

<a id="how-it-works"></a>
<a id="How-it-works"></a>

### STL_SORT 的工作原理\{#how-stlsort-works}

<details>
<summary><strong>查看排序和查找过程</strong></summary>

在索引构建过程中，Zilliz Cloud 会将字段值与 Entity ID 配对，并使用 [std::sort](https://en.cppreference.com/w/cpp/algorithm/sort.html) 按升序排序，然后持久化排序后的数组。

对于等值查询和范围查询，二分查找（[std::lower_bound](https://en.cppreference.com/w/cpp/algorithm/lower_bound.html) 和 [std::upper_bound](https://en.cppreference.com/w/cpp/algorithm/upper_bound.html)）会定位匹配区间。查询执行器将接收该区间内的 Entity ID。

这将查询复杂度从 **O(n)**（全量扫描）降低至 **O(log n + m)**，其中 *m* 为匹配结果数量。

</details>

## 创建 STL_SORT 索引\{#create-an-stlsort-index}

将 `index_type` 设置为 `STL_SORT`；无需额外索引参数。以下示例为 `TIMESTAMPTZ` 字段创建索引：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")

# Assume you have defined a TIMESTAMPTZ field named "tsz" in your collection schema

# Prepare index parameters

index_params = client.prepare_index_params()

# Add STL_SORT index on the "tsz" field

index_params.add_index(

    field_name="tsz",
    index_type="STL_SORT",
    index_name="tsz_index",
    params={}
)

# Create the index on the collection

client.create_index(

    collection_name="tsz_demo",
    index_params=index_params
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

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()

        .uri("YOUR_CLUSTER_ENDPOINT")

        .build());

client.createIndex(CreateIndexReq.builder()

        .collectionName("tsz_demo")

        .indexParams(Collections.singletonList(IndexParam.builder()

                .fieldName("tsz")

                .indexType(IndexParam.IndexType.STL_SORT)

                .indexName("tsz_index")

                .build()))

        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "log"

    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
})

if err != nil {
    log.Fatal("failed to connect to milvus server: ", err.Error())
}

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("tsz_demo", "tsz", index.NewSortedIndex()).WithIndexName("tsz_index"))

if err != nil {
    log.Fatal("failed to create index: ", err.Error())
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT");

let client = ClientV2::new(&config).await?;

client

    .create_index(

        CreateIndexRequest::builder()

            .collection_name("tsz_demo")

            .index_param(

                IndexParam::new()

                    .field_name("tsz")

                    .index_type(IndexType::StlSort)

                    .index_name("tsz_index"),
            )

            .build()?,
    )

    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include <iostream>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();

auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT"));

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->CreateIndex(milvus::CreateIndexRequest().WithCollectionName("tsz_demo")

        .AddIndex(milvus::IndexDesc("tsz", "tsz_index", milvus::IndexType::STL_SORT, milvus::MetricType::L2)));

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT" });

await client.createIndex({
    collection_name: "tsz_demo",
    field_name: "tsz",
    index_type: "STL_SORT",
    index_name: "tsz_index",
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

--header "Request-Timeout: 10" \

-d '{
    "collectionName": "tsz_demo",
    "indexParams": [
        {
            "fieldName": "tsz",
            "indexName": "tsz_index",
            "indexType": "STL_SORT"
        }
    ]
}'

# {
#     "code": 0,
#     "data": {}
# }
```

</TabItem>
</Tabs>

## 删除索引\{#drop-an-index}

您也可以使用 `drop_index()` 从 Collection 中删除指定字段上的索引。

<Admonition type="info" title="说明">

如果您的集群与 Milvus v2.6.x 兼容，您可以删除标量字段上的索引，无须对 Collection 执行 Release 操作。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.drop_index(

    collection_name="tsz_demo",
    index_name="tsz_index"
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.index.request.DropIndexReq;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()

        .uri("YOUR_CLUSTER_ENDPOINT")

        .build());

client.dropIndex(DropIndexReq.builder()

        .collectionName("tsz_demo")

        .indexName("tsz_index")

        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "log"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
})

if err != nil {
    log.Fatal("failed to connect to milvus server: ", err.Error())
}

err = cli.DropIndex(ctx, milvusclient.NewDropIndexOption("tsz_demo", "tsz_index"))

if err != nil {
    log.Fatal("failed to drop index: ", err.Error())
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT");

let client = ClientV2::new(&config).await?;

client

    .drop_index(

        DropIndexRequest::builder()

            .collection_name("tsz_demo")

            .index_name("tsz_index")

            .build()?,
    )

    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include <iostream>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();

auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT"));

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->DropIndex(milvus::DropIndexRequest()

        .WithCollectionName("tsz_demo")

        .WithIndexName("tsz_index"));

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT" });

await client.dropIndex({
    collection_name: "tsz_demo",
    index_name: "tsz_index",
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"

export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \

--url "${CLUSTER_ENDPOINT}/v2/vectordb/indexes/drop" \

--header "Authorization: Bearer ${TOKEN}" \

--header "Content-Type: application/json" \

--header "Request-Timeout: 10" \

-d '{
    "collectionName": "tsz_demo",
    "indexName": "tsz_index"
}'

# {
#     "code": 0,
#     "data": {}
# }
```

</TabItem>
</Tabs>

