---
title: "FunctionChain | C++"
slug: /cpp/cpp/FunctionChain-FunctionChain
sidebar_label: "FunctionChain"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This class builds a function chain that post-processes search results. A function chain runs a pipeline of operations (map, sort, limit, ...) on the result columns of a `Search` call. Pass one or more `FunctionChain` objects to `SearchRequest:WithFunctionChains()` or `SearchRequest::AddFunctionChain()`. Function chains and rerank cannot be used together. | C++"
type: docx
token: O5LQdgKNToskGyxVoGUc7Mj1nrb
sidebar_position: 11
keywords: 
  - Chroma vs Milvus
  - Annoy vector search
  - milvus
  - Zilliz
  - zilliz
  - zilliz cloud
  - cloud
  - FunctionChain
  - cppv30
displayed_sidebar: cppSidebar

---

# FunctionChain

This class builds a function chain that post-processes search results. A function chain runs a pipeline of operations (map, sort, limit, ...) on the result columns of a `Search` call. Pass one or more `FunctionChain` objects to `SearchRequest::WithFunctionChains()` or `SearchRequest::AddFunctionChain()`. [Function](./Function-Function) chains and rerank cannot be used together.

```cpp
FunctionChain();
explicit FunctionChain(FunctionChainStage stage, std::string name = "");
```

**PARAMETERS:**

- **stage** (*FunctionChainStage*)

    Execution stage of the chain. For search result post-processing, use `FunctionChainStage::L0_RERANK`, `L1_RERANK`, or `L2_RERANK`.

- **name** (*std::string*)

    Chain name. Default: `""`.

**METHODS:**

- `WithName(std::string name)`

    Sets the chain name.

- `Map(const std::string& output, const FunctionChainExpr& expr)`

    Appends a map operation that writes an expression result to the given output column.

- `Sort(const std::string& by, bool desc = true, const std::string& tie_break_col = "")`

    Appends a sort operation by the given column, optionally with a tie-break column.

- `Limit(int64_t limit, int64_t offset = 0)`

    Appends a limit operation with an optional offset.

- `AddOp(const FunctionChainOp& op)`

    Appends a raw operation to the pipeline.

- `FunctionChainStage Stage() const`

    Returns the execution stage of the chain.

- `const std::string& Name() const`

    Returns the chain name.

- `const std::vector<FunctionChainOp>& Ops() const`

    Returns the operations of the chain in pipeline order.

## Related types\{#related-types}

- [FunctionChainStage](./FunctionChain-FunctionChainStage)

- [FunctionChainColumnRef](./FunctionChain-FunctionChainColumnRef)

- [FunctionChainExprArg](./FunctionChain-FunctionChainExprArg)

- [FunctionChainExpr](./FunctionChain-FunctionChainExpr)

- [FunctionChainOp](./FunctionChain-FunctionChainOp)

## Example\{#example}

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
