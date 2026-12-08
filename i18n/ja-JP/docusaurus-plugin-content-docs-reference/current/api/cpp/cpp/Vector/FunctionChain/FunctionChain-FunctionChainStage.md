---
title: "FunctionChainStage | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainStage
sidebar_label: "FunctionChainStage"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "関数チェーンが実行される実行ステージです。数値は、`schema.proto FunctionChainStage` と同じです。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainStage
displayed_sidebar: cppSidebar

---

# FunctionChainStage

関数チェーンが実行される実行ステージです。数値は、`schema.proto FunctionChainStage` と同じです。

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

**定数：**

- **UNSPECIFIED** (0)

    ステージが設定されていません。

- **INGESTION** (1)

    データ取り込み中に実行されます。

- **PRE_PROCESS** (2)

    検索前に実行されます。

- **L0_RERANK** (3)

    検索結果に対する最初のリランクステージです。

- **L1_RERANK** (4)

    検索結果に対する 2 番目のリランクステージです。

- **L2_RERANK** (5)

    検索結果に対する 3 番目のリランクステージです。

- **POST_PROCESS** (6)

    検索後に実行されます。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Build a FunctionChain that reranks search results
auto chain = FunctionChain(FunctionChainStage::L1_RERANK, "combine_chain")
    .Sort("$score", true)
    .Limit(10);
```
