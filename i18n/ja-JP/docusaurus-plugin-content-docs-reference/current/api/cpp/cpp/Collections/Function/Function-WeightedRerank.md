---
title: "WeightedRerank | C++"
slug: /cpp/cpp/Function-WeightedRerank
sidebar_label: "WeightedRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`HybridSearch` 用の重み付きリランカーです。各サブ検索結果にスカラーの重みを割り当て、スコアを重み付き和で統合します。 | C++"
type: origin
token: shared-Function-WeightedRerank
displayed_sidebar: cppSidebar

---

# WeightedRerank

`HybridSearch` 用の重み付きリランカーです。各サブ検索結果にスカラーの重みを割り当て、スコアを重み付き和で統合します。

```cpp
explicit WeightedRerank(const std::vector<float>& weights);
```

**パラメーター:**

- **weights** (*std::ベクトル&lt;float&gt;*)

    各サブ検索の重みです。サブリクエストが `HybridSearchRequest` に追加される順序で指定します。値の合計は 1.0 になることが推奨されますが、必須ではありません。

**メソッド:**

- `Status SetWeights(const std::vector<float>& weights)`

    重みベクトルを置き換えます。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// HybridSearch with WeightedRerank: weight each sub-search result
auto reranker = std::make_shared<WeightedRerank>(std::vector<float>{0.7f, 0.3f});

SearchResponse response;
auto status = client->HybridSearch(
    HybridSearchRequest()
        .WithCollectionName("my_collection")
        .WithLimit(5)
        .WithRerank(reranker),
    response);
```
