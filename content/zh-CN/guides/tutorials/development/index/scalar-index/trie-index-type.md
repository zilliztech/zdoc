---
title: "TRIE | Cloud"
slug: /trie-index-type
sidebar_label: "TRIE"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`TRIE` 以前缀树结构组织字符串，从而加速精确查找和前缀过滤，例如 `name LIKE \"abc%\"`。 | Cloud"
type: origin
token: zh-trie-index-type
sidebar_position: 195
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/trie-index-type/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# TRIE

`TRIE` 以前缀树结构组织字符串，从而加速精确查找和前缀过滤，例如 `name LIKE "abc%"`。

## 概述\{#overview}

### 支持的数据类型\{#supported-data-types}

仅支持 [VARCHAR 字段](./use-string-field)。对于 JSON 字符串路径，请在 [JSON 索引](./json-indexing) 中选择兼容的索引。

<a id="queries-accelerated-by-trie"></a>
<a id="Queries-accelerated-by-TRIE"></a>

<a id="supported-filters"></a>
<a id="Supported-filters"></a>

### 过滤加速\{#filter-acceleration}

`TRIE` 索引可帮助在 `VARCHAR` 字段上评估以下条件。以下表达式为示例：

| 可使用该索引的过滤条件 | 示例表达式 |
| --- | --- |
| 等值匹配（`==`、`!=`） | `category == "books"` |
| 成员匹配（`in`、`not in`） | `category in ["books", "electronics"]` |
| 前缀匹配 | `category LIKE "elec%"` |
| 范围匹配（`<`、`<=`、`>`、`>=`） | `category >= "a" and category < "m"` |

有关表达式语法，请参见 [基础运算符](./basic-filtering-operators) 和 [模式匹配](./pattern-match)。

<NextChannel action="exclude">

范围评估可能会访问多个已建立索引的字符串。后缀、子串、通用 `LIKE` 和正则表达式模式也可以根据已建立索引的字符串进行评估，但它们可能需要访问许多不同的值。对于子串或正则表达式工作负载，请根据 [NGRAM](./ngram-index-type) 的模式匹配规则进行比较。

</NextChannel>

<NextChannel action="include">

范围评估可能会访问多个已建立索引的字符串。后缀、子串、通用 `LIKE` 和正则表达式模式也可以根据已建立索引的字符串进行评估，但它们可能需要访问许多不同的值。对于子串或正则表达式工作负载，请使用 [FMINDEX](./fmindex-index-type) 和 [NGRAM](./ngram-index-type) 各自的模式匹配规则进行比较。

</NextChannel>

<a id="best-practices"></a>
<a id="Best-practices"></a>

请使用具有代表性的字符串长度、前缀和结果数量来比较查询延迟。

<a id="usage-notes"></a>
<a id="Usage-notes"></a>

<Admonition type="info" icon="📘" title="Notes">

> 这些是索引能力，而不是对有效过滤表达式的限制。有关共享查找约束，请参见 [标量索引](./scalar-index-overview#Filter-execution)。有关 `AND`、`OR`、`NOT` 和 NULL 测试（`IS NULL`、`IS NOT NULL`），请参见 [基础运算符](./basic-filtering-operators)。

</Admonition>

<a id="how-it-works"></a>
<a id="How-it-works"></a>

### TRIE 的工作原理\{#how-trie-works}

<details>
<summary><strong>查看前缀树查找过程</strong></summary>

在构建索引时，Zilliz Cloud 会将字符串插入前缀树中并持久化。字符沿边存储，共享前缀仅存储一次，每个终端节点记录具有该字符串的 Entity ID。

对于等值匹配，遍历树到达精确字符串的终止节点。对于前缀匹配，找到前缀节点并收集其子树中的 ID。查询执行器会收到匹配的 Entity ID。

遍历到字符串节点或前缀节点取决于模式长度；返回匹配项还需要收集关联的 Entity ID。

</details>

## 创建 TRIE 索引\{#create-a-trie-index}

将 `index_type` 设置为 `TRIE`；无需额外索引参数：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")

# Assume you have defined a VARCHAR field named "category" in your collection schema

# Prepare index parameters
index_params = client.prepare_index_params()

# Add TRIE index on the "category" field
# highlight-start
index_params.add_index(
    field_name="category",     # Target VARCHAR field
    index_type="TRIE",         # Index type is TRIE
    index_name="category_trie" # Optional, name your index
)
# highlight-end

# Create the index on the collection
client.create_index(
    collection_name="product_catalog",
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
        .collectionName("product_catalog")
        .indexParams(Collections.singletonList(IndexParam.builder()
                .fieldName("category")
                .indexType(IndexParam.IndexType.TRIE)
                .indexName("category_trie")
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

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("product_catalog", "category", index.NewTrieIndex()).WithIndexName("category_trie"))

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
            .collection_name("product_catalog")
            .index_param(
                IndexParam::new()
                    .field_name("category")
                    .index_type(IndexType::Trie)
                    .index_name("category_trie"),
            )
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include <iostream>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();

auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT"));

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->CreateIndex(milvus::CreateIndexRequest().WithCollectionName("product_catalog")
        .AddIndex(milvus::IndexDesc("category", "category_trie", milvus::IndexType::TRIE)));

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
    collection_name: "product_catalog",
    field_name: "category",
    index_type: "TRIE",
    index_name: "category_trie",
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
    "collectionName": "product_catalog",
    "indexParams": [
        {
            "fieldName": "category",
            "indexName": "category_trie",
            "indexType": "TRIE"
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

使用 `drop_index()` 方法从 Collection 中删除现有索引。

<Admonition type="info" icon="📘" title="Notes">

> 有关删除标量索引时的释放要求，请参见 [标量索引](./scalar-index-overview#Drop-index-compatibility)。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
client.drop_index(
    collection_name="product_catalog",   # Name of the collection
    index_name="category_trie"           # Name of the index to drop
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
        .collectionName("product_catalog")
        .indexName("category_trie")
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

err = cli.DropIndex(ctx, milvusclient.NewDropIndexOption("product_catalog", "category_trie"))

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
            .collection_name("product_catalog")
            .index_name("category_trie")
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include <iostream>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();

auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT"));

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->DropIndex(milvus::DropIndexRequest()
        .WithCollectionName("product_catalog")
        .WithIndexName("category_trie"));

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
    collection_name: "product_catalog",
    index_name: "category_trie",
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
    "collectionName": "product_catalog",
    "indexName": "category_trie"
}'

# {
#     "code": 0,
#     "data": {}
# }
```

</TabItem>

</Tabs>
