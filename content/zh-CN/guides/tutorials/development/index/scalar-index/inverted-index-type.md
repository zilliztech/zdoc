---
title: "INVERTED | Cloud"
slug: /inverted-index-type
sidebar_label: "INVERTED"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "倒排索引（Inverted Index）是一种用于提高文本字段查询性能的索引技术，特别适合快速全文检索。其工作原理是将每个词汇映射到包含该词汇的文档列表（即倒排列表），从而在进行关键词搜索时，可以快速定位相关文档，大大减少检索时间。 | Cloud"
type: origin
token: zh-inverted-index-type
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/inverted-index-type/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# INVERTED

<NextChannel action="exclude">

`INVERTED` 将字段值映射到包含这些字段值的 Entity，以加速标量过滤。

</NextChannel>

<NextChannel action="include">

`INVERTED` 是一种通用标量索引，可将每个不同的字段值映射到包含该值的 Entity。在进行标量过滤时，它无需扫描每个 Entity，而是直接从这些值与 Entity 的映射中查找匹配的 Entity ID。

使用 `INVERTED` 可加速对常见标量字段、包含大量不同值的高基数字段、`ARRAY` 元素以及带类型的 `JSON` 路径的过滤。本页面介绍支持的目标和过滤条件、内存注意事项以及索引创建。

</NextChannel>

## 概述\{#overview}

倒排索引的主要组成部分包括**词项**和**倒排列表**：

- **词项**：词项是文档集合中每个独立的词汇，通常用于文本搜索。词项字典包含所有被分词后的词汇，并按字母顺序排列。

- **倒排列表**：每个词项对应一个倒排列表，其中存储了包含该词项的所有文档的标识符。

例如，有两个文档：

- 文档 1：**"machine learning is amazing"**

- 文档 2：**"deep learning is about AI"**

为了创建倒排索引，Milvus 首先通过分词器（Tokenizer）将每个文档的内容字段按特定规则分割成单独的词汇（即词项或分词），然后创建一个包含所有唯一词项的排序列表，并列出每个词项出现在哪些文档中。结果如下所示：

![PPlAwzWF6hNbU7bKaKwcvKXxnZf](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/PPlAwzWF6hNbU7bKaKwcvKXxnZf.png)

通过倒排索引，可以快速找到包含特定词项（如 "deep learning"）的文档：

- 词项 "deep" 仅出现在文档 2 中。

- 词项 "learning" 出现在文档 1 和文档 2 中。

通过这种方式，倒排索引能够快速锁定包含特定词汇的文档，大大提高检索效率。

<a id="queries-accelerated-by-inverted"></a>
<a id="Queries-accelerated-by-INVERTED"></a>

### 索引目标和过滤器\{#index-targets-and-filters}

下表列出了受支持的 `INVERTED` 索引目标，以及各自可以利用该索引的过滤条件：

| 索引目标 | 可使用该索引的过滤条件 |
| --- | --- |
| `BOOL` 字段 | 等值匹配（`==`、`!=`）和成员匹配（`in`、`not in`）。 |
| 数值字段（`INT8`、`INT16`、`INT32`、`INT64`、`FLOAT`、`DOUBLE`） | 等值匹配、成员匹配和范围匹配（`<`、`<=`、`>`、`>=`）。 |
| `VARCHAR` 字段 | 等值匹配、成员匹配、范围匹配、前缀匹配（例如 `name LIKE "abc%"`），以及通用 LIKE 匹配（例如 `name LIKE "a%b_c"`）。 |
| 普通 `ARRAY` 字段，其元素为 `BOOL`、`INT8`、`INT16`、`INT32`、`INT64`、`FLOAT`、`DOUBLE` 或 `VARCHAR` | 支持元素包含匹配和符合条件的全数组比较。请参见 [数组索引支持](./use-array-fields#Array-index-support)。 |
| 带类型的 JSON 路径 | 适用于已索引类型转换的过滤条件。请指定路径和类型转换参数；有关类型转换兼容性，请参见 [JSON 索引](./json-indexing#understand-cast-types)，有关查询行为，请参见 [JSON 过滤条件详情](./json-indexing#Supported-filters)。 |

<Admonition type="info" icon="📘" title="说明">

> 包括 `AUTOINDEX` 在内的标量索引不支持递归 ARRAY 字段或包含可空元素的数组。有关普通数组过滤条件，请参见 [数组索引支持](./use-array-fields#Array-index-support)；有关子字段规则，请参见 [为 StructArray 字段创建索引](./index-struct-array#create-scalar-indexes)。

</Admonition>

简单后缀（`LIKE "%abc"`）和子串（`LIKE "%abc%"`）过滤条件会使用扫描路径，即使更复杂的 LIKE 模式可以使用此索引。正则表达式过滤条件不会直接使用 INVERTED 模式查找。这些规则在[查询规划简化](./pattern-match#accelerate-pattern-matching-with-indexes)之后适用。

标量 `INVERTED` 索引不会启用基于 token 的 `TEXT_MATCH` 或 `PHRASE_MATCH`；请参见 [文本匹配](./text-match)。

<Admonition type="info" icon="📘" title="说明">

> 这些是索引能力，而不是对有效过滤表达式的限制。有关共享查找约束，请参见 [标量索引](./scalar-index-overview#Filter-execution)。有关 `AND`、`OR`、`NOT` 以及 NULL 测试（`IS NULL`、`IS NOT NULL`），请参见 [基础运算符](./basic-filtering-operators)。

</Admonition>

### 内存注意事项\{#memory-considerations}

对于粗略的已加载内存估算，可使用 `S` 字节，其中 `S` 是构建后的索引在存储压缩前的大小。请在具有代表性的数据上构建索引以获取 `S`；原始字段数据大小不能作为替代。

这些粗略估算涵盖禁用内存映射时已加载索引的内存占用。请按 Segment 分别计算，再对所有已加载的 Segment 和副本求和。

<Admonition type="info" icon="📘" title="说明">

> 请为已加载的字段数据、向量索引、Collection 和索引开销以及临时分配预留额外内存。请使用代表性数据和查询进行验证；数组、JSON、旧版索引格式和内存映射需要单独测量。

</Admonition>

<a id="how-inverted-indexes-work"></a>
<a id="How-INVERTED-indexes-work"></a>

### INVERTED 的工作原理\{#how-inverted-works}

<details>
<summary><strong>查看一个值查找示例</strong></summary>

倒排索引反转了 Entity ID 到字段值的映射关系。图中，**"electronics"** 映射到 ID **1** 和 **3**，而 **"books"** 映射到 ID **2** 和 **5**。

![倒排索引的工作原理](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/b051da6520dabc1f7e1295a22f7a971ac076899887c806655dc8a8088b15c291.png)

对于 `category == "electronics"`，Zilliz Cloud 会从索引中检索 ID **1** 和 **3**，而不是检查每个 Entity 的 category。

</details>

## 创建倒排索引\{#create-inverted-index}

要创建倒排索引，可以使用 `create_index()` 方法，将 `index_type` 参数设置为 `INVERTED` 。

```python
# 准备一个空的IndexParams对象，无需指定任何索引参数
index_params = client.create_index_params()
index_params.add_index(
    field_name="text",  # 要索引的标量字段名称
    index_type="INVERTED",    # 要创建的索引类型
    index_name="inverted_index"  # 要创建的索引名称
)

client.create_index(
    collection_name="my_collection",  # 指定 Collection 名称
    index_params=index_params
)
```

在以上示例中，我们在名为 `my_collection` 的 Collection 的 `text` 字段上创建了倒排索引。`add_index()` 方法用于指定字段名称、索引类型和索引名称。

创建倒排索引后，您可以在搜索查询中使用 `filter` 参数来基于索引字段执行标量过滤。这样可以利用倒排索引高效地缩小搜索结果范围。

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
    index_name="category_index" # Name of the index to drop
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
        .token("YOUR_CLUSTER_TOKEN")
        .build());

client.dropIndex(DropIndexReq.builder()
        .collectionName("my_collection")
        .indexName("category_index")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "log"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

err = client.DropIndex(ctx, milvusclient.NewDropIndexOption("my_collection", "category_index"))
if err != nil {
    log.Fatal(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let client = ClientV2::new(&ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN")).await?;

client
    .drop_index(
        DropIndexRequest::builder()
            .collection_name("my_collection")
            .index_name("category_index")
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

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->DropIndex(milvus::DropIndexRequest()
                           .WithCollectionName("my_collection")
                           .WithIndexName("category_index"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({
    address: "YOUR_CLUSTER_ENDPOINT",
    token: "YOUR_CLUSTER_TOKEN"
});

await client.dropIndex({
    collection_name: "my_collection",
    index_name: "category_index"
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
-d '{
    "collectionName": "my_collection",
    "indexName": "category_index"
}'
```

</TabItem>
</Tabs>

<a id="best-practices"></a>
<a id="Best-practices"></a>

## 使用限制\{#limits}

- 目前，倒排索引（`INVERTED`）支持 INT8、INT16、INT32、INT64、FLOAT、DOUBLE、BOOL、VARCHAR 和 ARRAY 数据类型。对于 JSON 字段，请使用 `json_path` 和 `json_cast_type` 指定要建立倒排索引的路径及其值类型。

