---
title: "INVERTED"
description: "倒排索引（Inverted Index）是一种用于提高文本字段查询性能的索引技术，特别适合快速全文检索。其工作原理是将每个词汇映射到包含该词汇的文档列表（即倒排列表），从而在进行关键词搜索时，可以快速定位相关文档，大大减少检索时间。"
---

# INVERTED

倒排索引（Inverted Index）是一种用于提高文本字段查询性能的索引技术，特别适合快速全文检索。其工作原理是将每个词汇映射到包含该词汇的文档列表（即倒排列表），从而在进行关键词搜索时，可以快速定位相关文档，大大减少检索时间。

在 Milvus 中，倒排索引基于 [Tantivy](https://github.com/quickwit-oss/tantivy) 实现，Tantivy 是一个高效的全文搜索引擎库，这使得倒排索引能够支持多种查询类型，如[全文搜索](./full-text-search)、[精确文本匹配](./text-match)等。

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

### 索引目标与过滤条件\{#index-targets-and-filters}

下表列出了支持的 `INVERTED` 索引目标，以及该索引可辅助评估的过滤条件：

| 索引目标 | 可以使用该索引的过滤条件 |
| --- | --- |
| `BOOL` 字段 | 等值匹配（`==`、`!=`）和成员匹配（`in`、`not in`）。 |
| 数值字段（`INT8`、`INT16`、`INT32`、`INT64`、`FLOAT`、`DOUBLE`） | 等值匹配、成员匹配和范围匹配（`<`、`<=`、`>`、`>=`）。 |
| `VARCHAR` 字段 | 等值匹配、成员匹配、范围匹配、前缀匹配（例如 `name LIKE "abc%"`），以及通用 LIKE（例如 `name LIKE "a%b_c"`）。 |
| 普通 `ARRAY` 字段（包含 `BOOL`、`INT8`、`INT16`、`INT32`、`INT64`、`FLOAT`、`DOUBLE` 或 `VARCHAR` 元素） | 元素包含以及符合条件的整个数组比较。请参见 [数组索引支持](./use-array-fields#Array-index-support)。 |
| 类型化 JSON 路径 | 适用于索引转换类型的过滤条件。请指定路径和转换参数；有关转换兼容性，请参见 [JSON 索引](./json-indexing#understand-cast-types)，有关查询行为，请参见 [JSON 过滤条件详情](./json-indexing#Supported-filters)。 |

<Admonition type="info" icon="📘" title="Notes">

> 标量索引（包括 `AUTOINDEX`）不支持递归 ARRAY 字段或包含可空元素的数组。有关普通数组过滤条件，请参见 [数组索引支持](./use-array-fields#Array-index-support)；有关子字段规则，请参见 [为 StructArray 字段创建索引](./index-struct-array#create-scalar-indexes)。

</Admonition>

简单后缀（`LIKE "%abc"`）和子串（`LIKE "%abc%"`）过滤条件使用扫描路径，即使更复杂的 LIKE 模式可以使用该索引。正则表达式过滤条件不使用直接的 INVERTED 模式查找。这些规则在 [查询计划简化](./pattern-match#accelerate-pattern-matching-with-indexes) 之后应用。

标量 `INVERTED` 索引不会启用基于分词的 `TEXT_MATCH` 或 `PHRASE_MATCH`；请参见 [文本匹配](./text-match)。

<Admonition type="info" icon="📘" title="Notes">

这些是索引能力，而不是对有效过滤表达式的限制。有关共用的查找约束，请参见 [标量索引](./scalar-index-overview#Filter-execution)。有关 `AND`、`OR`、`NOT` 和 NULL 测试（`IS NULL`、`IS NOT NULL`），请参见 [基础运算符](./basic-filtering-operators)。

</Admonition>

### 内存注意事项\{#memory-considerations}

若需粗略估算已加载内存，请使用 `S` 字节，其中 `S` 是存储压缩前构建的索引大小。请在代表性数据上构建索引以获取 `S`；原始字段数据大小不能替代该值。

这些粗略估算涵盖禁用内存映射时的已加载索引内存。请按每个 Segment 计算，然后汇总所有已加载 Segment 和副本。

<Admonition type="info" icon="📘" title="Notes">

> 请为已加载的字段数据、向量索引、Collection 和索引开销以及临时分配预留额外内存。请使用代表性数据和查询进行验证；数组、JSON、旧版索引格式和内存映射需要单独测量。

</Admonition>

<a id="how-inverted-indexes-work"></a>
<a id="How-INVERTED-indexes-work"></a>

### INVERTED 的工作原理\{#how-inverted-works}

<details>
<summary><strong>查看值查找示例</strong></summary>

倒排索引反转了从 Entity ID 到字段值的映射。图中，**"electronics"** 映射到 ID **1** 和 **3**，而 **"books"** 映射到 ID **2** 和 **5**。

![倒排索引的工作原理](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/b051da6520dabc1f7e1295a22f7a971ac076899887c806655dc8a8088b15c291.png)

对于 `category == "electronics"`，Zilliz Cloud 从索引中检索 ID **1** 和 **3**，而不是检查每个 Entity 的类别。

</details>

## 在非 JSON 字段上创建索引\{#create-indexes-on-non-json-fields}

要在非 JSON 字段上创建索引，请按照以下步骤操作：

1. 准备您的索引参数：

    <Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>

    <TabItem value='python'>

    ```python
    from pymilvus import MilvusClient

    client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT") # Replace with your server address

    # Create an empty index parameter object
    index_params = client.prepare_index_params()
    ```

    </TabItem>

    <TabItem value='java'>

    ```java
    import io.milvus.v2.client.ConnectConfig;
    import io.milvus.v2.client.MilvusClientV2;

    // Initialize Milvus client
    MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
            .uri("YOUR_CLUSTER_ENDPOINT") // Replace with your server address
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

    ctx, cancel := context.WithCancel(context.Background())
    defer cancel()

    // Initialize Milvus client
    client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
        Address: "YOUR_CLUSTER_ENDPOINT", // Replace with your server address
    })
    if err != nil {
        fmt.Println(err.Error())
        // handle error
    }
    ```

    </TabItem>

    <TabItem value='rust'>

    ```rust
    use milvus::v2::prelude::*;

    // Initialize Milvus client
    let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT"); // Replace with your server address
    let client = ClientV2::new(&config).await?;
    ```

    </TabItem>

    <TabItem value='c++'>

    ```cpp
    #include "milvus/MilvusClientV2.h"

    // Initialize Milvus client
    auto client = milvus::MilvusClientV2::Create();
    auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT")); // Replace with your server address
    if (!status.IsOk()) {
        std::cout << status.Message() << std::endl;
    }
    ```

    </TabItem>

    <TabItem value='javascript'>

    ```javascript
    import { MilvusClient } from "@zilliz/milvus2-sdk-node";

    // Initialize Milvus client
    const client = new MilvusClient({
        address: "YOUR_CLUSTER_ENDPOINT", // Replace with your server address
    });
    ```

    </TabItem>

    <TabItem value='bash'>

    ```bash
    export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
    export TOKEN="YOUR_CLUSTER_TOKEN"
    ```

    </TabItem>

    </Tabs>

1. 添加 `INVERTED` 索引：

    <Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>

    <TabItem value='python'>

    ```python
    index_params.add_index(
        field_name="category",           # Name of the field to index
        # highlight-next-line
        index_type="INVERTED",          # Specify INVERTED index type
        index_name="category_index"     # Give your index a name
    )
    ```

    </TabItem>

    <TabItem value='java'>

    ```java
    import io.milvus.v2.common.IndexParam;

    // Add the INVERTED index
    IndexParam indexParam = IndexParam.builder()
            .fieldName("category") // Name of the field to index
            .indexType(IndexParam.IndexType.INVERTED) // Specify INVERTED index type
            .indexName("category_index") // Give your index a name
            .build();
    ```

    </TabItem>

    <TabItem value='go'>

    ```go
    import "github.com/milvus-io/milvus/client/v3/index"

    // Add the INVERTED index
    idx := index.NewInvertedIndex() // Specify INVERTED index type
    ```

    </TabItem>

    <TabItem value='rust'>

    ```rust
    // Add the INVERTED index
    let index_params = vec![
        IndexParam::new()
            .field_name("category") // Name of the field to index
            .index_type(IndexType::Inverted) // Specify INVERTED index type
            .index_name("category_index"), // Give your index a name
    ];
    ```

    </TabItem>

    <TabItem value='c++'>

    ```cpp
    // Add the INVERTED index
    milvus::IndexDesc index_desc("category", "category_index", milvus::IndexType::INVERTED); // field name, index name, index type
    ```

    </TabItem>

    <TabItem value='javascript'>

    ```javascript
    import { IndexType } from "@zilliz/milvus2-sdk-node";

    // Add the INVERTED index
    const indexParams = {
        field_name: "category", // Name of the field to index
        index_type: IndexType.INVERTED, // Specify INVERTED index type
        index_name: "category_index", // Give your index a name
    };
    ```

    </TabItem>

    <TabItem value='bash'>

    ```bash
    # Add the INVERTED index
    export indexParams='[
        {
            "fieldName": "category",
            "indexName": "category_index",
            "indexType": "INVERTED"
        }
    ]'
    ```

    </TabItem>

    </Tabs>

1. 创建索引：

    <Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>

    <TabItem value='python'>

    ```python
    client.create_index(
        collection_name="my_collection", # Replace with your collection name
        index_params=index_params
    )
    ```

    </TabItem>

    <TabItem value='java'>

    ```java
    import io.milvus.v2.service.index.request.CreateIndexReq;
    import java.util.Collections;

    // Create the index
    client.createIndex(CreateIndexReq.builder()
            .collectionName("my_collection") // Replace with your collection name
            .indexParams(Collections.singletonList(indexParam))
            .build());
    ```

    </TabItem>

    <TabItem value='go'>

    ```go
    import (
        "fmt"

        "github.com/milvus-io/milvus/client/v3/milvusclient"
    )

    // Create the index
    _, err = client.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "category", idx).
        WithIndexName("category_index")) // Replace with your collection name
    if err != nil {
        fmt.Println(err.Error())
        // handle error
    }
    ```

    </TabItem>

    <TabItem value='rust'>

    ```rust
    // Create the index
    client
        .create_index(
            CreateIndexRequest::builder()
                .collection_name("my_collection") // Replace with your collection name
                .index_params(index_params)
                .build()?,
        )
        .await?;
    ```

    </TabItem>

    <TabItem value='c++'>

    ```cpp
    // Create the index
    status = client->CreateIndex(milvus::CreateIndexRequest()
                                     .WithCollectionName("my_collection") // Replace with your collection name
                                     .WithIndexes({std::move(index_desc)}));
    if (!status.IsOk()) {
        std::cout << status.Message() << std::endl;
    }
    ```

    </TabItem>

    <TabItem value='javascript'>

    ```javascript
    // Create the index
    await client.createIndex({
        collection_name: "my_collection", // Replace with your collection name
        field_name: indexParams.field_name,
        index_type: indexParams.index_type,
        index_name: indexParams.index_name,
    });
    ```

    </TabItem>

    <TabItem value='bash'>

    ```bash
    # Create the index
    curl --request POST \
    --url "${CLUSTER_ENDPOINT}/v2/vectordb/indexes/create" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json" \
    --header "Request-Timeout: 10" \
    -d "{
        \"collectionName\": \"my_collection\",
        \"indexParams\": $indexParams
    }"
    ```

    </TabItem>

    </Tabs>

## 在 JSON 字段上创建索引\{#create-indexes-on-json-fields}

您还可以在 JSON 字段内的特定路径上创建 INVERTED 索引。这需要额外的参数来指定 JSON 路径和数据类型：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
# Build index params
index_params.add_index(
    field_name="metadata",                    # JSON field name
    # highlight-next-line
    index_type="INVERTED",
    index_name="metadata_category_index",
    # highlight-start
    params={
        "json_path": "metadata[\"category\"]",    # Path to the JSON key
        "json_cast_type": "varchar"              # Data type to cast to during indexing
    }
    # highlight-end
)

# Create index
client.create_index(
    collection_name="my_collection", # Replace with your collection name
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

// Build index params
Map<String, Object> extraParams = new HashMap<>();
extraParams.put("json_path", "metadata[\"category\"]"); // Path to the JSON key
extraParams.put("json_cast_type", "varchar"); // Data type to cast to during indexing

IndexParam jsonIndexParam = IndexParam.builder()
        .fieldName("metadata") // JSON field name
        .indexType(IndexParam.IndexType.INVERTED)
        .indexName("metadata_category_index")
        .extraParams(extraParams)
        .build();

// Create index
client.createIndex(CreateIndexReq.builder()
        .collectionName("my_collection") // Replace with your collection name
        .indexParams(Collections.singletonList(jsonIndexParam))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "fmt"

    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Build index params
jsonIdx := index.NewJSONPathIndex(index.Inverted, "varchar", "metadata[\"category\"]") // indexType, json_cast_type, json_path
jsonIdx.WithIndexName("metadata_category_index")

// Create index
_, err = client.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "metadata", jsonIdx)) // Replace with your collection name
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use std::collections::HashMap;

// Build index params
let json_index_params = vec![
    IndexParam::new()
        .field_name("metadata") // JSON field name
        .index_type(IndexType::Inverted)
        .index_name("metadata_category_index")
        .extra_params(HashMap::from([
            ("json_path".into(), "metadata[\"category\"]".into()), // Path to the JSON key
            ("json_cast_type".into(), "varchar".into()), // Data type to cast to during indexing
        ])),
];

// Create index
client
    .create_index(
        CreateIndexRequest::builder()
            .collection_name("my_collection") // Replace with your collection name
            .index_params(json_index_params)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
// Build index params
milvus::IndexDesc json_index_desc("metadata", "metadata_category_index", milvus::IndexType::INVERTED); // JSON field name, index name, index type
json_index_desc.AddExtraParam("json_path", "metadata[\"category\"]"); // Path to the JSON key
json_index_desc.AddExtraParam("json_cast_type", "varchar"); // Data type to cast to during indexing

// Create index
status = client->CreateIndex(milvus::CreateIndexRequest()
                                 .WithCollectionName("my_collection") // Replace with your collection name
                                 .WithIndexes({std::move(json_index_desc)}));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { IndexType } from "@zilliz/milvus2-sdk-node";

// Build index params
await client.createIndex({
    collection_name: "my_collection", // Replace with your collection name
    field_name: "metadata", // JSON field name
    index_type: IndexType.INVERTED,
    index_name: "metadata_category_index",
    params: {
        json_path: "metadata[\"category\"]", // Path to the JSON key
        json_cast_type: "varchar", // Data type to cast to during indexing
    },
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Build index params
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/indexes/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "indexParams": [
        {
            "fieldName": "metadata",
            "indexName": "metadata_category_index",
            "indexType": "INVERTED",
            "params": {
                "json_path": "metadata[\"category\"]",
                "json_cast_type": "varchar"
            }
        }
    ]
}'
```

</TabItem>

</Tabs>

有关 JSON 字段索引的详细信息（包括支持的路径、数据类型和限制），请参阅 [JSON 索引](./json-indexing)。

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

```cpp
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

## 后续步骤\{#next-steps}

<NextChannel action="exclude">

- 了解 [AUTOINDEX](./autoindex-explained)。

- 有关高级 JSON 索引场景，请参阅 [JSON 索引](./json-indexing)。

</NextChannel>

<NextChannel action="include">

- 在 [标量索引](./scalar-index-overview#whats-next) 中比较标量索引并规划资源。

- 有关高级 JSON 索引场景，请参阅 [JSON 索引](./json-indexing)。

</NextChannel>

## 使用限制\{#limits}

- 目前，倒排索引（`INVERTED`）支持 INT8、INT16、INT32、INT64、FLOAT、DOUBLE、BOOL、VARCHAR 和 ARRAY 数据类型，但不支持 JSON 数据类型。

