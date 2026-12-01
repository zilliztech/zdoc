---
title: "指数関数的減衰 | Cloud"
slug: /exponential-decay
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指数関数的減衰では、検索結果の最初に急激な低下が生じ、その後は長い裾が続きます。速報ニュースのサイクルのように、関連性は最初は急速に低下しますが、時間が経っても重要性を保つストーリーもあります。指数関数的減衰は、理想的な範囲をわずかに超えたアイテムに厳しいペナルティを適用しながら、遠くのアイテムも引き続き検出可能にします。このアプローチは、近接性や新しさを大幅に優先しつつ、より遠い選択肢を完全に排除したくない場合に最適です。 | Cloud"
type: origin
displayed_sidebar: default
token: shared-exponential-decay
sidebar_label: "指数関数的減衰"
sidebar_position: 3
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/embeddings-reranking/reranking/exponential-decay.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 指数関数的減衰

指数関数的減衰では、検索結果の最初に急激な低下が生じ、その後は長い裾が続きます。速報ニュースのサイクルのように、関連性は最初は急速に低下しますが、時間が経っても重要性を保つストーリーもあります。指数関数的減衰は、理想的な範囲をわずかに超えたアイテムに厳しいペナルティを適用しながら、遠くのアイテムも引き続き検出可能にします。このアプローチは、近接性や新しさを大幅に優先しつつ、より遠い選択肢を完全に排除したくない場合に最適です。

他の減衰関数とは異なり、次のようになります。

- ガウス減衰では、より緩やかなベル型の低下が生じます。

- 線形減衰では、ちょうどゼロに達するまで一定の割合で減少します。

指数関数的減衰は、ペナルティを独自に「前方に集中」させ、関連性の低下の大部分を早い段階で適用しながら、最小限ではあるもののゼロではない関連性の長い裾を維持します。

## 指数関数的減衰を使用する場合\{#when-to-use-exponential-decay}

指数関数的減衰は、次のような場合に特に効果的です。

<table>
   <tr>
     <th><p>ユースケース</p></th>
     <th><p>例</p></th>
     <th><p>指数関数的減衰が適している理由</p></th>
   </tr>
   <tr>
     <td><p>ニュースフィード</p></td>
     <td><p>速報ニュースポータル</p></td>
     <td><p>古いニュースの関連性を迅速に下げながら、数日前の重要なストーリーも引き続き表示します。</p></td>
   </tr>
   <tr>
     <td><p>ソーシャルメディアのタイムライン</p></td>
     <td><p>アクティビティフィード、ステータス更新</p></td>
     <td><p>新しいコンテンツを強調しながら、バイラルになった古いコンテンツも浮上させます。</p></td>
   </tr>
   <tr>
     <td><p>通知システム</p></td>
     <td><p>アラートの優先順位付け</p></td>
     <td><p>最近のアラートに緊急性を持たせながら、重要なアラートの可視性を維持します。</p></td>
   </tr>
   <tr>
     <td><p>フラッシュセール</p></td>
     <td><p>期間限定オファー</p></td>
     <td><p>期限が近づくにつれて可視性を急速に低下させます。</p></td>
   </tr>
</table>

次の場合には指数関数的減衰を選択します。

- ユーザーが、非常に新しいアイテムや近くのアイテムが結果を強く支配することを期待している場合。

- 古いアイテムやより遠いアイテムでも、特に高い関連性があれば引き続き検出可能である必要がある場合。

- 関連性の低下を最初に集中させる必要がある場合（最初は急激で、後から徐々に緩やかになる）。

## 急激な低下の原理\{#sharp-drop-off-principle}

指数関数的減衰では、最初は急速に低下し、その後徐々に平坦になって、ゼロに近づきながらも決して到達しない長い裾を持つ曲線が作成されます。この数学的パターンは、放射性崩壊、人口減少、時間の経過に伴う情報の関連性などの自然現象に頻繁に現れます。

<Admonition type="info" icon="📘" title="Notes">

すべての時間パラメーター（`origin`、`offset`、`scale`）は、コレクションのデータと同じ単位を使用する必要があります。コレクションがタイムスタンプを別の単位（ミリ秒、マイクロ秒）で保存している場合は、すべてのパラメーターをそれに合わせて調整してください。

</Admonition>

![指数関数的減衰](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/17e0fb079e5353926c926314b0f310a5a8652a2161346bc9fc6a410a2be7a717.png)

上のグラフは、デジタルニュースプラットフォームで指数関数的減衰がニュース記事のランキングにどのように影響するかを示しています。

- `origin`（現在時刻）：現在の時点で、関連性が最大（1.0）になります。

- `offset`（3 時間）：速報ニュースの時間枠です。過去 3 時間以内に公開されたすべてのストーリーは完全な関連性スコア（1.0）を維持し、非常に新しいニュースがわずかな時間差によって不必要にペナルティを受けないようにします。

- `decay`（0.5）：スケール距離におけるスコアです。このパラメーターは、時間の経過とともにスコアがどれほど大幅に低下するかを制御します。

- `scale`（24 時間）：関連性が減衰値まで低下する期間です。ちょうど 24 時間経過したニュース記事は、関連性スコアが半分（0.5）になります。

曲線からわかるように、24 時間を超えたニュース記事は関連性が低下し続けますが、完全にゼロになることはありません。数日前のストーリーでも最小限の関連性は維持されるため、重要でありながら古いニュースもフィードに表示されます（ただしランキングは低くなります）。

この動作は、ニュースの関連性が通常どのように機能するかを模倣しています。つまり、非常に新しいストーリーが強く上位を占めますが、重要な古いストーリーでも、ユーザーの関心に特に高い関連性があれば上位に現れることがあります。

## 計算式\{#formula}

指数関数的減衰スコアを計算する数式は次のとおりです。

$$
S(doc) = \exp\left( \lambda \cdot \max\left(0, \left|fieldvalue_{doc} - origin\right| - offset \right) \right)
$$

ここで、次のようになります。

$$
\lambda = \frac{\ln(decay)}{scale}
$$

平易な言葉で分解すると、次のようになります。

1. フィールド値が原点からどれだけ離れているかを計算します：$|fieldvalue_{doc} - origin|$。

2. オフセット（存在する場合）を減算しますが、ゼロを下回らないようにします：$\max(0, distance - offset)$。

3. スケールと減衰のパラメーターから計算される $\lambda$ を掛けます。

4. 指数を計算します。これにより、0 から 1 の間の値が得られます：$\exp(\lambda \cdot value)$。

$\lambda$ の計算では、スケールと減衰のパラメーターが指数関数のレートパラメーターに変換されます。$\lambda$ がより負の値であるほど、最初の低下が急激になります。

## 指数関数的減衰を使用する\{#use-exponential-decay}

指数関数的減衰は、Zilliz Cloud の標準ベクトル検索とハイブリッド検索の両方の操作に適用できます。この機能を実装するための主要なコードスニペットを以下に示します。

<Admonition type="info" icon="📘" title="Notes">

減衰関数を使用する前に、減衰計算に使用する適切な数値フィールド（タイムスタンプ、距離など）を持つコレクションをまず作成する必要があります。コレクションの設定、スキーマ定義、データ挿入を含む完全な動作例については、[Decay Ranker Tutorial](./tutorial-implement-time-based-ranking) を参照してください。

</Admonition>

### 減衰ランカーを作成する\{#create-a-decay-ranker}

コレクションを数値フィールド（この例では `publish_time`）で設定したら、指数関数的減衰ランカーを作成します。

<Admonition type="info" icon="📘" title="Notes">

**時間単位の整合性**：時間ベースの減衰を使用する場合は、`origin`、`scale`、`offset` の各パラメーターに、コレクションのデータと同じ時間単位を使用してください。コレクションがタイムスタンプを秒単位で保存している場合は、すべてのパラメーターに秒を使用します。ミリ秒単位で保存している場合は、すべてのパラメーターにミリ秒を使用します。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import Function, FunctionType
import datetime

# Create an exponential decay ranker for news recency
# Note: All time parameters must use the same unit as your collection data
rerank = Function(
    name="news_recency",                  # Function identifier
    input_field_names=["publish_time"],   # Numeric field to use
    function_type=FunctionType.RERANK,    # Function type. Must be RERANK
    params={
        "reranker": "decay",              # Specify decay reranker
        "function": "exp",                # Choose exponential decay
        "origin": int(datetime.datetime.now().timestamp()),  # Current time (seconds, matching collection data)
        "offset": 3 * 60 * 60,            # 3 hour breaking news window (seconds)
        "decay": 0.5,                     # Half score at scale distance
        "scale": 24 * 60 * 60             # 24 hours (in seconds, matching collection data)
    }
)
```

</TabItem>

<TabItem value='java'>

```java
import java.util.Collections;
import io.milvus.v2.service.vector.request.ranker.DecayRanker;

DecayRanker rerank = DecayRanker.builder()
        .name("news_recency")
        .inputFieldNames(Collections.singletonList("publish_time"))
        .function("exp")
        .origin(System.currentTimeMillis() / 1000)  // Current time (seconds, matching collection data)
        .offset(3 * 60 * 60)            // 3 hour breaking news window (seconds)
        .decay(0.5)                     // Half score at scale distance
        .scale(24 * 60 * 60)            // 24 hours (in seconds, matching collection data)
        .build();
```

</TabItem>

<TabItem value='go'>

```go
import (
    "time"

    "github.com/milvus-io/milvus/client/v3/entity"
)

// Create an exponential decay ranker for news recency
// Note: All time parameters must use the same unit as your collection data
rerank := entity.NewFunction().
    WithName("news_recency").
    WithInputFields("publish_time").
    WithType(entity.FunctionTypeRerank).
    WithParam("reranker", "decay").
    WithParam("function", "exp").
    WithParam("origin", time.Now().Unix()).
    WithParam("offset", 3*60*60).
    WithParam("decay", 0.5).
    WithParam("scale", 24*60*60)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

// Create an exponential decay ranker for news recency
// Note: All time parameters must use the same unit as your collection data
let origin = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)
    .unwrap()
    .as_secs();
let rerank = {
    let rerank = DecayRerank::new()
        .name("news_recency")
        .decay_function("exp")
        .origin(origin)
        .offset(3 * 60 * 60)
        .decay(0.5)
        .scale(24 * 60 * 60);
    let value = rerank.get_function().clone().input_fields(["publish_time"]);
    rerank.function(value)
};
```

</TabItem>

<TabItem value='c++'>

```cpp
#include <ctime>
#include <memory>
#include "milvus/MilvusClientV2.h"

auto rerank = std::make_shared<milvus::DecayRerank>("news_recency");
rerank->AddInputFieldName("publish_time");
rerank->SetFunction("exp");
rerank->SetOrigin(std::time(nullptr));  // Current time (seconds, matching collection data)
rerank->SetScale(24 * 60 * 60);
rerank->SetOffset(3 * 60 * 60);
rerank->SetDecay(0.5);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { FunctionType } from "@zilliz/milvus2-sdk-node";

const rerank = {
  name: "news_recency",
  input_field_names: ["publish_time"],
  type: FunctionType.RERANK,
  params: {
    reranker: "decay",
    function: "exp",
    origin: Math.floor(Date.now() / 1000), // Current time (seconds)
    offset: 3 * 60 * 60,                   // 3 hour breaking news window (seconds)
    decay: 0.5,                            // Half score at scale distance
    scale: 24 * 60 * 60,                   // 24 hours (seconds)
  },
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

// Create an exponential decay ranker for news recency
// Note: All time parameters must use the same unit as your collection data
var rerank = new DecayRerank("news_recency")  // Function identifier
    .WithInputField("publish_time")           // Numeric field to use
    .WithFunction("exp")                      // Choose exponential decay
    .WithOrigin(DateTimeOffset.UtcNow.ToUnixTimeSeconds())  // Current time (seconds, matching collection data)
    .WithOffset(3 * 60 * 60)                  // 3 hour breaking news window (seconds)
    .WithDecay(0.5f)                          // Half score at scale distance
    .WithScale(24 * 60 * 60);                 // 24 hours (in seconds, matching collection data)
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The RESTful API does not expose a standalone "create a decay ranker"
# endpoint. The decay function is passed inline through the functionScore
# field of the search request (see the next section).
```

</TabItem>

</Tabs>

### 標準ベクトル検索に適用する\{#apply-to-standard-vector-search}

減衰ランカーを定義したら、検索操作時に `ranker` パラメーターに渡すことで適用できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Apply decay ranker to vector search
result = milvus_client.search(
    collection_name,
    data=[your_query_vector],             # Replace with your query vector
    anns_field="dense",                   # Vector field to search
    limit=10,                             # Number of results
    output_fields=["title", "publish_time"], # Fields to return
    #  highlight-next-line
    ranker=rerank,                        # Apply the decay ranker
    consistency_level="Strong"
)
```

</TabItem>

<TabItem value='java'>

```java
import java.util.Arrays;
import java.util.Collections;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.service.vector.request.FunctionScore;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;

String COLLECTION_NAME = "collection_name";

SearchReq searchReq = SearchReq.builder()
        .collectionName(COLLECTION_NAME)
        .data(Collections.singletonList(new FloatVec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f, 0.5f, 0.6f, 0.7f, 0.8f))))  // Replace with your query vector
        .annsField("dense")                    // Vector field to search
        .limit(10)                             // Number of results
        .outputFields(Arrays.asList("title", "publish_time"))  // Fields to return
        .functionScore(FunctionScore.builder()
                .addFunction(rerank)           // Apply the decay ranker
                .build())
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build();
SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Apply decay ranker to vector search
resultSets, err := cli.Search(ctx, milvusclient.NewSearchOption(
    "collection_name", 10, []entity.Vector{
        entity.FloatVector{0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8}, // Replace with your query vector
    }).
    WithANNSField("dense").                    // Vector field to search
    WithOutputFields("title", "publish_time"). // Fields to return
    WithFunctionReranker(rerank).              // Apply the decay ranker
    WithConsistencyLevel(entity.ClStrong))
if err != nil {
    panic(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

// Apply decay ranker to vector search
let response = client.search(
    SearchRequest::builder()
        .collection_name("collection_name")
        .vector_field("dense")                                // Vector field to search
        .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]])) // Replace with your query vector
        .limit(10)                                             // Number of results
        .output_fields(["title", "publish_time"])             // Fields to return
        .rerank(FunctionScore::new().add_function(rerank))    // Apply the decay ranker
        .consistency_level(ConsistencyLevel::Strong)
        .build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include <iostream>
#include <memory>
#include "milvus/MilvusClientV2.h"

auto function_score = std::make_shared<milvus::FunctionScore>();
function_score->AddFunction(rerank);

auto request = milvus::SearchRequest()
                   .WithCollectionName(collection_name)
                   .WithAnnsField("dense")
                   .WithRerank(function_score)
                   .WithLimit(10)
                   .AddOutputField("title")
                   .AddOutputField("publish_time")
                   .AddFloatVector(your_query_vector)
                   .WithConsistencyLevel(milvus::ConsistencyLevel::STRONG);

milvus::SearchResponse response;
auto status = client->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const milvusClient = new MilvusClient("YOUR_CLUSTER_ENDPOINT");

const result = await milvusClient.search({
  collection_name: "collection_name",
  data: [[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]], // Replace with your query vector
  anns_field: "dense",
  limit: 10,
  output_fields: ["title", "publish_time"],
  rerank: rerank, // Apply the decay ranker
  consistency_level: "Strong",
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

// Apply decay ranker to vector search
var result = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    VectorFieldName = "dense",                    // Vector field to search
    Vectors = new[] { new ReadOnlyMemory<float>(yourQueryVector) },  // Replace with your query vector
    Limit = 10,                                   // Number of results
    Parameters = new SearchParameters
    {
        OutputFields = { "title", "publish_time" }, // Fields to return
        FunctionScoreReranker = rerank,             // Apply the decay ranker
        ConsistencyLevel = ConsistencyLevel.Strong
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl -s YOUR_CLUSTER_ENDPOINT/v2/vectordb/entities/search \
    -H "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "collectionName": "collection_name",
        "data": [[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]],
        "annsField": "dense",
        "limit": 10,
        "outputFields": ["title", "publish_time"],
        "functionScore": {
            "functions": [{
                "name": "news_recency",
                "type": "Rerank",
                "inputFieldNames": ["publish_time"],
                "outputFieldNames": [],
                "params": {
                    "reranker": "decay",
                    "function": "exp",
                    "origin": 1790872778,
                    "offset": 10800,
                    "decay": 0.5,
                    "scale": 86400
                }
            }],
            "params": {}
        },
        "consistencyLevel": "Strong"
    }'
```

</TabItem>

</Tabs>
