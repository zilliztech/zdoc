---
title: "BoostRerank | C++"
slug: /cpp/cpp/Function-BoostRerank
sidebar_label: "BoostRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于单次 `Search` 的分数提升重排器。根据过滤表达式应用条件分数乘数。 | C++"
type: origin
token: shared-Function-BoostRerank
displayed_sidebar: cppSidebar

---

# BoostRerank

用于单次 `Search` 的分数提升重排器。根据过滤表达式应用条件分数乘数。

```cpp
explicit BoostRerank(std::string name);
```

**方法：**

- `void SetFilter(const std::string& filter)`

    布尔过滤表达式；与过滤器匹配的 Entity 会获得提升后的分数。

- `void SetWeight(float weight)`

    应用于匹配 Entity 基准分数的乘法因子。

- `void SetRandomScoreField(const std::string& field)`

    用作随机分数来源的字段（用于分数随机化）。

- `void SetRandomScoreSeed(int64_t seed)`

    随机分数生成器的种子。

## 示例\{#example}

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
