---
title: "RRFRerank | C++"
slug: /cpp/cpp/Function-RRFRerank
sidebar_label: "RRFRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于 `HybridSearch` 的 Reciprocal Rank Fusion 重排器。通过对倒数排名求和来合并多个排名列表。可通过 FunctionScore`::AddFunction()` 或 `HybridSearchRequest::WithRerank()` 设置。 | C++"
type: origin
token: shared-Function-RRFRerank
displayed_sidebar: cppSidebar

---

# RRFRerank

用于 `HybridSearch` 的 Reciprocal Rank Fusion 重排器。通过对倒数排名求和来合并多个排名列表。可通过 [FunctionScore](./Vector-FunctionScore)`::AddFunction()` 或 `HybridSearchRequest::WithRerank()` 设置。

```cpp
RRFRerank();
explicit RRFRerank(int k);
```

**参数：**

- **k** （*int*）

    用于控制排名差异受到惩罚的陡峭程度的平滑常数。默认值：`60`。

**方法：**

- `Status SetK(int k)`

    在构造后更新平滑常数。

## 示例\{#example}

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
