---
title: "BITMAP | Cloud"
slug: /bitmap-index-type
sidebar_label: "BITMAP"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Bitmap 索引是一种用于优化低基数标量字段（非主键列）查询性能的索引类型。基数（Cardinality）是指字段中不同值的数量。低基数字段通常包含有限的不同值。例如，`color` 字段若只包含 `red`、`green`、`blue` 三种值，即认为是低基数字段。 | Cloud"
type: origin
token: zh-bitmap-index-type
sidebar_position: 191
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/bitmap-index-type/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# BITMAP

`BITMAP` 可加速对低基数字段（如状态码和分类）的标量过滤。基数（Cardinality）是字段中不同值的数量。本页介绍支持的过滤条件、字段限制和索引创建。

## 概述\{#overview}

{/* Preserve the published #Limits link and the filter link used by related pages. These anchors are not headings. */}

<a id="limits"></a>
<a id="Limits"></a>
<a id="queries-accelerated-by-bitmap"></a>
<a id="Queries-accelerated-by-BITMAP"></a>

### 索引目标与过滤条件\{#index-targets-and-filters}

要显式创建 `BITMAP` 索引，请从下表中选择一个非主键目标。表中每一行都列出了一个受支持的目标以及该索引可帮助评估的过滤条件：

| 索引目标 | 可使用该索引的过滤条件 |
| --- | --- |
| `BOOL` 字段 | 相等性（`==`、`!=`）和成员关系（`in`、`not in`）。 |
| 整数字段（`INT8`、`INT16`、`INT32`、`INT64`） | 相等性、成员关系和范围（`<`、`<=`、`>`、`>=`）。 |
| `VARCHAR` 字段 | 相等性、成员关系、范围，以及 [LIKE 或正则表达式模式](./pattern-match)。模式评估可能访问大量不同的已索引字符串。 |
| 普通 `ARRAY` 字段，其元素为 `BOOL`、`INT8`、`INT16`、`INT32`、`INT64` 或 `VARCHAR` | `ARRAY_CONTAINS`、`ARRAY_CONTAINS_ANY`、`ARRAY_CONTAINS_ALL`。请参见 [数组索引支持](./use-array-fields#Array-index-support)。 |
| 转换为 `BOOL` 或 `VARCHAR` 的 JSON 路径 | 适用于上述对应布尔值或字符串值的过滤条件，并需满足 [JSON 索引要求](./json-indexing#index-requirements)。 |

<Admonition type="info" icon="📘" title="说明">

> 包括 `AUTOINDEX` 在内的标量索引不支持递归 ARRAY 字段或包含可空元素的数组。有关普通数组的过滤条件，请参见 [数组索引支持](./use-array-fields#Array-index-support)；有关子字段规则，请参见 [为 StructArray 字段创建索引](./index-struct-array#create-scalar-indexes)。

</Admonition>

对于 ARRAY 目标，`BITMAP` 仅用于元素包含过滤条件，不用于整个数组的相等性过滤、按位置访问元素或数组长度。请参见 [数组索引支持](./use-array-fields#Array-index-support)。

对于这些显式目标之外的自动选择，请参见 [AUTOINDEX 行为](./scalar-index-overview#autoindex-behavior)。

<Admonition type="info" icon="📘" title="说明">

> 这些是索引能力，而不是对有效过滤表达式的限制。有关通用查找约束，请参见 [标量索引](./scalar-index-overview#Filter-execution)。有关 `AND`、`OR`、`NOT` 以及 NULL 测试（`IS NULL`、`IS NOT NULL`），请参见 [基础运算符](./basic-filtering-operators)。

</Admonition>

### 内存考量\{#memory-considerations}

内存和查询成本取决于不同值的数量及其分布。请使用具有代表性的过滤条件来比较索引，而不是将固定的基数阈值视为通用的性能分界点。

对于稠密位图，以字节为单位的粗略估算值为 `(D + 1) * N / 8`，其中 `N` 是 Entity 数量，`D` 是不同取值的数量。该估算包含每个不同取值一个位图以及一个用于有效性的位图。值存储和其他开销会增加估算值；在 64 位系统上，可选的偏移缓存大约会增加 `8 * N` 字节。压缩位图表示的内存占用可能会有显著差异。

这些粗略估算值涵盖禁用内存映射时已加载索引的内存。请按每个 Segment 分别计算，然后将所有已加载 Segment 和副本的结果相加。

<Admonition type="info" icon="📘" title="说明">

> 请为已加载的字段数据、向量索引、Collection 和索引开销以及临时分配预留额外内存。请使用代表性数据和查询进行验证；数组、JSON、旧版索引格式和内存映射需要单独测量。

</Admonition>

### BITMAP 的工作原理\{#how-bitmap-works}

<details>
<summary><strong>查看一个位图过滤示例</strong></summary>

位图索引将每个不同的字段取值与一个位图关联。每个位对应一个 Entity：**1** 表示该 Entity 具有该取值，**0** 表示不具有。

例如，要查找 **Tech** 类别中的公开文档，请合并 **Category = Tech** 和 **Public = true** 的位图：

![Bitmap](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/cb98c77741e110603c84b20f34c1273ba3b902680d68767bc8990d0fc27d8c3d.png)

如图所示，**Category** 和 **Public** 的位图索引分别为：

- **Tech**：[1, 0, 1, 0, 0]，表示只有第 1 个和第 3 个文档属于 **Tech** 类别。

- **Public**：[1, 0, 0, 1, 0]，表示只有第 1 个和第 4 个文档对 **Public** 开放。

要找到同时满足这两个条件的文档，需要对这两个 Bitmap 执行按位 AND 运算：

- **Tech** AND **Public**：[1, 0, 0, 0, 0]

只有第一个文档（**ID 1**）同时满足这两个条件。

</details>

## 创建 Bitmap 索引\{#create-a-bitmap-index}

```python
# 准备一个空的IndexParams对象，无需指定任何索引参数
index_params = client.create_index_params()

index_params.add_index(
    field_name="category",  # 要索引的标量字段名称
    index_type="BITMAP",    # 要创建的索引类型
    index_name="category_bitmap_index"  # 要创建的索引名称
)

client.create_index(
    collection_name="my_collection",  # 指定 Collection 名称
    index_params=index_params
)
```

要在 Zilliz Cloud 中创建 Bitmap 索引，可以使用 `create_index()` 方法，并将 `index_type` 参数设置为 `"BITMAP"`。

这会在 `my_collection.category` 上创建索引。请在查询或搜索 `filter` 中使用该字段；请参阅[过滤表达式概览](./filtering-overview)。

## 删除索引\{#drop-an-index}

您也可以使用 `drop_index()` 从 Collection 中删除指定字段上的索引。

<Admonition type="info" title="说明">

如果您的集群与 Milvus v2.6.x 兼容，您可以删除标量字段上的索引，无须对 Collection 执行 Release 操作。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.drop_index(
    collection_name="my_collection",   # Name of the collection
    index_name="category_bitmap_index" # Name of the index to drop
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

        .collectionName("my_collection")

        .indexName("category_bitmap_index")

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

err = cli.DropIndex(ctx, milvusclient.NewDropIndexOption("my_collection", "category_bitmap_index"))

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

            .collection_name("my_collection")

            .index_name("category_bitmap_index")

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

        .WithCollectionName("my_collection")

        .WithIndexName("category_bitmap_index"));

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
    collection_name: "my_collection",
    index_name: "category_bitmap_index",
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Index;

await client.DropIndexAsync(new DropIndexReq
{
    CollectionName = "my_collection", // Name of the collection
    IndexName = "category_bitmap_index" // Name of the index to drop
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
    "collectionName": "my_collection",
    "indexName": "category_bitmap_index"
}'

# {
#     "code": 0,
#     "data": {}
# }
```

</TabItem>
</Tabs>

