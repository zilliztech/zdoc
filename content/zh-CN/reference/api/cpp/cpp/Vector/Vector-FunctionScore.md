---
title: "FunctionScore | C++"
slug: /cpp/cpp/Vector-FunctionScore
sidebar_label: "FunctionScore"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此类保存一组重排函数对象和可选的额外参数。将 `FunctionScorePtr`（即 `std::shared_ptr<FunctionScore>`）传递给 `SearchRequest::WithRerank()`。对于 `Search`，请使用 Boost、Decay 或 Model 函数。有关函数子类的详细信息，请参见 Function。 | C++"
type: origin
token: shared-Vector-FunctionScore
displayed_sidebar: cppSidebar

---

# FunctionScore

此类保存一组重排函数对象和可选的额外参数。将 `FunctionScorePtr`（即 `std::shared_ptr<FunctionScore>`）传递给 `SearchRequest::WithRerank()`。对于 `Search`，请使用 Boost、Decay 或 Model 函数。有关函数子类的详细信息，请参见 [Function](./Function-Function)。

```cpp
using FunctionScorePtr = std::shared_ptr<FunctionScore>;

auto score = FunctionScore()
    .WithFunctions(functions)
    .AddFunction(function_ptr)
    .WithParams(params)
    .AddParam(key, value);
```

**方法：**

- `FunctionScore& WithFunctions(std::vector<FunctionPtr>&& functions)`

    替换重排函数列表。

- `void SetFunctions(std::vector<FunctionPtr>&& functions)`

    替换重排函数列表。

- `FunctionScore& AddFunction(const FunctionPtr& function)`

    追加一个重排函数。

- `FunctionScore& WithParams(std::unordered_map<std::string, nlohmann::json>&& params)`

    替换重排函数使用的额外参数映射。

- `void SetParams(std::unordered_map<std::string, nlohmann::json>&& params)`

    替换重排函数使用的额外参数映射。

- `FunctionScore& AddParam(const std::string& key, nlohmann::json&& param)`

    添加或替换一个重排参数。

- `const std::vector<FunctionPtr>& Functions() const`

    返回已配置的重排函数。

- `const std::unordered_map<std::string, nlohmann::json>& Params() const`

    返回已配置的重排参数。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
#include <iostream>
using namespace milvus;

// Build a FunctionScore that boosts matching rows by 1.5x
auto boost = BoostRerank("my_boost");
boost.SetWeight(1.5f);
auto score = FunctionScore().AddFunction(std::make_shared<BoostRerank>(boost));

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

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
