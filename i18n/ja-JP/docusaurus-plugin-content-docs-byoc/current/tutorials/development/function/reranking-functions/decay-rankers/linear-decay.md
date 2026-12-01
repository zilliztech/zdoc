---
title: "Linear Decay | BYOC"
slug: /linear-decay
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Linear Decay は、検索結果内の絶対的なゼロ地点で終了する直線的な低下を作成します。開催が近づいたイベントのカウントダウンで、イベントが終了するまで関連性が徐々に薄れていくのと同じように、Linear Decay はアイテムが理想の地点から離れるにつれて関連性を予測可能かつ一定の割合で低下させ、完全に消失するまで続けます。このアプローチは、明確なカットオフを伴う一貫した減衰率を必要とし、特定の境界を超えたアイテムを結果から完全に除外したい場合に最適です。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-linear-decay
sidebar_label: "Linear Decay"
sidebar_position: 4
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/embeddings-reranking/reranking/linear-decay.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Linear Decay

Linear Decay は、検索結果内の絶対的なゼロ地点で終了する直線的な低下を作成します。開催が近づいたイベントのカウントダウンでは、イベントが終了するまで関連性が徐々に薄れていきます。これと同じように、Linear Decay はアイテムが理想の地点から離れるにつれて、関連性を予測可能かつ一定の割合で低下させ、アイテムが完全に消失するまで続けます。このアプローチは、明確なカットオフを伴う一貫した減衰率を必要とし、特定の境界を超えたアイテムを結果から完全に除外したい場合に最適です。

他の減衰関数とは次の点が異なります。

- ガウス減衰は、ゼロに徐々に近づくものの、ゼロには決して到達しないベル曲線に従います。

- 指数減衰は、最小限の関連性を持つ長い裾を維持し、それが無期限に続きます。

Linear Decay だけが決定的な終点を作成するため、自然な境界や期限があるアプリケーションに特に効果的です。

## Linear Decay の使用場面\{#when-to-use-linear-decay}

Linear Decay は、次の場合に特に効果的です。

<table>
   <tr>
     <th><p>ユースケース</p></th>
     <th><p>例</p></th>
     <th><p>Linear Decay が適している理由</p></th>
   </tr>
   <tr>
     <td><p>イベント一覧</p></td>
     <td><p>コンサートチケットプラットフォーム</p></td>
     <td><p>将来遠すぎるイベントに明確なカットオフを作成</p></td>
   </tr>
   <tr>
     <td><p>期間限定オファー</p></td>
     <td><p>フラッシュセール、プロモーション</p></td>
     <td><p>期限切れまたは期限が近いオファーが表示されないようにする</p></td>
   </tr>
   <tr>
     <td><p>配達半径</p></td>
     <td><p>フードデリバリー、宅配サービス</p></td>
     <td><p>地理的な厳格な境界を適用</p></td>
   </tr>
   <tr>
     <td><p>年齢制限コンテンツ</p></td>
     <td><p>デーティングプラットフォーム、メディアサービス</p></td>
     <td><p>年齢の厳格なしきい値を設定</p></td>
   </tr>
</table>

次のいずれかに該当する場合は、Linear Decay を選択してください。

- アプリケーションに自然な境界、期限、またはしきい値がある場合。

- 特定の地点を超えたアイテムを結果から完全に除外する場合。

- 関連性の低下率を予測可能かつ一定にする必要がある場合。

- ユーザーが関連アイテムと無関係なアイテムを明確に区別できるようにする場合。

## 一定率低下の原則\{#steady-decline-principle}

Linear Decay は、正確にゼロに到達するまで一定の割合で減少する直線的な低下を作成します。このパターンは、カウントダウンタイマー、在庫の減少、期限の接近など、関連性に明確な失効地点がある多くの日常的なシナリオに現れます。

<Admonition type="info" icon="📘" title="Notes">

すべての時間パラメーター（`origin`、`offset`、`scale`）は、コレクションデータと同じ単位を使用する必要があります。コレクションがタイムスタンプを別の単位（ミリ秒、マイクロ秒）で保存している場合は、すべてのパラメーターをそれに合わせて調整してください。

</Admonition>

![Linear Decay のグラフ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9c58cf91e1e7d4bc7abfc6bddeb113a25006d18e54c7b0596c682350d6a4282d.png)

上のグラフは、チケットプラットフォーム上のイベント一覧に Linear Decay がどのように影響するかを示しています。

- `origin`（現在日付）：関連性が最大（1.0）となる現在の時点です。

- `offset`（1 日）：「直近イベントのウィンドウ」です。今後 1 日以内に開催されるすべてのイベントは完全な関連性スコア（1.0）を維持するため、開催が非常に近いイベントがわずかな時間差によって不利になることはありません。

- `decay`（0.5）：スケール距離におけるスコアです。このパラメーターは関連性の低下率を制御します。

- `scale`（10 日）：関連性が減衰値まで下がる期間です。10 日先のイベントは関連性スコアが半分（0.5）になります。

直線的な曲線からわかるように、約 16 日より先にあるイベントは関連性が正確にゼロになり、検索結果にまったく表示されません。これにより明確な境界が作成され、ユーザーには定義された時間枠内の関連する今後のイベントだけが表示されます。

この動作は、イベント計画の一般的な仕組みを反映しています。つまり、差し迫ったイベントは最も関連性が高く、今後数週間のイベントは重要度が次第に低下し、あまりに遠い将来のイベント（またはすでに過ぎたイベント）はまったく表示されるべきではありません。

## 数式\{#formula}

Linear Decay スコアを計算する数式は次の通りです。

$$
S(doc) = \max\left( \frac{s - \max(0, |fieldvalue_{doc} - origin| - offset)}{s}, 0 \right)
$$

ここで、

$$
s = \frac{scale}{(1.0 - decay)}
$$

これを平易な言葉で説明すると、次のようになります。

1. フィールド値が原点からどれだけ離れているかを計算します：$|fieldvalue_{doc} - origin|$

2. オフセットがある場合は減算しますが、ゼロを下回らないようにします：$\max(0, distance - offset)$

3. スケールと減衰の値からパラメーター $s$ を決定します。

4. 調整後の距離を $s$ から減算し、$s$ で除算します。

5. 結果がゼロを下回らないようにします：$\max(result, 0)$

$s$ の計算により、スケールと減衰のパラメーターが、スコアがゼロに到達する地点へ変換されます。たとえば、decay=0.5、scale=7 の場合、スコアは距離 14（スケール値の 2 倍）で正確にゼロに到達します。

## Linear Decay を使用する\{#use-linear-decay}

Linear Decay は、Zilliz Cloud の標準的なベクトル検索操作とハイブリッド検索操作の両方に適用できます。以下に、この機能を実装するための主要なコードスニペットを示します。

<Admonition type="info" icon="📘" title="Notes">

減衰関数を使用する前に、まず減衰計算に使用する適切な数値フィールド（タイムスタンプ、距離など）を備えたコレクションを作成する必要があります。コレクションの設定、スキーマ定義、データ挿入を含む完全な動作例については、[Decay Ranker チュートリアル](./tutorial-implement-time-based-ranking) を参照してください。

</Admonition>

### 減衰ランカーを作成する\{#create-a-decay-ranker}

コレクションが数値フィールド（この例では、現在からの秒数を表す `event_date`）で設定されたら、Linear Decay ランカーを作成します。

<Admonition type="info" icon="📘" title="Notes">

**時間単位の一貫性**：時間ベースの減衰を使用する場合、`origin`、`scale`、`offset` パラメーターがコレクションデータと同じ時間単位を使用していることを確認してください。コレクションがタイムスタンプを秒で保存している場合は、すべてのパラメーターに秒を使用します。ミリ秒を使用している場合は、すべてのパラメーターにミリ秒を使用します。

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import Function, FunctionType
import time

# Calculate current time
current_time = int(time.time())

# Create a linear decay ranker for event listings
# Note: All time parameters must use the same unit as your collection data
rerank = Function(
    name="event_relevance",               # Function identifier
    input_field_names=["event_date"],     # Numeric field to use
    function_type=FunctionType.RERANK,    # Function type. Must be RERANK
    params={
        "reranker": "decay",              # Specify decay reranker
        "function": "linear",             # Choose linear decay
        "origin": current_time,           # Current time (seconds, matching collection data)
        "offset": 12 * 60 * 60,           # 12 hour immediate events window (seconds)
        "decay": 0.5,                     # Half score at scale distance
        "scale": 7 * 24 * 60 * 60         # 7 days (in seconds, matching collection data)
    }
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.ranker.DecayRanker;
import java.util.Collections;

DecayRanker rerank = DecayRanker.builder()
        .name("event_relevance")
        .inputFieldNames(Collections.singletonList("event_date"))
        .function("linear")
        .origin(System.currentTimeMillis() / 1000)  // Current time (seconds, matching collection data)
        .offset(12 * 60 * 60)            // 12 hour immediate events window (seconds)
        .decay(0.5)                      // Half score at scale distance
        .scale(7 * 24 * 60 * 60)         // 7 days (in seconds, matching collection data)
        .build();
```

</TabItem>

<TabItem value='go'>

```go
import (
    "time"

    "github.com/milvus-io/milvus/client/v3/entity"
)

currentTime := time.Now().Unix()

rerank := entity.NewFunction().
    WithName("event_relevance").
    WithInputFields("event_date").
    WithType(entity.FunctionTypeRerank).
    WithParam("reranker", "decay").
    WithParam("function", "linear").
    WithParam("origin", currentTime).
    WithParam("scale", 7*24*60*60).
    WithParam("offset", 12*60*60).
    WithParam("decay", 0.5)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let rerank = DecayRerank::new()
    .function(Function::new()
        .name("event_relevance")
        .input_fields(["event_date"])
        .function_type(FunctionType::Rerank)
        .param("reranker", "decay"))
    .decay_function("linear")
    .origin(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_secs())
    .scale(7 * 24 * 60 * 60)
    .offset(12 * 60 * 60)
    .decay(0.5);
```

</TabItem>

<TabItem value='c++'>

```cpp
auto rerank = std::make_shared<milvus::DecayRerank>("event_relevance");
rerank->AddInputFieldName("event_date");
rerank->SetFunction("linear");
rerank->SetOrigin(1736870400);
rerank->SetScale(7 * 24 * 60 * 60);
rerank->SetOffset(12 * 60 * 60);
rerank->SetDecay(0.5);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { FunctionType } from "@zilliz/milvus2-sdk-node";

const rerank = {
  name: "event_relevance",
  input_field_names: ["event_date"],
  type: FunctionType.RERANK,
  params: {
    reranker: "decay",
    function: "linear",
    origin: Math.floor(Date.now() / 1000), // Current time (seconds)
    offset: 12 * 60 * 60,
    decay: 0.5,
    scale: 7 * 24 * 60 * 60,
  },
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

// Calculate current time
long currentTime = DateTimeOffset.UtcNow.ToUnixTimeSeconds();

// Create a linear decay ranker for event listings
// Note: All time parameters must use the same unit as your collection data
var rerank = new DecayRerank("event_relevance") // Function identifier
    .WithInputField("event_date") // Numeric field to use
    .WithFunction("linear") // Choose linear decay
    .WithOrigin(currentTime) // Current time (seconds, matching collection data)
    .WithOffset(12L * 60 * 60) // 12 hour immediate events window (seconds)
    .WithDecay(0.5f) // Half score at scale distance
    .WithScale(7L * 24 * 60 * 60); // 7 days (in seconds, matching collection data)
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The RESTful API does not expose the decay/rerank operation as of Milvus v3.0.x.
```

</TabItem>

</Tabs>

### 標準ベクトル検索に適用する\{#apply-to-standard-vector-search}

減衰ランカーを定義したら、検索操作中に `ranker` パラメーターへ渡すことで適用できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Apply decay ranker to vector search
result = milvus_client.search(
    collection_name,
    data=[your_query_vector],              # Replace with your query vector
    anns_field="dense",                   # Vector field to search
    limit=10,                             # Number of results
    output_fields=["title", "venue", "event_date"], # Fields to return
    #  highlight-next-line
    ranker=rerank,                        # Apply the decay ranker
    consistency_level="Strong"
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.service.vector.request.FunctionScore;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.Arrays;
import java.util.Collections;

SearchReq searchReq = SearchReq.builder()
        .collectionName(COLLECTION_NAME)
        .data(Collections.singletonList(new FloatVec(embedding)))
        .annsField("dense")
        .limit(10)
        .outputFields(Arrays.asList("title", "venue", "event_date"))
        .functionScore(FunctionScore.builder()
                .addFunction(rerank)
                .build())
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build();
SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

functionScore := entity.NewFunctionScore().AddFunction(rerank)

resultSets, err := client.Search(ctx, milvusclient.NewSearchOption(
    collection_name, // collection name
    10,              // limit
    []entity.Vector{your_query_vector}, // query vector
).WithANNSField("dense").
    WithFunctionScore(functionScore).
    WithOutputFields("title", "venue", "event_date"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let function_score = FunctionScore::new().add_function(rerank);
let request = SearchRequest::builder()
    .collection_name(collection_name)
    .vectors(SearchVectors::Float(vec![your_query_vector]))
    .vector_field("dense")
    .limit(10)
    .output_fields(vec!["title", "venue", "event_date"])
    .rerank(function_score)
    .build()?;
let resp = client.search(request).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
auto function_score = std::make_shared<milvus::FunctionScore>();
function_score->AddFunction(rerank);

auto request = milvus::SearchRequest()
                   .WithCollectionName(collection_name)
                   .WithAnnsField("dense")
                   .WithRerank(function_score)
                   .WithLimit(10)
                   .AddOutputField("title")
                   .AddOutputField("venue")
                   .AddOutputField("event_date")
                   .AddFloatVector(your_query_vector)
                   .WithConsistencyLevel(milvus::ConsistencyLevel::BOUNDED);

milvus::SearchResponse response;
status = client->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const result = await milvusClient.search({
  collection_name: collection_name,
  data: [your_query_vector], // Replace with your query vector
  anns_field: "dense",
  limit: 10,
  output_fields: ["title", "venue", "event_date"],
  rerank: rerank,
  consistency_level: "Strong",
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Types;

// Apply decay ranker to vector search
var result = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    VectorFieldName = "dense", // Vector field to search
    Vectors = new[] { yourQueryVector }, // Replace with your query vector
    Limit = 10, // Number of results
    Parameters = new SearchParameters
    {
        OutputFields = { "title", "venue", "event_date" }, // Fields to return
        FunctionScoreReranker = rerank, // Apply the decay ranker
        ConsistencyLevel = ConsistencyLevel.Strong
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The RESTful API does not expose the decay/rerank operation as of Milvus v3.0.x.
```

</TabItem>

</Tabs>
