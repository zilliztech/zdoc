---
title: "BoostRerank | C++"
slug: /cpp/cpp/Function-BoostRerank
sidebar_label: "BoostRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "単一の `Search` のスコアをブーストするリランカーです。フィルター式に基づいて条件付きのスコア乗数を適用します。 | C++"
type: origin
token: shared-Function-BoostRerank
displayed_sidebar: cppSidebar

---

# BoostRerank

単一の `Search` のスコアをブーストするリランカーです。フィルター式に基づいて、条件付きのスコア乗数を適用します。

```cpp
explicit BoostRerank(std::string name);
```

**メソッド:**

- `void SetFilter(const std::string& filter)`

    ブール型のフィルター式です。フィルターに一致するエンティティには、ブーストされたスコアが付与されます。

- `void SetWeight(float weight)`

    一致するエンティティのベースラインスコアに適用される乗数です。

- `void SetRandomScoreField(const std::string& field)`

    ランダムスコアのソースとして使用されるフィールドです（スコアのランダム化に使用します）。

- `void SetRandomScoreSeed(int64_t seed)`

    ランダムスコア生成器のシードです。

## 例\{#example}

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
