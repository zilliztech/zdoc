---
title: "FunctionChain | C++"
slug: /cpp/cpp/FunctionChain-FunctionChain
sidebar_label: "FunctionChain"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "该类构建一个函数链，用于对搜索结果进行后处理。函数链会针对 `Search` 调用的结果列运行一系列操作（map、sort、limit、...）。将一个或多个 `FunctionChain` 对象传递给 `SearchRequest:WithFunctionChains()` 或 `SearchRequest::AddFunctionChain()`。函数链不能与 rerank 一起使用。 | C++"
type: docx
token: O5LQdgKNToskGyxVoGUc7Mj1nrb
sidebar_position: 11
keywords: 
  - Chroma 与 Milvus
  - Annoy 向量搜索
  - milvus
  - Zilliz
  - zilliz
  - zilliz cloud
  - 云
  - FunctionChain
  - cppv30
displayed_sidebar: cppSidebar

---

# FunctionChain

该类构建一个函数链，用于对搜索结果进行后处理。函数链会针对 `Search` 调用的结果列运行一系列操作（map、sort、limit、...）。将一个或多个 `FunctionChain` 对象传递给 `SearchRequest::WithFunctionChains()` 或 `SearchRequest::AddFunctionChain()`。[Function](./Function-Function) 链与 rerank 不能一起使用。

```cpp
FunctionChain();
explicit FunctionChain(FunctionChainStage stage, std::string name = "");
```

**参数：**

- **stage**（*FunctionChainStage*）

    链的执行阶段。要对搜索结果进行后处理，请使用 `FunctionChainStage::L0_RERANK`、`L1_RERANK` 或 `L2_RERANK`。

- **name**（*std::string*）

    链名称。该值默认为 `""`。

**方法：**

- `WithName(std::string name)`

    设置链名称。

- `Map(const std::string& output, const FunctionChainExpr& expr)`

    追加一个 map 操作，该操作将表达式结果写入指定的输出列。

- `Sort(const std::string& by, bool desc = true, const std::string& tie_break_col = "")`

    按指定列追加一个排序操作，并可选指定用于打破平局的列。

- `Limit(int64_t limit, int64_t offset = 0)`

    追加一个限制操作，并可选择指定偏移量。

- `AddOp(const FunctionChainOp& op)`

    向操作流水线追加一个原始操作。

- `FunctionChainStage Stage() const`

    返回链的执行阶段。

- `const std::string& Name() const`

    返回链名称。

- `const std::vector<FunctionChainOp>& Ops() const`

    按流水线顺序返回链中的操作。

## 相关类型\{#related-types}

- [FunctionChainStage](./FunctionChain-FunctionChainStage)

- [FunctionChainColumnRef](./FunctionChain-FunctionChainColumnRef)

- [FunctionChainExprArg](./FunctionChain-FunctionChainExprArg)

- [FunctionChainExpr](./FunctionChain-FunctionChainExpr)

- [FunctionChainOp](./FunctionChain-FunctionChainOp)

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

auto client = milvus::MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Build a function chain that combines and re-scores search results.
auto expr = milvus::FunctionChainExpr("num_combine")
    .AddColumnArg("$score")
    .AddColumnArg("$boost")
    .AddParam("method", "multiply");

auto chain = milvus::FunctionChain(milvus::FunctionChainStage::L1_RERANK, "combine_chain")
    .Map("$score", expr)
    .Sort("$score", true)
    .Limit(10);

auto request = milvus::SearchRequest()
    .WithCollectionName("demo")
    .WithLimit(10)
    .AddFloatVector({0.1f, 0.2f, 0.3f})
    .WithFunctionChains({chain});

milvus::SearchResponse response;
auto status = client->Search(request, response);
```
