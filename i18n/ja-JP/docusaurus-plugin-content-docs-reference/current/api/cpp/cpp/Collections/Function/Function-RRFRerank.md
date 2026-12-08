---
title: "RRFRerank | C++"
slug: /cpp/cpp/Function-RRFRerank
sidebar_label: "RRFRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`HybridSearch` 向けの Reciprocal Rank Fusion リランカーです。複数のランク付けされたリストを、順位の逆数を合計して統合します。設定には、FunctionScore`::AddFunction()` または `HybridSearchRequest::WithRerank()` を使用します。 | C++"
type: origin
token: shared-Function-RRFRerank
displayed_sidebar: cppSidebar

---

# RRFRerank

`HybridSearch` 向けの Reciprocal Rank Fusion リランカーです。複数のランク付けされたリストを、順位の逆数を合計して統合します。設定には、[FunctionScore](./Vector-FunctionScore)`::AddFunction()` または `HybridSearchRequest::WithRerank()` を使用します。

```cpp
RRFRerank();
explicit RRFRerank(int k);
```

**パラメーター:**

- **k** (*int*)

    順位の差にどの程度の強さでペナルティを与えるかを制御するスムージング定数です。デフォルトは `60` です。

**メソッド:**

- `Status SetK(int k)`

    構築後にスムージング定数を更新します。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// HybridSearch with RRF reranking
auto reranker = std::make_shared<RRFRerank>(60);

auto sub1 = SubSearchRequest()
    .WithAnnsField("dense_vec")
    .WithLimit(10)
    .AddFloatVector({/* query vector */});

auto sub2 = SubSearchRequest()
    .WithAnnsField("sparse_vec")
    .WithLimit(10)
    .AddSparseVector(std::map<uint32_t, float>{{0, 0.3f}, {5, 0.7f}});

SearchResponse response;
auto status = client->HybridSearch(
    HybridSearchRequest()
        .WithCollectionName("my_collection")
        .WithLimit(5)
        .AddSubRequest(std::make_shared<SubSearchRequest>(std::move(sub1)))
        .AddSubRequest(std::make_shared<SubSearchRequest>(std::move(sub2)))
        .WithRerank(reranker),
    response);
```
