---
title: "BoostRerank | C++"
slug: /cpp/cpp/Function-BoostRerank
sidebar_label: "BoostRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Score-boost reranker for a single `Search`. Applies conditional score multipliers based on a filter expression. | C++"
type: origin
token: shared-Function-BoostRerank
displayed_sidebar: cppSidebar

---

# BoostRerank

Score-boost reranker for a single `Search`. Applies conditional score multipliers based on a filter expression.

```cpp
explicit BoostRerank(std::string name);
```

**METHODS:**

- `void SetFilter(const std::string& filter)`

    Boolean filter expression; entities matching the filter receive the boosted score.

- `void SetWeight(float weight)`

    Multiplicative factor applied to the baseline score for matching entities.

- `void SetRandomScoreField(const std::string& field)`

    Field used as a source of random scores (for score randomization).

- `void SetRandomScoreSeed(int64_t seed)`

    Seed for the random score generator.

## Example\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
#include <iostream>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Build a FunctionScore that boosts matching rows by 1.5x
auto boost = BoostRerank("my_boost");
boost.SetWeight(1.5f);
auto score = FunctionScore().AddFunction(std::make_shared<BoostRerank>(boost));

SearchResponse response;
auto status = client->Search(
    SearchRequest()
        .WithCollectionName("my_collection")
        .WithAnnsField("vector")
        .AddFloatVector({0.1f, 0.2f, 0.3f})
        .WithRerank(std::make_shared<FunctionScore>(score))
        .WithLimit(1),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
