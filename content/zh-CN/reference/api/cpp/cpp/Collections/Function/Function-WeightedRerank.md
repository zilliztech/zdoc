---
title: "WeightedRerank | C++"
slug: /cpp/cpp/Function-WeightedRerank
sidebar_label: "WeightedRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于 `HybridSearch` 的加权重排器。为每个子搜索结果分配一个标量权重，并通过加权和合并分数。 | C++"
type: origin
token: shared-Function-WeightedRerank
displayed_sidebar: cppSidebar

---

# WeightedRerank

用于 `HybridSearch` 的加权重排器。为每个子搜索结果分配一个标量权重，并通过加权和合并分数。

```cpp
explicit WeightedRerank(const std::vector<float>& weights);
```

**参数：**

- **weights** （*std::vector&lt;float&gt;*）

    每个子搜索的权重，按照子请求添加到 `HybridSearchRequest` 的顺序排列。这些值之和应为 1.0，但并非必须如此。

**方法：**

- `Status SetWeights(const std::vector<float>& weights)`

    替换权重向量。

## 示例\{#example}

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
