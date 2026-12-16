---
title: "Tune Index Build Level | Cloud"
slug: /tune-index-build-level
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud introduces a parameter called `buildlevel`, which allows users to balance storage capacity and search recall rate for the target collection. For collections that are infrequently used or need more storage space, you can sacrifice a small recall rate degradation in exchange for a huge increase in storage capacity, and vice versa. This guide explains the available options and how to use them to build indexes for collections. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-tune-index-build-level
sidebar_label: "Tune Build Level"
sidebar_position: 62
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/tune-index-build-level/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';

# Tune Index Build Level

Zilliz Cloud introduces a parameter called `build_level`, which allows users to balance storage capacity and search recall rate for the target collection. For collections that are infrequently used or need more storage space, you can sacrifice a small recall rate degradation in exchange for a huge increase in storage capacity, and vice versa. This guide explains the available options and how to use them to build indexes for collections.

<Admonition type="info" title="Notes">

This feature is currently in **PUBLIC REVIEW** and applies to dedicated clusters only if:

- The clusters are **Performance-optimized**, **Capacity-optimized**, and **Tiered-storage** type, and

- The clusters are compatible with **Milvus v2.6.x**.

You can upgrade your clusters to test this feature, and contact us if you encounter anything that needs further clarification.

</Admonition>

## Overview\{#overview}

Zilliz Cloud clusters of different types vary significantly in their claimed storage capacities. If a collection in a performance-optimized cluster is meant for infrequent use or requires additional storage, consider setting `build_level` to the capacity-first option when creating indexes for vector fields of the floating vector types, such as **FLOAT_VECTOR**, **FLOAT16_VECTOR**, and **BFLOAT16_VECTOR** in the collection. Although this may slightly reduce recall, it can boost storage capacity by **30%** to **40%**.

The `build_level` parameter has three options: **Precision-first** (2), **Balanced** (1), and **Capacity-first** (0).

- **Balanced** (1)

    This is the default option, balancing search precision and storage capacity for most scenarios.

- **Precision-first** (2)

    This option prioritizes search performance and high recall, suitable for collections that require high accuracy.

- **Capacity-first** (0)

    This option emphasizes storage capacity, ideal for collections that require additional storage space.

As shown in an internal benchmark test, the default option increases the storage capacity of all clusters regardless of their types. For performance-optimized clusters, the default option even yields a **60%** boost in storage capacity and a **17%** improvement in performance (QPS).

### Performance-optimized clusters\{#performance-optimized-clusters}

The following table compares the capacity, QPS, and recall rate of a performance-optimized cluster before and after introducing `build_level`. You can see that the default option maintains the recall rate and increases both QPS and storage capacity.

| Build Level Option | Capacity (Per CU) | QPS | Recall |
| --- | --- | --- | --- |
| Capacity-first (0) | 5 million 768-dim vectors | &#126; 1,800 | 90% - 95% |
| Balanced (1) | 2 million 768-dim vectors | &#126; 2,800 | 91% - 97% |
| Precison-first (2) | 1.5 million 768-dim vectors | &#126; 2,900 | 92% - 98% (↑) |

### Capacity-optimized clusters\{#capacity-optimized-clusters}

The following table compares the capacity, QPS, and recall rate of a capacity-optimized cluster before and after introducing `build_level`. You can see that the default option maintains the recall rate and increases both QPS and storage capacity.

| Build Level Option | Capacity (Per CU) | QPS | Recall |
| --- | --- | --- | --- |
| Capacity-first (0) | 12 million 768-dim vectors | &#126; 200 | 89% - 97% |
| Balanced (1) | 8 million 768-dim vectors | &#126; 300 | 93% - 98% |
| Precision-first (2) | 5 million 768-dim vectors | &#126; 350 | 94% - 98% |

### Tiered-storage clusters\{#tiered-storage-clusters}

Since the majority of the data is stored on S3, memory is no longer the primary bottleneck. Consequently, the maximum cluster capacity will remain relatively stable; the most significant impact will be on **Recall**, with minor variations in performance due to different quantization levels.

- **Balanced (1):** This represents the current state, where performance remains aligned with our existing benchmarks.

- **Precision-first (2):** Increasing the Build Level improves **Recall by approximately 3%–4%**, though it results in a slight decrease in QPS and a minor increase in latency.

- **Capacity-first (0):** This configuration is expected to be rare as the benefits are minimal. While capacity remains unchanged, **Recall drops by 3%–4%** in exchange for a marginal improvement in QPS and latency.

## Limits\{#limits}

Before starting the operations, familiarize yourself with the following limits:

- You need to set this parameter on a vector field of the floating vector types, including **FLOAT_VECTOR**, **FLOAT16_VECTOR**, and **BFLOAT16_VECTOR**, when indexing a collection.

- Once set, this parameter cannot be modified. However, you can drop the index and create another with the desired settings if necessary.

- A migration or backup will remove the `build_level` settings. After the migration or restoration is complete, you can drop the index and create another with the desired settings if necessary.

## Procedure\{#procedure}

In most cases, you do not need to set `build_level`. The default setting helps you strike a balance between search performance, precision, and storage capacity.

Zilliz Cloud allows you to set `build_level` either programmatically or on the Zilliz Cloud console.

### Set build_level programmatically\{#set-buildlevel-programmatically}

To set `build_level`, you need to do it when you [index a vector field](./autoindex-explained) of floating types, such as **FLOAT_VECTOR**, **FLOAT16_VECTOR**, and **BFLOAT16_VECTOR**.

The following example assumes that you have already created a collection. Setting `build_level` to `1` indicates that the **Balanced** option applies.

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

### Set build_level on the Zilliz Cloud console\{#set-buildlevel-on-the-zilliz-cloud-console}

Instead of setting `build_level` programmatically, you can also set it on the Zilliz Cloud console when you create a collection.

<Supademo id="cmfkua8whed1839ozdau9fzqp" title=""  />

1. Click **+ Create Collection** on the Collection tab in the target cluster.

1. On the **Create Collection** page, set up the schema.

    Ensure that the data type of the vector field is one of the valid options: **FLOAT_VECTOR**, **FLOAT16_VECTOR**, and **BFLOAT16_VECTOR**.

1. In the **Create Index** section, click **Edit Index**.

1. In the prompted Edit Vector Index field, you can set **Metric Type** and **Index Build Level**.
