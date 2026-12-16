---
title: "インデックスのビルドレベルを調整する | BYOC"
slug: /tune-index-build-level
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、`buildlevel` というパラメーターが導入されており、ユーザーは対象コレクションのストレージ容量と検索再現率のバランスを取ることができます。使用頻度が低いコレクションやより多くのストレージ容量が必要なコレクションでは、再現率がわずかに低下する代わりにストレージ容量を大幅に増やすことができ、その逆も同様です。このガイドでは、使用可能なオプションと、それらを使用してコレクションのインデックスを構築する方法について説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-tune-index-build-level
sidebar_label: "ビルドレベルを調整する"
sidebar_position: 62
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/tune-index-build-level/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';

# インデックスのビルドレベルを調整する

Zilliz Cloud では、`build_level` というパラメーターが導入されており、対象コレクションのストレージ容量と検索再現率のバランスを取ることができます。使用頻度が低いコレクションやより多くのストレージ容量が必要なコレクションでは、再現率がわずかに低下する代わりにストレージ容量を大幅に増やすことができ、その逆も同様です。このガイドでは、使用可能なオプションと、それらを使用してコレクションのインデックスを構築する方法について説明します。

<Admonition type="info" title="Notes">

この機能は現在 **PUBLIC REVIEW** 段階にあり、次の条件を満たす Dedicated クラスターにのみ適用されます。

- クラスターが **Performance-optimized**、**Capacity-optimized**、**Tiered-storage** タイプであること。

- クラスターが **Milvus v2.6.x** と互換性があること。

クラスターをアップグレードしてこの機能を試すことができます。さらに説明が必要な事項が発生した場合は、お問い合わせください。

</Admonition>

## 概要\{#overview}

タイプの異なる Zilliz Cloud クラスターでは、公称ストレージ容量が大きく異なります。Performance-optimized クラスター内のコレクションが低頻度利用を目的としている場合、または追加のストレージが必要な場合は、コレクション内の **FLOAT_VECTOR**、**FLOAT16_VECTOR**、**BFLOAT16_VECTOR** などの浮動小数点ベクトル型のベクトルフィールドにインデックスを作成する際に、`build_level` を Capacity-first オプションに設定することを検討してください。これにより再現率がわずかに低下する可能性がありますが、ストレージ容量を **30%** から **40%** 増やすことができます。

`build_level` パラメーターには、**Precision-first**（2）、**Balanced**（1）、**Capacity-first**（0）の 3つのオプションがあります。

- **Balanced**（1）

    これはデフォルトのオプションであり、ほとんどのシナリオで検索精度とストレージ容量のバランスを取ります。

- **Precision-first**（2）

    このオプションは検索パフォーマンスと高い再現率を優先し、高い精度が求められるコレクションに適しています。

- **Capacity-first**（0）

    このオプションはストレージ容量を重視し、追加のストレージスペースが必要なコレクションに最適です。

社内ベンチマークテストによると、デフォルトオプションはクラスターのタイプに関係なく、すべてのクラスターのストレージ容量を増やします。Performance-optimized クラスターでは、デフォルトオプションによりストレージ容量が **60%** 増加するうえ、パフォーマンス（QPS）も **17%** 向上します。

### Performance-optimized クラスター\{#performance-optimized-clusters}

次の表では、`build_level` の導入前後における Performance-optimized クラスターの容量、QPS、再現率を比較しています。デフォルトオプションでは再現率が維持され、QPS とストレージ容量の両方が増加していることがわかります。

| ビルドレベルオプション | 容量（CU あたり） | QPS | 再現率 |
| --- | --- | --- | --- |
| Capacity-first (0) | 500 万個の 768 次元ベクトル | &#126; 1,800 | 90% - 95% |
| Balanced (1) | 200 万個の 768 次元ベクトル | &#126; 2,800 | 91% - 97% |
| Precison-first (2) | 150 万個の 768 次元ベクトル | &#126; 2,900 | 92% - 98%（↑） |

### Capacity-optimized クラスター\{#capacity-optimized-clusters}

次の表では、`build_level` の導入前後における Capacity-optimized クラスターの容量、QPS、再現率を比較しています。デフォルトオプションでは再現率が維持され、QPS とストレージ容量の両方が増加していることがわかります。

| ビルドレベルオプション | 容量（CU あたり） | QPS | 再現率 |
| --- | --- | --- | --- |
| Capacity-first (0) | 1,200 万個の 768 次元ベクトル | &#126; 200 | 89% - 97% |
| Balanced (1) | 800 万個の 768 次元ベクトル | &#126; 300 | 93% - 98% |
| Precision-first (2) | 500 万個の 768 次元ベクトル | &#126; 350 | 94% - 98% |

### Tiered-storage クラスター\{#tiered-storage-clusters}

大部分のデータが S3 に保存されるため、メモリはもはや主要なボトルネックではありません。その結果、クラスターの最大容量は比較的安定したままとなります。最も大きな影響を受けるのは **再現率** であり、量子化レベルの違いによりパフォーマンスがわずかに変動します。

- **Balanced (1):** これは現在の状態を表しており、パフォーマンスは既存のベンチマークと一致したままです。

- **Precision-first (2):** ビルドレベルを上げると **再現率が約 3%～4% 向上** しますが、QPS がわずかに低下し、レイテンシーが若干増加します。

- **Capacity-first (0):** メリットが最小限であるため、この構成はまれであることが予想されます。容量は変わらないものの、QPS とレイテンシーがわずかに改善される代わりに、**再現率が 3%～4% 低下** します。

## 制限事項\{#limits}

操作を開始する前に、以下の制限事項を確認してください。

- このパラメーターは、コレクションにインデックスを作成する際に、**FLOAT_VECTOR**、**FLOAT16_VECTOR**、**BFLOAT16_VECTOR** などの浮動小数点ベクトル型のベクトルフィールドに設定する必要があります。

- 一度設定すると、このパラメーターは変更できません。ただし、必要に応じてインデックスを削除し、目的の設定で別のインデックスを作成できます。

- 移行またはバックアップを行うと、`build_level` の設定は削除されます。移行または復元が完了した後、必要に応じてインデックスを削除し、目的の設定で別のインデックスを作成できます。

## 手順\{#procedure}

ほとんどの場合、`build_level` を設定する必要はありません。デフォルト設定では、検索パフォーマンス、精度、ストレージ容量のバランスを取ることができます。

Zilliz Cloud では、プログラムまたは Zilliz Cloud コンソールで `build_level` を設定できます。

### プログラムで build_level を設定する\{#set-buildlevel-programmatically}

`build_level` を設定するには、**FLOAT_VECTOR**、**FLOAT16_VECTOR**、**BFLOAT16_VECTOR** などの浮動小数点型の[ベクトルフィールドにインデックスを作成する](./autoindex-explained) ときに設定する必要があります。

次の例では、コレクションがすでに作成されていることを前提としています。`build_level` を `1` に設定すると、**Balanced** オプションが適用されます。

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

### Zilliz Cloud コンソールで build_level を設定する\{#set-buildlevel-on-the-zilliz-cloud-console}

`build_level` をプログラムで設定する代わりに、コレクションの作成時に Zilliz Cloud コンソールで設定することもできます。

<Supademo id="cmfkua8whed1839ozdau9fzqp" title=""  />

1. Click **+ Create コレクション** on the Collection tab in the target cluster.

1. On the **Create Collection** page, set up the スキーマ.

    ベクトルフィールドのデータ型が、有効なオプションである **FLOAT_VECTOR**、**FLOAT16_VECTOR**、**BFLOAT16_VECTOR** のいずれかであることを確認してください。

1. In the **Create インデックス** section, click **Edit Index**.

1. In the prompted Edit ベクトル Index field, you can set **Metric Type** and **Index Build Level**.
