---
title: "RRF Ranker | Cloud"
slug: /reranking-rrf
sidebar_label: "RRF Ranker"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "RRF (互反排名融合) Ranker 是 Zilliz Cloud 混合搜索的一种重排序策略，它根据多个向量搜索路径的排名位置而非原始相似度得分来平衡结果。就像体育锦标赛会考虑选手的排名而非个人统计数据一样，RRF Ranker 根据每个项目在不同搜索路径中的排名高低来合并搜索结果，从而生成一个公平且平衡的最终排名。 | Cloud"
type: origin
token: zh-reranking-rrf
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/reranking-rrf/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# RRF Ranker

RRF (互反排名融合) Ranker 是 Zilliz Cloud 混合搜索的一种重排序策略，它根据多个向量搜索路径的排名位置而非原始相似度得分来平衡结果。就像体育锦标赛会考虑选手的排名而非个人统计数据一样，RRF Ranker 根据每个项目在不同搜索路径中的排名高低来合并搜索结果，从而生成一个公平且平衡的最终排名。

## 何时使用 RRF Ranker\{#when-to-use-rrf-ranker}

RRF Ranker 专为混合搜索场景而设计，在这些场景中，你可以平衡来自多个向量搜索路径的结果，而无需分配明确的重要性权重。它在以下方面特别有效：

| 用例 | 示例 | 为什么RRF Ranker 效果良好 |
| --- | --- | --- |
| 同等重要性的多模态搜索 | 图像文本搜索，两种模态同等重要 | 平衡结果，无需进行任意权重分配 |
| 集成向量搜索 | 结合不同嵌入模型的结果 | 民主地合并排名，不偏袒任何特定模型的评分分布 |
| 跨语言搜索 | 跨多种语言查找文档 | 公平地对结果进行排名，而不考虑特定语言的嵌入特征 |
| 专家建议 | 整合多个专家系统的建议 | 当不同系统使用不可比的评分方法时，创建共识排名 |

如果您的混合搜索应用程序需要在不分配明确权重的情况下民主地平衡多个搜索路径，RRF Ranker 是您的理想选择。

<NextChannel action="include">

如果某些搜索路径比其他路径更可靠，但它们的原始分数不可比较，您仍然可以按排名融合结果，并为每条路径分配各自的权重。详情请参阅 [为搜索路径分配权重](./reranking-rrf#assign-weights-to-search-paths)。若要合并各路径的分数而不是排名，请使用 [Weighted Ranker](./reranking-weighted-reranker)。

</NextChannel>

## RRF Ranker 工作机制\{#mechanism-of-rrf-ranker}

RRF Ranker 策略的主要工作流程如下：

1. **收集搜索排名**：收集向量搜索各路径结果的排名（rank_1、rank_2）。

1. **合并排名**：根据公式转换每条路径的排名（rank_rrf_1、rank_rrf_2）。

    计算公式涉及 *N*，表示检索次数。*ranki*(*d*)是由*第 i* 个检索器生成的文档 *d* 的排名位置。*k* 是一个平滑参数，通常设置为 60。

1. **聚合排名**：根据组合排名对搜索结果进行重新排序，以生成最终结果。

![EcHYw1ZDYhANJObodP2cnElGnXK](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/EcHYw1ZDYhANJObodP2cnElGnXK.png)

## RRF Ranker 示例\{#example-of-rrf-ranker}

此示例展示了在稀疏-密集向量上进行的混合搜索（topK=5），并说明了 RRF Ranker 策略如何对两次近似最近邻（ANN）搜索的结果进行重排序。

- 文本稀疏向量的 ANN 搜索结果（topK=5）：

    | **ID** | **排名（稀疏）** |
    | --- | --- |
    | 101 | 1 |
    | 203 | 2 |
    | 150 | 3 |
    | 198 | 4 |
    | 175 | 5 |

- 文本密集向量的 ANN 搜索结果（topK=5）：

    | **ID** | **排名（密集）** |
    | --- | --- |
    | 198 | 1 |
    | 101 | 2 |
    | 110 | 3 |
    | 175 | 4 |
    | 250 | 5 |

- 使用RRF重新排列两组搜索结果的排名。假设平滑参数`k`设置为60。

    | **ID** | **得分（稀疏）** | **得分（密集）** | **最终得分** |
    | --- | --- | --- | --- |
    | 101 | 1 | 2 | 1/(60+1)+1/(60+2) = 0.03252247 |
    | 198 | 4 | 1 | 1/(60+4)+1/(60+1) = 0.03201844 |
    | 175 | 5 | 4 | 1/(60+5)+1/(60+4) = 0.03100962 |
    | 203 | 2 | N/A | 1/(60+2) = 0.01612903 |
    | 150 | 3 | N/A | 1/(60+3) = 0.01587302 |
    | 110 | N/A | 3 | 1/(60+3) = 0.01587302 |
    | 250 | N/A | 5 | 1/(60+5) = 0.01538462 |

- 重排序后的最终结果（topK=5）：

    | **排名** | **ID** | **最终得分** |
    | --- | --- | --- |
    | 1 | 101 | 0.03252247 |
    | 2 | 198 | 0.03201844 |
    | 3 | 175 | 0.03100962 |
    | 4 | 203 | 0.01612903 |
    | 5 | 150 | 0.01587302 |
    | 5 | 110 | 0.01587302 |

## 使用 RRF Ranker\{#usage-of-rrf-ranker}

使用 RRF Ranker 策略时，需要配置参数 `k`。它是一个平滑参数，可以有效改变全文搜索与向量搜索的相对权重。该参数的默认值为 60，可在 (0, 16384) 范围内调整。取值应为浮点数，建议值在 [10, 100] 之间。虽然 `k=60` 是常见选择，但最优 `k` 值可能因具体应用和数据集而异。我们建议根据具体用例测试和调整此参数，以实现最佳性能。

### 创建一个 RRF Ranker\{#rrf-ranker}

在您的集合设置了多个向量字段后，使用适当的平滑参数创建一个RRF排序器：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import Function, FunctionType

rerank = Function(
    name="rrf",
    input_field_names=[], # Must be an empty list
    function_type=FunctionType.RERANK,
    params={
        "reranker": "rrf", 
        "k": 100  # Optional
    }
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

CreateCollectionReq.Function rerank = CreateCollectionReq.Function.builder()
        .name("rrf")
        .functionType(FunctionType.RERANK)
        .param("reranker", "rrf")
        .param("k", "100")
        .build();
```

</TabItem>

<TabItem value='go'>

<NextChannel action="exclude">

```go
import "github.com/milvus-io/milvus/client/v3/entity"

rerank := entity.NewFunction().

    WithName("rrf").

    WithType(entity.FunctionTypeRerank).

    WithInputFields().

    WithParam("reranker", "rrf").

    WithParam("k", 100)
```

</NextChannel>

<NextChannel action="include">

```go
import "github.com/milvus-io/milvus/client/v3/milvusclient"

rerank := milvusclient.NewRRFReranker().WithK(100)
```

</NextChannel>

</TabItem>

<TabItem value='rust'>

<NextChannel action="exclude">

```rust
let rerank = Function::new()

    .name("rrf")

    .function_type(FunctionType::Rerank)

    .param("reranker", "rrf")

    .param("k", "100");
```

</NextChannel>

<NextChannel action="include">

```rust
use milvus::v2::prelude::*;

let rerank = RRFRerank::new().k(100);
```

</NextChannel>

</TabItem>

<TabItem value='c++'>

<NextChannel action="exclude">

```c++
auto rerank = std::make_shared<milvus::Function>("rrf", milvus::FunctionType::RERANK);
rerank->AddParam("reranker", "rrf");
rerank->AddParam("k", "100");
```

</NextChannel>

<NextChannel action="include">

```cpp
#include <memory>
#include "milvus/MilvusClientV2.h"

auto rerank = std::make_shared<milvus::RRFRerank>(100);
```

</NextChannel>

</TabItem>

<TabItem value='javascript'>

```javascript
import { FunctionType } from "@zilliz/milvus2-sdk-node";

const rerank = {
  name: "rrf",
  input_field_names: [],
  function_type: FunctionType.RERANK,
  params: {
    reranker: "rrf",
    k: 100,
  },
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful

functions='[

  {

    "name": "rrf",

    "type": "Rerank",

    "inputFieldNames": [],

    "params": {

      "reranker": "rrf",

      "k": 100

    }

  }

]'
```

</TabItem>
</Tabs>

| 参数 | 必填？ | 描述 | 值/示例 |
| --- | --- | --- | --- |
| `name` | 是 | 此函数的唯一标识符 | `"rrf"` |
| `input_field_names` | 是 | 要应用该函数的向量字段列表（对于RRF Ranker 而言必须为空） | [] |
| `function_type` | 是 | 要调用的函数类型；使用 `RERANK` 来指定重排序策略 | `FunctionType.RERANK` |
| `params.reranker` | 是 | 指定要使用的重排序方法。<br/>必须设置为`rrf`才能使用RRF Ranker。 | `"rrf"` |
| `params.k` | 否 | 平滑参数，用于控制文档排名的影响；较高的 `k` 会降低对高排名的敏感度。范围：(0, 16384)；默认值：`60`。<br/>详情请参考[ RRF排序器的机制](./reranking-rrf#mechanism-of-rrf-ranker)。 | `100` |

<NextChannel action="include">

### 为搜索路径分配权重\{#assign-weights-to-search-paths}

设置 `params.weights`，让每条搜索路径对融合排名产生不同的影响。每个文档的分数变为 `score(d) = Σ weights[i] / (k + rank_i(d))`。位置 *i* 处的值适用于混合搜索调用中的第 *i* 个搜索请求，顺序与您传入请求的顺序一致。每个权重的取值范围必须为 0 到 1（含），并且必须为每个搜索请求恰好提供一个权重；否则，请求将因参数错误而失败。权重不会被归一化，也不需要总和为 1。权重为 `0` 会移除该路径对分数的贡献，但其结果仍可能出现在合并结果中。如果省略 `weights`，每条路径的权重都为 1，这就是经典 RRF。

<Admonition type="info" icon="📘" title="说明">

Weighted RRF 要求集群兼容 Milvus v3.0.x 或 Milvus v2.6.x。更早版本会忽略 `weights` 参数，且不会返回错误，并使用经典 RRF 对结果进行排名。

</Admonition>

例如，将权重 `[0.3, 0.7]` 应用于上面的 [稀疏-稠密示例](./reranking-rrf#example-of-rrf-ranker)，并将 `k` 设置为 60。稀疏请求先传入，因此 `0.3` 应用于稀疏搜索，而 `0.7` 应用于稠密搜索：

<table>
   <tr>
     <th><p><strong>ID</strong></p></th>
     <th><p><strong>排名（稀疏）</strong></p></th>
     <th><p><strong>排名（稠密）</strong></p></th>
     <th><p><strong>最终分数</strong></p></th>
   </tr>
   <tr>
     <td><p>101</p></td>
     <td><p>1</p></td>
     <td><p>2</p></td>
     <td><p>0.3/(60+1)+0.7/(60+2) = 0.01620836</p></td>
   </tr>
   <tr>
     <td><p>198</p></td>
     <td><p>4</p></td>
     <td><p>1</p></td>
     <td><p>0.3/(60+4)+0.7/(60+1) = 0.01616291</p></td>
   </tr>
   <tr>
     <td><p>175</p></td>
     <td><p>5</p></td>
     <td><p>4</p></td>
     <td><p>0.3/(60+5)+0.7/(60+4) = 0.01555288</p></td>
   </tr>
   <tr>
     <td><p>110</p></td>
     <td><p>N/A</p></td>
     <td><p>3</p></td>
     <td><p>0.7/(60+3) = 0.01111111</p></td>
   </tr>
   <tr>
     <td><p>250</p></td>
     <td><p>N/A</p></td>
     <td><p>5</p></td>
     <td><p>0.7/(60+5) = 0.01076923</p></td>
   </tr>
   <tr>
     <td><p>203</p></td>
     <td><p>2</p></td>
     <td><p>N/A</p></td>
     <td><p>0.3/(60+2) = 0.00483871</p></td>
   </tr>
   <tr>
     <td><p>150</p></td>
     <td><p>3</p></td>
     <td><p>N/A</p></td>
     <td><p>0.3/(60+3) = 0.00476190</p></td>
   </tr>
</table>

在 topK=5 的情况下，仅出现在稠密结果中的 ID 110 和 250 会取代最终结果中的 ID 203 和 150。

要创建加权 RRF Ranker，请将 `weights` 添加到 ranker 参数中，然后在[混合搜索](./reranking-rrf#apply-to-hybrid-search)中传入配置好权重的 Ranker。如果调用示例中直接创建了未加权的 Ranker，请将其替换为下方对应语言的加权 Ranker。对于 cURL，请将该对象作为混合搜索请求的 `rerank` 值：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
from pymilvus import Function, FunctionType

ranker = Function(
    name="rrf",
    input_field_names=[], # Must be an empty list
    function_type=FunctionType.RERANK,
    params={
        "reranker": "rrf",
        "k": 100,
        "weights": [0.3, 0.7]  # One weight per search request, in request order
    }
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

CreateCollectionReq.Function rerank = CreateCollectionReq.Function.builder()
        .name("rrf")
        .functionType(FunctionType.RERANK)
        .param("reranker", "rrf")
        .param("k", "100")
        .param("weights", "[0.3, 0.7]")
        .build();
```

</TabItem>

<TabItem value='go'>

```go
import "github.com/milvus-io/milvus/client/v3/milvusclient"

rerank := milvusclient.NewRRFReranker().WithK(100).WithWeights([]float64{0.3, 0.7})
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

// Hybrid search reads RRF settings from the strategy and params keys
let rerank = Function::new()
    .name("rrf")
    .function_type(FunctionType::Rerank)
    .param("strategy", "rrf")
    .param("params", r#"{"k": 100, "weights": [0.3, 0.7]}"#);
```

</TabItem>

<TabItem value='c++'>

```cpp
#include <memory>
#include "milvus/MilvusClientV2.h"

// Hybrid search reads RRF settings from the strategy and params keys
auto rerank = std::make_shared<milvus::Function>("rrf", milvus::FunctionType::RERANK);
rerank->AddParam("strategy", "rrf");
rerank->AddParam("params", R"({"k": 100, "weights": [0.3, 0.7]})");
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { FunctionType } from "@zilliz/milvus2-sdk-node";

const ranker = {
  name: "rrf",
  input_field_names: [],
  type: FunctionType.RERANK,
  params: {
    reranker: "rrf",
    k: 100,
    weights: [0.3, 0.7],
  },
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
using System.Collections.Generic;
using Milvus.Client.V2.Types;

var rerank = new WeightedRrfReranker();

// RrfReranker does not accept weights, so implement IReranker.
// Hybrid search reads RRF settings from the strategy and params keys.
sealed class WeightedRrfReranker : IReranker
{
    public IReadOnlyList<KeyValuePair<string, string>> ToRankParams() => new[]
    {
        new KeyValuePair<string, string>("strategy", "rrf"),
        new KeyValuePair<string, string>("params", "{\"k\": 100, \"weights\": [0.3, 0.7]}")
    };

    public FunctionScore? ToFunctionScore() => null;
}
```

</TabItem>

<TabItem value='bash'>

```bash
"rerank": {
    "strategy": "rrf",
    "params": {
        "k": 100,
        "weights": [0.3, 0.7]
    }
}
```

</TabItem>

</Tabs>

<Admonition type="info" icon="📘" title="说明">

请以上述形式传入权重。除 Go SDK 中的 `WithWeights` 之外，各 SDK 的 RRF 辅助类都没有 weights 选项；通过通用参数方法添加到这些辅助类中的权重会被忽略，且不会报错。

</Admonition>

</NextChannel>

### 在混合搜索中使用\{#apply-to-hybrid-search}

RRF Ranker 专为结合多个向量字段的混合搜索操作而设计。以下是在混合搜索中使用它的方法：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, AnnSearchRequest

# Connect to Milvus server
milvus_client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")

# Assume you have a collection setup

# Define text vector search request
text_search = AnnSearchRequest(
    data=["modern dining table"],
    anns_field="text_vector",
    param={},
    limit=10
)

# Define image vector search request
image_search = AnnSearchRequest(
    data=[image_embedding],  # Image embedding vector
    anns_field="image_vector",
    param={},
    limit=10
)

# Apply RRF Ranker to product hybrid search
# The smoothing parameter k controls the balance
hybrid_results = milvus_client.hybrid_search(
    collection_name,
    [text_search, image_search],  # Multiple search requests
    # highlight-next-line
    ranker=rerank,  # Apply the RRF ranker
    limit=10,
    output_fields=["product_name", "price", "category"]
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;

import io.milvus.v2.client.MilvusClientV2;

import io.milvus.v2.service.vector.request.AnnSearchReq;

import io.milvus.v2.service.vector.request.HybridSearchReq;

import io.milvus.v2.service.vector.response.SearchResp;

import io.milvus.v2.service.vector.request.data.EmbeddedText;

import io.milvus.v2.service.vector.request.data.FloatVec;

import java.util.ArrayList;

import java.util.Arrays;

import java.util.Collections;

import java.util.List;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()

        .uri("YOUR_CLUSTER_ENDPOINT")

        .build());

List<AnnSearchReq> searchRequests = new ArrayList<>();

searchRequests.add(AnnSearchReq.builder()

        .vectorFieldName("text_vector")

        .vectors(Collections.singletonList(new EmbeddedText("modern dining table")))

        .limit(10)

        .build());

searchRequests.add(AnnSearchReq.builder()

        .vectorFieldName("image_vector")

        .vectors(Collections.singletonList(new FloatVec(imageEmbedding)))

        .limit(10)

        .build());

HybridSearchReq hybridSearchReq = HybridSearchReq.builder()

        .collectionName(collectionName)

        .searchRequests(searchRequests)

        .ranker(rerank)

        .limit(10)

        .outFields(Arrays.asList("product_name", "price", "category"))

        .build();

SearchResp searchResp = client.hybridSearch(hybridSearchReq);
```

</TabItem>

<TabItem value='go'>

```go
import (

    "context"

    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"

    "github.com/milvus-io/milvus/client/v3/milvusclient"

)

ctx := context.Background()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{

    Address: "YOUR_CLUSTER_ENDPOINT",

})

if err != nil {

    fmt.Println(err.Error())

    // handle error

}

// Define text vector search request

textSearch := milvusclient.NewAnnRequest("text_vector", 10, entity.FloatVector(textEmbedding))

// Define image vector search request

imageSearch := milvusclient.NewAnnRequest("image_vector", 10, entity.FloatVector(imageEmbedding))

// Apply RRF Ranker to product hybrid search

resultSets, err := client.HybridSearch(ctx, milvusclient.NewHybridSearchOption(

    collectionName, 10, textSearch, imageSearch,

).WithReranker(milvusclient.NewRRFReranker()))

if err != nil {

    fmt.Println(err.Error())

    // handle error

}

fmt.Println(resultSets)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT");

let client = ClientV2::new(&config).await?;

// Define text vector search request

let text_search = SubSearchRequest::builder()

    .vector_field("text_vector")

    .vectors(SearchVectors::EmbeddedText(vec!["modern dining table".to_string()]))

    .limit(10)

    .build()?;

// Define image vector search request

let image_search = SubSearchRequest::builder()

    .vector_field("image_vector")

    .vectors(SearchVectors::Float(vec![image_embedding]))

    .limit(10)

    .build()?;

// Apply RRF Ranker to product hybrid search

let hybrid_results = client

    .hybrid_search(

        HybridSearchRequest::builder()

            .collection_name(collection_name)

            .sub_requests(vec![text_search, image_search])

            .rerank(RRFRerank::new().k(100))

            .limit(10)

            .output_fields(["product_name", "price", "category"])

            .build()?,

    )

    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
auto text_search = milvus::SubSearchRequest()
                    .WithLimit(10)
                    .WithAnnsField("text_vector")
                    .AddEmbeddedText("modern dining table");

auto image_search = milvus::SubSearchRequest()
                    .WithLimit(10)
                    .WithAnnsField("image_vector")
                    .AddFloatVector(image_embedding);

auto request = milvus::HybridSearchRequest()
                    .WithCollectionName(collection_name)
                    .WithLimit(10)
                    .AddSubRequest(std::make_shared<milvus::SubSearchRequest>(std::move(text_search)))
                    .AddSubRequest(std::make_shared<milvus::SubSearchRequest>(std::move(image_search)))
                    .WithRerank(rerank)
                    .AddOutputField("product_name")
                    .AddOutputField("price")
                    .AddOutputField("category");

milvus::SearchResponse response;
auto status = client->HybridSearch(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, FunctionType } from "@zilliz/milvus2-sdk-node";

const milvusClient = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT" });

const text_search = {
    data: ["modern dining table"],
    anns_field: "text_vector",
    param: {},
    limit: 10,
};

const image_search = {
  data: [image_embedding],
  anns_field: "image_vector",
  param: {},
  limit: 10,
};

const search = await milvusClient.search({
  collection_name: collection_name,
  data: [text_search, image_search],
  output_fields: ["product_name", "price", "category"],
  limit: 10,
  rerank: rerank,
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"

export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \

--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/hybrid_search" \

--header "Authorization: Bearer ${TOKEN}" \

--header "Content-Type: application/json" \

-d '{

    "collectionName": "collection_name",

    "data": [

        {

            "data": ["modern dining table"],

            "annsField": "text_vector",

            "limit": 10

        },

        {

            "data": [image_embedding],

            "annsField": "image_vector",

            "limit": 10

        }

    ],

    "rerank": {

        "strategy": "rrf",

        "params": {

            "k": 100

        }

    },

    "limit": 10,

    "outputFields": ["product_name", "price", "category"]

}'
```

</TabItem>
</Tabs>

有关混合搜索的更多信息，请参阅[多向量混合搜索](./hybrid-search)。
