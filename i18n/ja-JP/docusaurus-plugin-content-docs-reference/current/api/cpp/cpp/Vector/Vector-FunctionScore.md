---
title: "FunctionScore | C++"
slug: /cpp/cpp/Vector-FunctionScore
sidebar_label: "FunctionScore"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このクラスは、リランク関数オブジェクトのリストとオプションの追加パラメーターを保持します。`FunctionScorePtr`（`std::shared_ptr<FunctionScore>`）を `SearchRequest::WithRerank()` に渡します。`Search` では、Boost、Decay、または Model 関数を使用します。関数のサブクラスの詳細については、Function を参照してください。 | C++"
type: origin
token: shared-Vector-FunctionScore
displayed_sidebar: cppSidebar

---

# FunctionScore

このクラスは、リランク関数オブジェクトのリストとオプションの追加パラメーターを保持します。`FunctionScorePtr`（`std::shared_ptr<FunctionScore>`）を `SearchRequest::WithRerank()` に渡します。`Search` では、Boost、Decay、または Model 関数を使用します。関数のサブクラスの詳細については、[Function](./Function-Function) を参照してください。

```cpp
using FunctionScorePtr = std::shared_ptr<FunctionScore>;

auto score = FunctionScore()
    .WithFunctions(functions)
    .AddFunction(function_ptr)
    .WithParams(params)
    .AddParam(key, value);
```

**メソッド：**

- `FunctionScore& WithFunctions(std::vector<FunctionPtr>&& functions)`

    リランク関数のリストを置き換えます。

- `void SetFunctions(std::vector<FunctionPtr>&& functions)`

    リランク関数のリストを置き換えます。

- `FunctionScore& AddFunction(const FunctionPtr& function)`

    リランク関数を1つ追加します。

- `FunctionScore& WithParams(std::unordered_map<std::string, nlohmann::json>&& params)`

    リランク関数で使用される追加パラメーターのマップを置き換えます。

- `void SetParams(std::unordered_map<std::string, nlohmann::json>&& params)`

    リランク関数で使用される追加パラメーターのマップを置き換えます。

- `FunctionScore& AddParam(const std::string& key, nlohmann::json&& param)`

    リランクパラメーターを1つ追加または置き換えます。

- `const std::vector<FunctionPtr>& Functions() const`

    設定されたリランク関数を返します。

- `const std::unordered_map<std::string, nlohmann::json>& Params() const`

    設定されたリランクパラメーターを返します。

## 例\{#example}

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
