---
title: "调整索引构建级别 | Cloud"
slug: /tune-index-build-level
sidebar_label: "调整索引构建级别"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "了解如何在 Zilliz Cloud 中使用 build_level 参数调整向量索引的构建级别，权衡 Collection 的存储容量与搜索召回率。 | Cloud"
type: origin
token: zh-tune-index-build-level
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/tune-index-build-level/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';

# 调整索引构建级别

为 Collection 创建向量索引时，您可以通过 `build_level` 参数在存储容量与搜索召回率之间进行权衡。例如，对于访问频率较低的 Collection，您可以略微降低召回率，以存储更多向量。

<Admonition type="info" title="说明">

仅当 Dedicated 集群同时满足以下条件时，才能设置 `build_level`：

- 集群类型为**性能型**、**容量型**或**分层存储型**。

- 集群兼容 **Milvus v2.6.x**。

您可以升级集群以试用此功能。如有疑问，请[联系我们](https://support.zilliz.com.cn/hc/zh-cn/requests/new)。

</Admonition>

## 概述\{#overview}

`build_level` 提供三个选项：

- **平衡型（1）**：默认选项，兼顾搜索精度和存储容量，适用于大多数场景。

- **精度优先（2）**：优先提高召回率，适用于对搜索精度要求较高的 Collection。

- **容量优先（0）**：优先提高存储容量，适用于需要存储更多向量的 Collection。

例如，若性能型集群中的某个 Collection 不常使用或需要更多存储空间，您可以在为浮点向量字段创建索引时选择**容量优先**。这样可以将存储容量提高 **30% 至 40%**，但召回率会略有下降。

在一项内部基准测试中，与引入 `build_level` 之前相比，采用默认设置的性能型集群在保持召回率的同时，存储容量提高了 **60%**，每秒查询次数（QPS）提高了 **17%**。

### 性能型集群\{#performance-optimized-clusters}

下表列出了性能型集群在不同索引构建级别下的测试结果。

| 索引构建级别 | 每 CU 容量（768 维向量） | QPS | 召回率 |
| --- | --- | --- | --- |
| 容量优先（0） | 500 万 | 约 1,800 | 90%–95% |
| 平衡型（1） | 200 万 | 约 2,800 | 91%–97% |
| 精度优先（2） | 150 万 | 约 2,900 | 92%–98% |

### 容量型集群\{#capacity-optimized-clusters}

下表列出了容量型集群在不同索引构建级别下的测试结果。

| 索引构建级别 | 每 CU 容量（768 维向量） | QPS | 召回率 |
| --- | --- | --- | --- |
| 容量优先（0） | 1,200 万 | 约 200 | 89%–97% |
| 平衡型（1） | 800 万 | 约 300 | 93%–98% |
| 精度优先（2） | 500 万 | 约 350 | 94%–98% |

### 分层存储型集群\{#tiered-storage-clusters}

分层存储型集群将大部分数据存放在对象存储（S3）中，内存不再是限制集群容量的主要因素。因此，调整 `build_level` 对集群最大容量的影响很小，主要影响召回率。不同的量化级别也会使 QPS 和查询延迟略有变化。

- **平衡型（1）**：性能与现有基准测试结果一致。

- **精度优先（2）**：相比平衡型，召回率提高约 **3%–4%**，但 QPS 略有下降，查询延迟略有增加。

- **容量优先（0）**：相比平衡型，存储容量不变，召回率下降 **3%–4%**。QPS 略有提高，查询延迟略有降低，因此此选项在分层存储型集群中的收益有限。

## 约束与限制\{#limits}

- 仅在为 **FLOAT_VECTOR**、**FLOAT16_VECTOR** 或 **BFLOAT16_VECTOR** 类型的字段创建索引时，才能设置 `build_level`。

- 索引创建后，无法直接修改 `build_level`。如需更改，请删除原索引，再按所需设置重建索引。

- 迁移或备份不会保留 `build_level` 设置。迁移或恢复完成后，如需重新设置 `build_level`，请删除原索引，再按所需设置重建索引。

## 操作步骤\{#procedure}

大多数场景下，您可以使用默认的平衡型设置。如需调整索引构建级别，您可以通过代码或 Zilliz Cloud 控制台进行设置。

### 以编程方式设置 build_level\{#set-build_level-programmatically}

为浮点向量字段[创建索引](./autoindex-explained)时，指定 `build_level` 参数。

以下示例假设您已创建 Collection，并演示如何在创建索引时将 `build_level` 设为 `1`（平衡型）。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
)

# 4. Set up index
# 4.1. Set up the index parameters
index_params = MilvusClient.prepare_index_params()

# 4.2. Add an index on the vector field
index_params.add_index(
    field_name="vector",
    metric_type="COSINE",
    index_type="AUTOINDEX",
    index_name="vector_index",
    # highlight-next-line
    build_level=1
)

# 4.3. Create the index
client.create_index(
    collection_name="customized_setup",
    index_params=index_params
)

# 5. List indexes
res = client.list_indexes(
    collection_name="customized_setup"
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.index.request.ListIndexesReq;
import java.util.Collections;
import java.util.List;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);

IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .indexName("vector_index")
        .extraParams(Collections.singletonMap("build_level", 1))
        .build();

client.createIndex(CreateIndexReq.builder()
        .collectionName("customized_setup")
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 5. List indexes
List<String> indexNames = client.listIndexes(ListIndexesReq.builder()
        .collectionName("customized_setup")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "log"
    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    milvusclient "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    log.Fatal(err)
}
defer client.Close(ctx)

idx := index.WithExtraIndexParams(
    index.NewAutoIndex(entity.COSINE),
    map[string]string{"build_level": "1"},
)

_, err = client.CreateIndex(ctx, milvusclient.NewCreateIndexOption("customized_setup", "vector", idx).WithIndexName("vector_index"))
if err != nil {
    log.Fatal(err)
}

// 5. List indexes
indexes, err := client.ListIndexes(ctx, milvusclient.NewListIndexOption("customized_setup"))
if err != nil {
    log.Fatal(err)
}
log.Println(indexes)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use std::collections::HashMap;

const COLLECTION_NAME: &str = "customized_setup";
let client = ClientV2::new(
    &ConnectConfig::new()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN"),
)
.await?;

client
    .create_index(
        CreateIndexRequest::builder()
            .collection_name(COLLECTION_NAME)
            .index_params(vec![
                IndexParam::new()
                    .field_name("vector")
                    .index_name("vector_index")
                    .index_type(IndexType::AutoIndex)
                    .metric_type(MetricType::Cosine)
                    .extra_params(HashMap::from([("build_level".into(), "1".into())])),
            ])
            .build()?,
    )
    .await?;

let res = client
    .list_indexes(
        ListIndexesRequest::builder()
            .collection_name(COLLECTION_NAME)
            .build()?,
    )

    .await?;
println!("{:?}", res.index_names());
```

</TabItem>

<TabItem value='c++'>

```c++
#include <iostream>
#include <string>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

const std::string collection_name = "customized_setup";

milvus::IndexDesc index_vector("vector", "vector_index", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE);
index_vector.AddExtraParam("build_level", "1");
status = client->CreateIndex(milvus::CreateIndexRequest()
                                    .WithCollectionName(collection_name)
                                    .AddIndex(std::move(index_vector)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListIndexesResponse list_resp;
status = client->ListIndexes(milvus::ListIndexesRequest().WithCollectionName(collection_name), list_resp);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
  address: "YOUR_CLUSTER_ENDPOINT",
  token: "YOUR_CLUSTER_TOKEN",
});

const collectionName = 'customized_setup';

// 4. Create the index with build_level
await client.createIndex({
  collection_name: collectionName,
  field_name: 'vector',
  index_type: 'AUTOINDEX',
  index_name: 'vector_index',
  metric_type: 'COSINE',
  params: { build_level: 1 },
});

// 5. List indexes
const res = await client.listIndexes({ collection_name: collectionName });
console.log(res);
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Responses.Index;
using Milvus.Client.V2.Types;

var config = new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT"
};
using var client = new MilvusClientV2(config);
await client.ConnectAsync();

// 4. Set up index
// 4.1. Set up the index parameters
var indexParam = new IndexParam(
    fieldName: "vector",
    metricType: MetricType.Cosine,
    indexType: IndexType.AutoIndex,
    indexName: "vector_index")
{
    ExtraParams =
    {
        ["build_level"] = 1
    }
};

// 4.3. Create the index
await client.CreateIndexAsync(new CreateIndexReq
{
    CollectionName = "customized_setup",
    Indexes = [indexParam]
});

// 5. List indexes
ListIndexesResp res = await client.ListIndexesAsync(new ListIndexesReq { CollectionName = "customized_setup" });
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/indexes/create" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "customized_setup",
    "indexParams": [
      {
        "fieldName": "vector",
        "indexName": "vector_index",
        "metricType": "COSINE",
        "indexType": "AUTOINDEX",
        "params": { "build_level": 1 }
      }
    ]
  }'

curl --request POST \
  --url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/indexes/list" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{"collectionName": "customized_setup"}'
```

</TabItem>
</Tabs>

### 在 Zilliz Cloud 控制台设置 build_level\{#set-build_level-one-the-zilliz-cloud-console}

您也可以在 Zilliz Cloud 控制台中创建 Collection 时设置 `build_level`。

<Supademo id="cmfkua8whed1839ozdau9fzqp" title=""  />

1. 在目标集群的 **Collection** 页签中，单击 **+ 创建 Collection**。

1. 在**创建 Collection** 页面上配置 Schema。

    确保向量字段的数据类型是有效选项之一：**FLOAT_VECTOR**、**FLOAT16_VECTOR** 或 **BFLOAT16_VECTOR**。

1. 在**创建索引**部分，点击**编辑索引**。

1. 在弹出的窗口中，为向量字段设置**度量类型**和**索引构建级别**。
