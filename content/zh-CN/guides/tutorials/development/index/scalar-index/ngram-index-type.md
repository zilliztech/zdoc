---
title: "NGRAM | Cloud"
slug: /ngram-index-type
sidebar_label: "NGRAM"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在 Zilliz Cloud 中，NGRAM 索引 用于加速对 VARCHAR 字段 或 JSON 字段中指定路径的 LIKE 查询。在建立索引之前，Zilliz Cloud 会将文本拆分为固定长度 n 的 重叠子串（n-gram）。例如，当 `n = 3` 时，单词 `\"Milvus\"` 会被拆分为以下 3-gram：`\"Mil\"`, `\"ilv\"`, `\"lvu\"`, `\"vus\"`。这些 n-gram 随后会存储在倒排索引中，每个 gram 都映射到包含它的文档 ID。在查询时，该索引使 Zilliz Cloud 能快速缩小候选范围，从而显著加速查询执行。 | Cloud"
type: origin
token: zh-ngram-index-type
sidebar_position: 193
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/ngram-index-type/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# NGRAM

`NGRAM` 可加速对 `VARCHAR` 字段和 JSON 字符串路径的 LIKE 及符合条件的正则过滤。它通过字符序列缩小匹配 Entity 范围；部分模式需要检查原始值。

当您需要借助可用字面文本进行前缀、后缀、子串、通配符或正则过滤时，请使用该索引，例如 `title LIKE "%vector%"` 或 `message =~ "error.*timeout"`。有关语法，请参阅 [模式匹配](./pattern-match)。

## 概述\{#overview}

### 支持的数据类型\{#supported-data-types}

支持 `VARCHAR` 字段以及转换为 `VARCHAR` 的 JSON 路径。JSON 路径要求 `json_path` 和 `json_cast_type`；请参阅 [JSON 索引](./json-indexing)。

<a id="queries-accelerated-by-ngram"></a>
<a id="Queries-accelerated-by-NGRAM"></a>

<a id="supported-filters"></a>
<a id="Supported-filters"></a>

<a id="filter-expression-examples"></a>
<a id="Filter-expression-examples"></a>

### 过滤加速\{#filter-acceleration}

查询必须针对已建立索引的字段或 JSON 路径。以下示例说明了每种模式；是否加速取决于最后一列中的条件：

| 模式 | 示例表达式 | 加速条件和行为 |
| --- | --- | --- |
| 前缀或后缀字面文本 | `text LIKE "database%"` 或 `text LIKE "%database"` | 要求至少 `min_gram` 个字符；先查找候选结果，再校验原始值。 |
| 子串字面文本 | `text LIKE "%database%"` | 要求至少 `min_gram` 个字符。返回在 `[min_gram, max_gram]` 范围内的精确匹配；更长的字面文本会产生待复核的候选结果。 |
| 通用 LIKE | `text LIKE "%st%um%"` | 当每个非空字面文本片段都满足 `min_gram` 时，查找候选结果，然后校验原始值。 |
| 正则 | `text =~ "error.*timeout"` | 当可以提取合适的字面文本时，查找候选结果，然后校验完整正则表达式。 |

对于已建立索引的 JSON 字符串路径，请在表达式中使用该路径，例如 `json_field["body"] LIKE "%database%"`。有关 LIKE 示例，请参阅 [模式匹配](./pattern-match#common-like-patterns)；有关正则表达式示例，请参阅 [正则表达式示例](./pattern-match#common-regex-patterns)。

如果没有合适的字面文本，Zilliz Cloud 会扫描数据。`NGRAM` 提供的是模式查找，而不是直接的等值、成员关系或范围查找。这些规则在[查询规划简化](./pattern-match#accelerate-pattern-matching-with-indexes)之后适用。

<Admonition type="info" icon="📘" title="说明">

> 这些是索引能力，而非有效过滤表达式的限制。有关共享查找约束，请参见 [标量索引](./scalar-index-overview#Filter-execution)。有关 `AND`、`OR`、`NOT` 以及 NULL 测试（`IS NULL`、`IS NOT NULL`），请参见 [基础运算符](./basic-filtering-operators)。

</Admonition>

### 使用说明\{#usage-notes}

<NextChannel action="exclude">

N-gram 分解基于字符，与语言无关，并包含空格和标点符号。它会保留大小写。更宽的 gram 范围会产生更多的 gram 和更大的索引；当内存紧张时，对于大型倒排列表，可考虑使用 [mmap](./use-mmap)。

</NextChannel>

<NextChannel action="include">

N-gram 分解基于字符，与语言无关，并包含空格和标点符号。它会保留大小写。更宽的 gram 范围会产生更多的 gram 和更大的索引；当内存紧张时，对于大型倒排列表，可考虑使用 [mmap](./use-mmap)。对于仅使用 `VARCHAR` 的工作负载（Milvus 3.0.7 或更高版本），当关键需求是在不进行候选复核的情况下进行精确锚定 `LIKE` 匹配时，请对比 [FMINDEX](./fmindex-index-type)。

</NextChannel>

<Admonition type="info" icon="📘" title="说明">

没有固定字面量的正则表达式模式，例如 `[a-z]+`，可能会回退到扫描。带有 `(?i)` 的不区分大小写模式也可能会跳过 `NGRAM` 优化。候选验证使用完整的 RE2 模式，保留正则表达式的匹配结果。

</Admonition>

### 内存注意事项\{#memory-considerations}

要粗略估算加载后的内存使用量，请使用 `S` 字节，其中 `S` 是存储压缩前构建的索引大小。请通过在代表性数据上构建索引来获得 `S`；原始文本大小无法替代该值。Gram 范围和数据分布会影响构建后的大小。

这些粗略估算涵盖禁用内存映射时已加载索引的内存占用。请按每个 Segment 进行计算，然后对已加载的 Segment 和副本求和。

<Admonition type="info" icon="📘" title="说明">

> 请额外预留内存，用于已加载的字段数据、向量索引、Collection 和索引开销以及临时分配。请使用代表性数据和查询进行验证；数组、JSON、较旧的索引格式和内存映射需要单独测量。

</Admonition>

<a id="how-it-works"></a>
<a id="How-it-works"></a>

### NGRAM 工作原理\{#how-ngram-works}

<a id="phase-1-build-the-index"></a>
<a id="Phase-1-Build-the-index"></a>
<a id="phase-2-accelerate-queries"></a>
<a id="Phase-2-Accelerate-queries"></a>

<details>
<summary><strong>查看构建和查询过程</strong></summary>

n-gram 是字符的重叠序列。使用 `n=3` 时，`"Milvus"` 会生成 `"Mil"`、`"ilv"`、`"lvu"` 和 `"vus"`。

**阶段 1：构建索引**

对于每个字符串，生成长度从 `min_gram` 到 `max_gram`（含）的所有 gram。使用 `min_gram=2` 和 `max_gram=3` 时，`"AI database"` 会生成诸如 `AI`、`I_`、`_d` 和 `da` 的 2-gram，以及诸如 `AI_`、`I_d`、`_da` 和 `dat` 的 3-gram。此处，`_` 表示一个空格：

![构建 Ngram 索引](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/1233d6b8942d7f570e157fc900a95d2ef0aa7b0c37297920f13df407919ba546.png)

将每个 gram 映射到包含它的 Entity ID。例如，如果 `"AI"` 出现在 Entity 1、5、6、8 和 9 中，则存储 `{"AI": [1, 5, 6, 8, 9]}`：

![构建 Ngram 索引 2](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/7c8832f6f355e47375246d45eed5aeaf57742ee073fd37cf212140d3e3246f99.png)

**阶段 2：加速查询**

从 LIKE 或符合条件的 regex 模式中提取字面文本。例如，`"%database%"` 会生成 `database`，而 `"error.*timeout"` 包含 `error` 和 `timeout`。对于长度为 `L` 的字面文本：

- 如果 `L < min_gram`，该字面文本无法使用索引。
- 如果 `min_gram ≤ L ≤ max_gram`，将该字面文本作为一个 gram 查询。
- 如果 `L > max_gram`，将其拆分为长度为 `max_gram` 的重叠 gram。

对这些 gram 的 Entity 列表求交集以找到候选项，然后在需要复查时应用原始过滤条件。位于 `[min_gram, max_gram]` 内的简单子串字面文本无需复查即可返回精确匹配：

![加速查询](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/a0a7061a61ff0d6d451a94679ce9f75dedb8946288c90f4894fc88ed210a6418.png)

</details>

## 创建 NGRAM 索引\{#create-an-ngram-index}

可以在 `VARCHAR` 字段或 `JSON` 路径上创建 NGRAM 索引。请将 `min_gram` 和 `max_gram` 均指定为正整数，且 `min_gram <= max_gram`。

这些参数控制被索引的字符序列。如需更改，请重建索引：

| 参数 | 含义 |
| --- | --- |
| `min_gram` | 以字符为单位的最小序列长度。它同时设置可使用该索引的最小字面量长度。 |
| `max_gram` | 以字符为单位的最大序列长度。更长的查询字面量会被拆分为该长度的重叠序列。 |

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

对于 JSON 路径，请使用 `VARCHAR` 转换（不区分大小写）以及下方 gram 设置。有关路径和转换要求，请参阅 [JSON 索引](./json-indexing#index-requirements)。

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

此配置会使用长度为 2 到 4 的子串，将 `json_field["body"]` 作为 `VARCHAR` 值进行索引。有关其他路径选项，请参阅 [JSON 索引](./json-indexing)。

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
