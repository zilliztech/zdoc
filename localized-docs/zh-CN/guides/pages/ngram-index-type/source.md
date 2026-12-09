---
title: "NGRAM"
description: "在 Zilliz Cloud 中，NGRAM 索引 用于加速对 VARCHAR 字段 或 JSON 字段中指定路径的 LIKE 查询。在建立索引之前，Zilliz Cloud 会将文本拆分为固定长度 n 的 重叠子串（n-gram）。例如，当 `n = 3` 时，单词 `\"Milvus\"` 会被拆分为以下 3-gram：`\"Mil\"`, `\"ilv\"`, `\"lvu\"`, `\"vus\"`。这些 n-gram 随后会存储在倒排索引中，每个 gram 都映射到包含它的文档 ID。在查询时，该索引使 Zilliz Cloud 能快速缩小候选范围，从而显著加速查询执行。"
---

# NGRAM

`NGRAM` 加速对 `VARCHAR` 字段和 JSON 字符串路径的 LIKE 查询与符合条件的正则过滤。它使用字符序列缩小匹配 Entity 的范围；部分模式需要校验原始值。

当您需要执行带有可用字面文本的前缀、后缀、子串、通配符或正则过滤时，请使用它，例如 `title LIKE "%vector%"` 或 `message =~ "error.*timeout"`。有关语法，请参见 [模式匹配](./pattern-match)。

## 概览\{#overview}

### 支持的数据类型\{#supported-data-types}

`VARCHAR` 字段以及转换为 `VARCHAR` 的 JSON 路径。JSON 路径需要 `json_path` 和 `json_cast_type`；请参见 [JSON 索引](./json-indexing)。

<a id="queries-accelerated-by-ngram"></a>
<a id="Queries-accelerated-by-NGRAM"></a>

<a id="supported-filters"></a>
<a id="Supported-filters"></a>

<a id="filter-expression-examples"></a>
<a id="Filter-expression-examples"></a>

### 过滤加速\{#filter-acceleration}

查询必须作用于已建立索引的字段或 JSON 路径。以下示例说明了每种模式；加速效果取决于最后一列中的条件：

| 模式 | 示例表达式 | 加速条件与行为 |
| --- | --- | --- |
| 前缀或后缀字面量 | `text LIKE "database%"` 或 `text LIKE "%database"` | 要求至少 `min_gram` 个字符；先查找候选结果，再校验原始值。 |
| 子串字面量 | `text LIKE "%database%"` | 要求至少 `min_gram` 个字符。在 `[min_gram, max_gram]` 内返回精确匹配；更长的字面量会生成候选结果以供再次校验。 |
| 通用 LIKE | `text LIKE "%st%um%"` | 当每个非空字面量片段都满足 `min_gram` 时，会查找候选结果，然后再校验原始值。 |
| 正则表达式 | `text =~ "error.*timeout"` | 当能够提取出合适的字面量时，会查找候选结果，然后再校验完整的正则表达式。 |

对于已建立索引的 JSON 字符串路径，请在表达式中使用该路径，例如 `json_field["body"] LIKE "%database%"`。有关 LIKE 示例，请参见 [模式匹配](./pattern-match#common-like-patterns)；有关正则表达式示例，请参见 [正则表达式示例](./pattern-match#common-regex-patterns)。

如果没有合适的字面量，Zilliz Cloud 会扫描数据。`NGRAM` 提供的是模式查找，而非直接的等值查询、成员查询或范围查询。这些规则在 [查询规划简化](./pattern-match#accelerate-pattern-matching-with-indexes) 之后适用。

<Admonition type="info" icon="📘" title="说明">

> 这些是索引能力，而非对有效过滤表达式的限制。有关共享查找约束，请参见 [标量索引](./scalar-index-overview#Filter-execution)。有关 `AND`、`OR`、`NOT` 和 NULL 测试（`IS NULL`、`IS NOT NULL`），请参见 [基本运算符](./basic-filtering-operators)。

</Admonition>

## 使用须知\{#usage-notes}

- **字段类型**：支持 `VARCHAR` 和 `JSON` 字段。对于 JSON 字段，需同时提供 `params.json_path` 和 `params.json_cast_type="varchar"`。

- **正则表达式加速**：仅当 Zilliz Cloud 能从正则表达式中提取固定的字面子串时，`NGRAM` 才能加速正则表达式过滤。像 `[a-z]+` 这样的表达式不包含固定的字面子串，因此可能回退到扫描。

- **不区分大小写的正则表达式**：支持包含 `(?i)` 的正则表达式，但由于索引保留原始大小写，这类表达式可能无法使用 `NGRAM` 优化。

- **验证步骤**：对于正则表达式过滤，`NGRAM` 会生成候选结果，随后由 Zilliz Cloud 使用完整的 RE2 正则表达式进行验证，因此索引加速不会改变匹配结果。

- **Unicode**：NGRAM 按字符进行拆分，与语言无关，空白字符和标点符号也会参与拆分。

- **空间与时间的权衡**：gram 范围 `[min_gram, max_gram]` 越宽，生成的 gram 越多，索引也越大。如果内存紧张，可考虑对大型倒排列表使用 `mmap` 模式。有关更多信息，请参阅[使用 mmap](./use-mmap)。

- **不可变性**：`min_gram` 和 `max_gram` 无法直接修改；如需调整，必须重建索引。

### 内存注意事项\{#memory-considerations}

如需粗略估算已加载内存，请使用 `S` 字节，其中 `S` 是存储压缩前构建出的索引大小。请通过在代表性数据上构建索引来获取 `S`；原始文本大小不能替代。Gram 范围和数据分布会影响构建出的索引大小。

这些粗略估算涵盖禁用内存映射时加载后的索引内存。请按每个 Segment 计算，然后对已加载的 Segment 和副本求和。

<Admonition type="info" icon="📘" title="说明">

> 请为已加载的字段数据、向量索引、Collection 和索引开销以及临时分配预留额外内存。请使用代表性数据和查询进行验证；数组、JSON、较旧的索引格式和内存映射需要单独测量。

</Admonition>

<a id="how-it-works"></a>
<a id="How-it-works"></a>

### NGRAM 的工作原理\{#how-ngram-works}

<a id="phase-1-build-the-index"></a>
<a id="Phase-1-Build-the-index"></a>
<a id="phase-2-accelerate-queries"></a>
<a id="Phase-2-Accelerate-queries"></a>

<details>
<summary><strong>查看构建和查询过程</strong></summary>

n-gram 是一个相互重叠的字符序列。使用 `n=3` 时，`"Milvus"` 会生成 `"Mil"`、`"ilv"`、`"lvu"` 和 `"vus"`。

**阶段 1：构建索引**

对于每个字符串，生成从 `min_gram` 到 `max_gram`（含）之间所有长度的 gram。使用 `min_gram=2` 和 `max_gram=3` 时，`"AI database"` 会生成 `AI`、`I_`、`_d` 和 `da` 等 2-gram，以及 `AI_`、`I_d`、`_da` 和 `dat` 等 3-gram。此处，`_` 表示一个空格：

![构建 NGRAM 索引](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/1233d6b8942d7f570e157fc900a95d2ef0aa7b0c37297920f13df407919ba546.png)

将每个 gram 映射到包含它的 Entity ID。例如，如果 `"AI"` 出现在 Entity 1、5、6、8 和 9 中，则存储 `{"AI": [1, 5, 6, 8, 9]}`：

![构建 NGRAM 索引 2](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/7c8832f6f355e47375246d45eed5aeaf57742ee073fd37cf212140d3e3246f99.png)

**阶段 2：加速查询**

从 LIKE 模式或符合条件的 regex 模式中提取字面量文本。例如，`"%database%"` 会得到 `database`，而 `"error.*timeout"` 包含 `error` 和 `timeout`。对于长度为 `L` 的字面量：

- 如果 `L < min_gram`，则该字面量无法使用索引。
- 如果 `min_gram ≤ L ≤ max_gram`，则将该字面量作为一个 gram 查找。
- 如果 `L > max_gram`，则将其拆分为重叠的、长度为 `max_gram` 的 gram。

对各个 gram 的 Entity 列表取交集以找到候选结果，然后在需要复核时应用原始过滤条件。位于 `[min_gram, max_gram]` 内的简单子串字面量无需复核即可返回精确匹配结果：

![加速查询](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/a0a7061a61ff0d6d451a94679ce9f75dedb8946288c90f4894fc88ed210a6418.png)

</details>

## 创建 NGRAM 索引\{#create-an-ngram-index}

可以在 `VARCHAR` 字段或 `JSON` 字段中的特定路径上创建 NGRAM 索引。请将 `min_gram` 和 `max_gram` 都指定为正整数，并满足 `min_gram <= max_gram`。

这些参数控制被索引的字符序列。如需更改，请重建索引：

| 参数 | 含义 |
| --- | --- |
| `min_gram` | 以字符为单位的最小序列长度。该参数也设置了能够使用该索引的最小字面量长度。 |
| `max_gram` | 以字符为单位的最大序列长度。长度更长的查询字面量会被拆分为该长度的重叠序列。 |

### 示例 1：在 VARCHAR 字段上\{#example-1-create-on-a-varchar-field}

对于 `VARCHAR` 字段，只需指定 `field_name`，并配置 `min_gram` 和 `max_gram`。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT") # Replace with your server address

# Assume you have defined a VARCHAR field named "text" in your collection schema

# Prepare index parameters
index_params = client.prepare_index_params()

# Add NGRAM index on the "text" field
# highlight-start
index_params.add_index(
    field_name="text",   # Target VARCHAR field
    index_type="NGRAM",           # Index type is NGRAM
    index_name="ngram_index",     # Custom name for the index
    min_gram=2,                   # Minimum substring length (e.g., 2-gram: "st")
    max_gram=3                    # Maximum substring length (e.g., 3-gram: "sta")
)
# highlight-end

# Create the index on the collection
client.create_index(
    collection_name="Documents",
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
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);

Map<String, Object> params = new HashMap<>();
params.put("min_gram", "2");
params.put("max_gram", "3");

client.createIndex(CreateIndexReq.builder()
        .collectionName("Documents")
        .indexParams(Arrays.asList(
                IndexParam.builder().fieldName("text").indexType(IndexParam.IndexType.NGRAM)
                        .indexName("ngram_index")
                        .extraParams(params)
                        .build()))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err)
}

_, err = cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("Documents", "text", index.NewNgramIndex(2, 3)).WithIndexName("ngram_index"))
if err != nil {
    fmt.Println(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use std::collections::HashMap;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let request = CreateIndexRequest::builder()
    .collection_name("Documents")
    .index_params(vec![IndexParam::new()
        .field_name("text")
        .index_name("ngram_index")
        .index_type(IndexType::Ngram)
        .extra_params(HashMap::from([
            ("min_gram".to_string(), "2".to_string()),
            ("max_gram".to_string(), "3".to_string()),
        ]))])
    .build()?;
client.create_index(request).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"
#include <iostream>

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::IndexDesc ngram_index("text", "ngram_index", milvus::IndexType::NGRAM);
ngram_index.AddExtraParam("min_gram", "2");
ngram_index.AddExtraParam("max_gram", "3");

milvus::CreateIndexRequest create_request;
create_request.WithCollectionName("Documents");
create_request.WithIndexes({ngram_index});
create_request.WithSync(true);

status = client->CreateIndex(create_request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT", token: "YOUR_CLUSTER_TOKEN" });

await client.createIndex({
    collection_name: "Documents",
    field_name: "text",
    index_name: "ngram_index",
    index_type: "NGRAM",
    params: { min_gram: 2, max_gram: 3 },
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
-d '{
    "collectionName": "Documents",
    "indexParams": [
        {
            "fieldName": "text",
            "indexName": "ngram_index",
            "params": {
                "index_type": "NGRAM",
                "min_gram": 2,
                "max_gram": 3
            }
        }
    ]
}'
```

</TabItem>
</Tabs>

此配置会为 `text` 字段中的每个字符串生成 2-gram 和 3-gram，并存储到倒排索引中。

### 示例 2：在 JSON 路径上\{#example-2-create-on-a-json-path}

对于 JSON 路径，请使用 `VARCHAR` 强制转换（不区分大小写）以及下方的 gram 参数。有关路径和强制转换要求，请参阅 [JSON 索引](./json-indexing#index-requirements)。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Assume you have defined a JSON field named "json_field" in your collection schema, with a JSON path named "body"

# Prepare index parameters
index_params = client.prepare_index_params()

# Add NGRAM index on a JSON field
# highlight-start
index_params.add_index(
    field_name="json_field",              # Target JSON field
    index_type="NGRAM",                   # Index type is NGRAM
    index_name="json_ngram_index",        # Custom index name
    min_gram=2,                           # Minimum n-gram length
    max_gram=4,                           # Maximum n-gram length
    params={
        "json_path": "json_field[\"body\"]",  # Path to the value inside the JSON field
        "json_cast_type": "varchar"                  # Required: cast the value to varchar
    }
)
# highlight-end

# Create the index on the collection
client.create_index(
    collection_name="Documents",
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

Map<String, Object> params = new HashMap<>();
params.put("min_gram", "2");
params.put("max_gram", "4");
params.put("json_path", "json_field[\"body\"]");
params.put("json_cast_type", "varchar");

client.createIndex(CreateIndexReq.builder()
        .collectionName("Documents")
        .indexParams(Arrays.asList(
                IndexParam.builder().fieldName("json_field").indexType(IndexParam.IndexType.NGRAM)
                        .indexName("json_ngram_index")
                        .extraParams(params)
                        .build()))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

opt := milvusclient.NewCreateIndexOption("Documents", "json_field", index.NewNgramIndex(2, 4)).
    WithIndexName("json_ngram_index")
opt.WithExtraParam("json_path", `json_field["body"]`)
opt.WithExtraParam("json_cast_type", "varchar")

_, err = cli.CreateIndex(ctx, opt)
if err != nil {
    fmt.Println(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use std::collections::HashMap;

    let request = CreateIndexRequest::builder()
        .collection_name("Documents")
        .index_params(vec![IndexParam::new()
            .field_name("json_field")
            .index_name("json_ngram_index")
            .index_type(IndexType::Ngram)
            .extra_params(HashMap::from([
                ("min_gram".to_string(), "2".to_string()),
                ("max_gram".to_string(), "4".to_string()),
                ("json_path".to_string(), "json_field[\"body\"]".to_string()),
                ("json_cast_type".to_string(), "varchar".to_string()),
            ]))])
        .build()?;
    client.create_index(request).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::IndexDesc json_ngram_index("json_field", "json_ngram_index", milvus::IndexType::NGRAM);
json_ngram_index.AddExtraParam("min_gram", "2");
json_ngram_index.AddExtraParam("max_gram", "4");
json_ngram_index.AddExtraParam("json_path", "json_field[\"body\"]");
json_ngram_index.AddExtraParam("json_cast_type", "varchar");

milvus::CreateIndexRequest create_request;
create_request.WithCollectionName("Documents");
create_request.WithIndexes({json_ngram_index});
create_request.WithSync(true);

status = client->CreateIndex(create_request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createIndex({
    collection_name: "Documents",
    field_name: "json_field",
    index_name: "json_ngram_index",
    index_type: "NGRAM",
    params: { min_gram: 2, max_gram: 4, json_path: 'json_field["body"]', json_cast_type: "varchar" },
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/indexes/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "Documents",
    "indexParams": [
        {
            "fieldName": "json_field",
            "indexName": "json_ngram_index",
            "params": {
                "index_type": "NGRAM",
                "min_gram": 2,
                "max_gram": 4,
                "json_path": "json_field[\"body\"]",
                "json_cast_type": "varchar"
            }
        }
    ]
}'
```

</TabItem>
</Tabs>

此操作会使用长度为 2 到 4 的子串，将 `json_field["body"]` 作为 `VARCHAR` 值进行索引。有关其他路径选项，请参阅 [JSON 索引](./json-indexing)。

## 删除索引\{#drop-an-index}

您也可以使用 `drop_index()` 从 Collection 中删除指定字段上的索引。

<Admonition type="info" title="说明">

如果您的集群与 Milvus v2.6.x 兼容，您可以删除标量字段上的索引，无须对 Collection 执行 Release 操作。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.drop_index(
    collection_name="Documents",   # Name of the collection
    index_name="ngram_index" # Name of the index to drop
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.index.request.DropIndexReq;

client.dropIndex(DropIndexReq.builder()
        .collectionName("Documents")
        .indexName("ngram_index")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "fmt"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

err = cli.DropIndex(ctx, milvusclient.NewDropIndexOption("Documents", "ngram_index"))
if err != nil {
    fmt.Println(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

    let request = DropIndexRequest::builder()
        .collection_name("Documents")
        .index_name("ngram_index")
        .build()?;
    client.drop_index(request).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
status = client->DropIndex(milvus::DropIndexRequest()
                               .WithCollectionName("Documents")
                               .WithIndexName("ngram_index"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.dropIndex({ collection_name: "Documents", index_name: "ngram_index" });
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/indexes/drop" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "Documents",
    "indexName": "ngram_index"
}'
```

</TabItem>
</Tabs>

## 最佳实践\{#best-practices}

- **选择合适的 min_gram 和 max_gram**

    - 推荐起点：min_gram=2, max_gram=3

    - min_gram 设置为用户可能输入的最短字面量长度

    - max_gram 设置为常见有效子串的典型长度（越大 → 过滤更精确，但索引更大）

- **避免低选择性 grams**

    如 `"aaaaaa"` 这类模式，过滤效果差

- **保持一致的归一化处理**

    如果需要（如小写化、去除空格），请在写入与查询时保持一致
