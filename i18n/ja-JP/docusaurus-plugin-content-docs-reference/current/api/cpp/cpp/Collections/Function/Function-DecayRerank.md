---
title: "DecayRerank | C++"
slug: /cpp/cpp/Function-DecayRerank
sidebar_label: "DecayRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "単一の `Search` 用の Decay リランカーです。減衰曲線を使用して、フィールド値が原点から大きく離れているエンティティのスコアを低下させます。 | C++"
type: origin
token: shared-Function-DecayRerank
displayed_sidebar: cppSidebar

---

# DecayRerank

単一の `Search` 用の Decay リランカーです。減衰曲線を使用して、フィールド値が原点から大きく離れているエンティティのスコアを低下させます。

```cpp
explicit DecayRerank(std::string name);
```

**メソッド:**

- `void SetFunction(const std::string& name)`

    減衰曲線のタイプは `"gauss"`、`"exp"`、または `"linear"` です。

- `template<typename T> void SetOrigin(T val)`

    減衰の計算基準となる参照点です。INT8/INT16/INT32/INT64/FLOAT/DOUBLE 型のフィールドに適用できます。

- `template<typename T> void SetOffset(T val)`

    原点周辺の非減衰ゾーンの半幅です。このゾーン内の項目はスコアをそのまま維持します。

- `template<typename T> void SetScale(T val)`

    スコアが減衰値と等しくなる、原点からの距離です。

- `void SetDecay(float val)`

    スケール距離におけるスコア値です（例：`0.5` は元のスコアの半分を意味します）。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
#include <iostream>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Build a FunctionScore that decays rows far from the origin
auto decay = DecayRerank("my_decay");
decay.SetFunction("gauss");
decay.SetOrigin(50.0);
decay.SetScale(5.0);
auto score = FunctionScore().AddFunction(std::make_shared<DecayRerank>(decay));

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
