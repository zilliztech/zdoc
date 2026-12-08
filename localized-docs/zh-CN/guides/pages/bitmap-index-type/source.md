---
title: "BITMAP"
description: "Bitmap 索引是一种用于优化低基数标量字段（非主键列）查询性能的索引类型。基数（Cardinality）是指字段中不同值的数量。低基数字段通常包含有限的不同值。例如，`color` 字段若只包含 `red`、`green`、`blue` 三种值，即认为是低基数字段。"
---

# BITMAP

Bitmap 索引是一种用于优化低基数标量字段（非主键列）查询性能的索引类型。基数（Cardinality）是指字段中不同值的数量。低基数字段通常包含有限的不同值。例如，`color` 字段若只包含 `red`、`green`、`blue` 三种值，即认为是低基数字段。

相较于其他类型的索引，Bitmap 索引在处理低基数字段时，能够提供更高的空间效率和更快的查询速度。其工作原理是将字段值转换为紧凑的二进制格式（即 0 和 1）。通过对这些二进制数据执行高效的位运算，能够显著减少标量查询的检索时间。

## 概述\{#overview}

Bitmap 名称由 "Bit" 和 "Map" 两部分组成。"Bit" 指的是计算机中最小的数据单位，只能存储 0 或 1 两种值；而 "Map" 则表示将数据转换和组织为 0 和 1 序列的过程。

Bitmap 索引主要由键值（Key）和对应的 Bitmap 两部分构成。键值代表了索引字段中的唯一值，而每个键值都对应着一个 Bitmap。这个 Bitmap 实际上是一个二进制数组，比如 [0, 1, 1, 1, 0]，数组长度等于 Collection 中的记录总数。如果某条记录的索引字段值与特定的键值相匹配，那么在对应的 Bitmap 中，这条记录对应的 Bit 就会被设置为 1；否则，它将为 0。

假设有一个文档集合，其中包含**类别**和**是否公开**两个字段。我们需要检索属于**科技**类别并且**公开**的文档。在这种情况下，我们 Bitmap 索引的键值就是**科技**和**公开**。

![H1tVwJSQrh7VwmbrXNYcgi2Sn4e](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/H1tVwJSQrh7VwmbrXNYcgi2Sn4e.png)

如上图，对于**科技**和**公开**字段值的 Bitmap 索引如下：

- **科技**：[1, 0, 1, 0, 0]，表示只有第 1 和第 3 个文档属于**科技**类别。

- **公开**：[1, 0, 0, 1, 0]，表示只有第 1 和第 4 个文档为**公开**文档。

要找到同时满足这两个条件的文档，我们基于这两个 Bitmap 索引执行 AND 操作。结果为 [1, 0, 0, 0, 0]，表明只有第一个文档（ID为 1）同时满足两个条件。通过使用 Bitmap 索引和高效的位运算，我们能够快速缩小搜索范围，避免了全表扫描。

### 索引目标与过滤条件\{#index-targets-and-filters}

要显式创建 `BITMAP` 索引，请从下表中选择一个非主键目标。每一行都列出了一个受支持的目标以及该索引可以帮助评估的过滤条件：

| 索引目标 | 可使用该索引的过滤条件 |
| --- | --- |
| `BOOL` 字段 | 等于（`==`、`!=`）和成员资格（`in`、`not in`）。 |
| 整数字段（`INT8`、`INT16`、`INT32`、`INT64`） | 等于、成员资格和范围（`<`、`<=`、`>`、`>=`）。 |
| `VARCHAR` 字段 | 等于、成员资格、范围以及 [LIKE 或正则表达式模式](./pattern-match)。模式评估可能访问许多不同的已索引字符串。 |
| 普通 `ARRAY` 字段，其元素为 `BOOL`、`INT8`、`INT16`、`INT32`、`INT64` 或 `VARCHAR` | `ARRAY_CONTAINS`、`ARRAY_CONTAINS_ANY`、`ARRAY_CONTAINS_ALL`。请参见 [Array 索引支持](./use-array-fields#Array-index-support)。 |
| 转换为 `BOOL` 或 `VARCHAR` 的 JSON 路径 | 上述对应的布尔值或字符串值的过滤条件，并需满足 [JSON 索引要求](./json-indexing#index-requirements)。 |

<Admonition type="info" icon="📘" title="Notes">

> 包括 `AUTOINDEX` 在内的标量索引不支持递归 ARRAY 字段或包含可空元素的数组。有关普通 Array 的过滤条件，请参见 [Array 索引支持](./use-array-fields#Array-index-support)；有关子字段规则，请参见 [为 StructArray 字段建立索引](./index-struct-array#create-scalar-indexes)。

</Admonition>

对于 ARRAY 目标，`BITMAP` 用于处理元素包含过滤条件，而不是整个 Array 的等值比较、按位置访问元素或 Array 长度。请参见 [Array 索引支持](./use-array-fields#Array-index-support)。

对于这些显式目标之外的自动选择，请参见 [AUTOINDEX 行为](./scalar-index-overview#autoindex-behavior)。

<Admonition type="info" icon="📘" title="Notes">

> 这些是索引能力，而非对有效过滤表达式的限制。有关共享查找约束，请参见 [标量索引](./scalar-index-overview#Filter-execution)。对于 `AND`、`OR`、`NOT` 以及 NULL 测试（`IS NULL`、`IS NOT NULL`），请参见 [基础运算符](./basic-filtering-operators)。

</Admonition>

### 内存注意事项\{#memory-considerations}

内存和查询成本取决于不同值的数量及其分布。请使用具有代表性的过滤条件对索引进行比较，而不是将固定的基数视为通用性能阈值。

对于密集位图，按字节数粗略估算值为 `(D + 1) * N / 8`，其中 `N` 是 Entity 数量，`D` 是不同值的数量。该估算值包括每个不同值一个位图，以及一个用于有效性的位图。值存储和其他开销会增加估算值；在 64 位系统上，可选的偏移缓存大约会增加 `8 * N` 字节。压缩位图表示的内存使用情况可能有显著差异。

这些粗略估算涵盖禁用内存映射情况下的已加载索引内存。请按 Segment 计算，然后汇总所有已加载 Segment 和副本的内存。

<Admonition type="info" icon="📘" title="Notes">

> 请为已加载的字段数据、向量索引、Collection 和索引开销以及临时分配预留额外内存。请使用代表性数据和查询进行验证；数组、JSON、旧版索引格式和内存映射需要单独测量。

</Admonition>

### BITMAP 的工作原理\{#how-bitmap-works}

<details>
<summary><strong>查看 bitmap 过滤示例</strong></summary>

BITMAP 索引会将每个不同的字段值与一个 bitmap 相关联。每个 bit 对应一个 Entity：**1** 表示该 Entity 具有该值，**0** 表示不具有该值。

例如，要查找 **Tech** 分类中的公开文档，请组合 **Category = Tech** 和 **Public = true** 的 bitmap：

![Bitmap](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/cb98c77741e110603c84b20f34c1273ba3b902680d68767bc8990d0fc27d8c3d.png)

如图所示，**Category** 和 **Public** 的 bitmap 索引如下：

- **Tech**：[1, 0, 1, 0, 0]，表示只有第 1 和第 3 个文档属于 **Tech** 分类。

- **Public**：[1, 0, 0, 1, 0]，表示只有第 1 和第 4 个文档对 **Public** 开放。

要查找同时满足这两个条件的文档，我们对这两个 bitmap 执行按位 AND 运算：

- **Tech** AND **Public**：[1, 0, 0, 0, 0]

只有第一篇文档（**ID 1**）同时满足这两个条件。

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

要创建 Bitmap 索引，可以使用 `create_index()` 方法，将 `index_type` 参数设置为 `BITMAP` 。

在以上示例中，我们在名为 `my_collection` 的 Collection 的 `category` 字段上创建了 Bitmap 索引。`add_index()` 方法用于指定字段名称、索引类型和索引名称。

创建 Bitmap 索引后，您可以在搜索查询中使用 `filter` 参数来基于索引字段执行标量过滤。这样可以利用 Bitmap 索引高效地缩小搜索结果范围。关于更多详细信息，请参考[过滤表达式概览](./filtering-overview)。

在标量过滤中，Bitmap 索引可能无法加速某些二元算术运算，如 `A % 10 == 1` 或 `A - 100 > 10`。此类条件表达式需要逐行扫描数据，因此在这种情况下，Bitmap 索引的性能可能不会优于未索引字段的查询。

## 删除索引\{#drop-an-index}

您也可以使用 `drop_index()` 从 Collection 中删除指定字段上的索引。

<NextChannel action="exclude">

<Admonition type="info" title="说明">

如果您的集群与 Milvus v2.6.x 兼容，您可以删除标量字段上的索引，无须对 Collection 执行 Release 操作。

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" icon="📘" title="Notes">

</Admonition>

</NextChannel>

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

```cpp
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

