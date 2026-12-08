---
title: "FunctionChainStage | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainStage
sidebar_label: "FunctionChainStage"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "函数链运行的执行阶段。数值与 `schema.proto FunctionChainStage` 一致。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainStage
displayed_sidebar: cppSidebar

---

# FunctionChainStage

函数链运行的执行阶段。数值与 `schema.proto FunctionChainStage` 一致。

```cpp
enum class FunctionChainStage {
    UNSPECIFIED = 0,
    INGESTION = 1,
    PRE_PROCESS = 2,
    L0_RERANK = 3,
    L1_RERANK = 4,
    L2_RERANK = 5,
    POST_PROCESS = 6,
};
```

**常量：**

- **UNSPECIFIED** (0)

    未设置的阶段。

- **INGESTION** (1)

    在数据摄取期间运行。

- **PRE_PROCESS** (2)

    在搜索之前运行。

- **L0_RERANK** (3)

    对搜索结果执行的第一轮重排阶段。

- **L1_RERANK** (4)

    对搜索结果执行的第二轮重排阶段。

- **L2_RERANK** (5)

    对搜索结果执行的第三轮重排阶段。

- **POST_PROCESS** (6)

    在搜索之后运行。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Build a FunctionChain that reranks search results
auto chain = FunctionChain(FunctionChainStage::L1_RERANK, "combine_chain")
    .Sort("$score", true)
    .Limit(10);
```
